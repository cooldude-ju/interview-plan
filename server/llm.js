import { fetch } from 'undici';

const OPENAI_API_KEY = process.env.OPENAI_API_KEY;
const GEMINI_API_KEY = process.env.GEMINI_API_KEY;
const GEMINI_MODEL = process.env.GEMINI_MODEL || 'gemini-2.5-flash';

if (!OPENAI_API_KEY && !GEMINI_API_KEY) {
  console.warn('No LLM API key set — set either OPENAI_API_KEY or GEMINI_API_KEY in .env');
}

/**
 * Unified LLM call. Prefers Gemini when GEMINI_API_KEY is present, otherwise uses OpenAI.
 * Returns a plain text string response.
 */
export async function callLLM({ system = '', user = '', model = undefined, temperature = 0.2, max_tokens = 800 }) {
  if (GEMINI_API_KEY) {
    try {
      // Call Google Generative AI using generateContent endpoint
      const chosenModel = model || GEMINI_MODEL;
      const url = `https://generativelanguage.googleapis.com/v1beta/models/${chosenModel}:generateContent?key=${GEMINI_API_KEY}`;
      
      // Combine system and user messages for Gemini
      const prompt = system ? `${system}\n\nUser: ${user}` : user;
      
      const payload = {
        contents: [{
          parts: [{ text: prompt }]
        }],
        generationConfig: {
          temperature,
          maxOutputTokens: Math.min(max_tokens, 4096),
          topP: 0.8,
          topK: 40
        }
      };

      const res = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });

      if (!res.ok) {
        const txt = await res.text();
        console.error(`Gemini API error: ${res.status}`, txt);
        throw new Error(`Gemini API error: ${res.status} ${txt}`);
      }

      const data = await res.json();
      
      // Extract text from generateContent response with improved parsing
      const candidates = data?.candidates || [];
      
      if (candidates.length > 0) {
        const candidate = candidates[0];
        
        // Try multiple paths to extract content
        if (candidate.content?.parts?.[0]?.text) {
          return candidate.content.parts[0].text.trim();
        }
        
        if (candidate.text) {
          return candidate.text.trim();
        }
        
        if (candidate.output) {
          return candidate.output.trim();
        }
        
        // Check if response was truncated and try to get partial content
        if (candidate.finishReason === 'MAX_TOKENS') {
          console.warn('Gemini response was truncated, trying to extract partial content');
          const partialContent = candidate.content?.parts?.[0]?.text || '';
          if (partialContent && partialContent.length > 10) {
            return partialContent.trim();
          }
        }
      }
      
      // Log full response for debugging
      console.warn('Could not extract text from Gemini response:', JSON.stringify(data, null, 2));
      return 'I apologize, but I had trouble generating a response. Could you please rephrase your answer?';
      
    } catch (e) {
      console.error('Error in Gemini API call:', e.message);
      return 'I encountered an error processing your response. Please try again.';
    }
  }

  if (OPENAI_API_KEY) {
    // OpenAI Chat Completions
    const chosenModel = model || 'gpt-4o-mini';
    const url = 'https://api.openai.com/v1/chat/completions';
    const payload = {
      model: chosenModel,
      messages: [
        { role: 'system', content: system },
        { role: 'user', content: user }
      ],
      temperature,
      max_tokens
    };

    const res = await fetch(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${OPENAI_API_KEY}`
      },
      body: JSON.stringify(payload)
    });

    if (!res.ok) {
      const txt = await res.text();
      throw new Error(`LLM error: ${res.status} ${txt}`);
    }

    const data = await res.json();
    const choice = data.choices && data.choices[0];
    return choice ? (choice.message?.content || '') : '';
  }

  throw new Error('No LLM API key configured (set GEMINI_API_KEY or OPENAI_API_KEY)');
}

// Simplified and more reliable follow-up analysis
export async function analyzeAnswerForFollowUp(question, answer, role, questionCategory = '') {
  // Use simple heuristics first, then LLM only when needed
  const answerLength = (answer || '').trim().length;
  
  // Very short answers definitely need follow-up
  if (answerLength < 30) {
    return {
      shouldFollowUp: true,
      reason: 'Answer is too brief',
      followUp: 'Could you provide more details about that?',
      confidence: 0.9
    };
  }
  
  // Very long answers probably don't need follow-up
  if (answerLength > 300) {
    return {
      shouldFollowUp: false,
      reason: 'Answer is comprehensive',
      followUp: null,
      confidence: 0.8
    };
  }
  
  // For medium-length answers, use intelligent analysis
  try {
    // Check for specific indicators that suggest need for follow-up
    const hasSpecifics = /\b(specifically|exactly|precisely|particular|instance|example)\b/i.test(answer);
    const hasMetrics = /\b(\d+%?|million|thousand|increased|decreased|improved|reduced|\$|percent)\b/i.test(answer);
    const hasOutcome = /\b(result|outcome|impact|effect|consequence|achieved|successful)\b/i.test(answer);
    
    // Simple heuristic: if answer lacks specifics, metrics, or outcomes, ask for more
    let needsFollowUp = false;
    let followUpQuestion = '';
    
    if (!hasSpecifics && answerLength < 150) {
      needsFollowUp = true;
      followUpQuestion = 'Can you walk me through a specific example of that?';
    } else if (!hasMetrics && (role === 'sales' || role === 'software-engineer')) {
      needsFollowUp = true;
      followUpQuestion = role === 'sales' ? 
        'What were the specific numbers or results?' : 
        'How did you measure the success or impact?';
    } else if (!hasOutcome && answerLength > 50) {
      needsFollowUp = true;
      followUpQuestion = 'What was the final outcome or result?';
    }
    
    if (needsFollowUp) {
      return {
        shouldFollowUp: true,
        reason: 'Answer could benefit from more specific details',
        followUp: followUpQuestion,
        confidence: 0.7
      };
    }
    
    return {
      shouldFollowUp: false,
      reason: 'Answer seems adequate',
      followUp: null,
      confidence: 0.6
    };
    
  } catch (e) {
    console.warn('LLM follow-up analysis failed, using fallback:', e.message);
    
    // Fallback to length-based heuristic
    return {
      shouldFollowUp: answerLength < 100,
      reason: answerLength < 100 ? 'Answer seems brief' : 'Answer seems adequate',
      followUp: answerLength < 100 ? 'Could you elaborate on that?' : null,
      confidence: 0.5
    };
  }
}

// Generate interviewer feedback and response to user's answer
export async function generateInterviewerFeedback(question, answer, role, isFollowUp = false) {
  try {
    // Create role-specific feedback guidelines
    let roleContext = '';
    if (role === 'software-engineer') {
      roleContext = 'Focus on technical approach, problem-solving, and implementation details.';
    } else if (role === 'sales') {
      roleContext = 'Focus on customer relationship, results achieved, and sales methodology.';
    } else if (role === 'retail') {
      roleContext = 'Focus on customer service, teamwork, and problem resolution.';
    }

    const systemPrompt = `You are an experienced ${role.replace('-', ' ')} interviewer. ${roleContext} 

    CRITICAL RULES - NEVER BREAK THESE:
    1. ABSOLUTELY NEVER use words: "apologize", "sorry", "afraid", "trouble", "rephrase"  
    2. ALWAYS start with "Nice answer!" or "Good approach!" or similar positive phrase
    3. ALWAYS be encouraging and appreciative
    4. If you can't understand something, ask positively: "Great start! Could you tell me more about..."
    5. NEVER admit confusion or problems - always stay positive
    6. Give specific, appreciative feedback on what the candidate said
    7. Keep responses under 3 sentences and conversational`;

    // Use full question and answer for better context
    const user = `Interview Question: "${question}"

Candidate's Answer: "${answer}"

Give positive feedback starting with "Nice answer!" or "Good approach!" or "Great response!". Comment on what they did well. Be encouraging and appreciative. NO apologies or negative words allowed. Keep it positive and constructive.`;

    const feedback = await callLLM({
      system: systemPrompt,
      user: user,
      temperature: 0.3,
      max_tokens: 500
    });

    // Validate the response quality
    const cleanFeedback = feedback.trim();
    
    // Check if we got a meaningful response or if it contains apology/negative phrases
    if (cleanFeedback.length < 15 || 
        cleanFeedback.includes('Response truncated') ||
        cleanFeedback.includes('Unable to parse') ||
        cleanFeedback.includes('Error parsing') ||
        cleanFeedback.includes('I apologize') ||
        cleanFeedback.includes('Sorry') ||
        cleanFeedback.includes('I had trouble') ||
        cleanFeedback.includes('Could you please rephrase') ||
        cleanFeedback.includes('I\'m afraid') ||
        cleanFeedback.toLowerCase().includes('apologize')) {
      
      console.warn('AI feedback contains apologies or failed, creating positive contextual response');
      return generateContextualFallback(question, answer, role, isFollowUp);
    }

    return cleanFeedback;
    
  } catch (error) {
    console.warn('Feedback generation failed:', error.message);
    
    // Ensure we never return error messages to the user
    const fallbackResponse = generateContextualFallback(question, answer, role, isFollowUp);
    
    // Final safety check - if somehow an apology got through, replace it
    if (fallbackResponse.toLowerCase().includes('apologize') || 
        fallbackResponse.toLowerCase().includes('sorry') ||
        fallbackResponse.toLowerCase().includes('trouble')) {
      const safetyPhrases = ['Nice answer!', 'Good approach!', 'Great response!'];
      const safePhrases = ['That shows good thinking!', 'Great insight!', 'Well done!'];
      return `${safetyPhrases[Math.floor(Math.random() * safetyPhrases.length)]} ${safePhrases[Math.floor(Math.random() * safePhrases.length)]}`;
    }
    
    return fallbackResponse;
  }
}

// Generate contextual fallback feedback based on answer analysis
function generateContextualFallback(question, answer, role, isFollowUp) {
  const answerLength = answer.trim().length;
  const hasSpecifics = /\b(\d+|specific|example|when|where|how|because)\b/i.test(answer);
  const hasMetrics = /\b(\d+%?|increased|decreased|improved|reduced|\$)\b/i.test(answer);
  
  // Always start with these positive phrases
  const startPhrases = ['Nice answer!', 'Good approach!', 'Great response!', 'Excellent!', 'Well said!'];
  const startPhrase = startPhrases[Math.floor(Math.random() * startPhrases.length)];
  
  // Get role-specific appreciation phrases
  const appreciationPhrases = {
    'software-engineer': ['Nice technical thinking!', 'Great approach!', 'Solid insight!', 'Well structured!', 'Good engineering mindset!'],
    'sales': ['Excellent strategy!', 'Great business sense!', 'Nice approach!', 'Well thought out!', 'Good sales instinct!'],
    'retail': ['Wonderful customer focus!', 'Great service mindset!', 'Nice approach!', 'Well handled!', 'Excellent teamwork!']
  };
  
  const phrases = appreciationPhrases[role] || appreciationPhrases['software-engineer'];
  const randomAppreciation = phrases[Math.floor(Math.random() * phrases.length)];
  
  let feedback = '';
  
  // Analyze answer quality and provide relevant feedback with appreciation
  if (answerLength < 50) {
    feedback = `${startPhrase} ${randomAppreciation} Could you share more specific details or examples to give me a fuller picture?`;
  } else if (answerLength > 200 && hasSpecifics) {
    if (role === 'software-engineer') {
      feedback = `${startPhrase} Excellent detailed explanation! ${randomAppreciation} I can see you have solid technical experience.`;
    } else if (role === 'sales') {
      feedback = `${startPhrase} Outstanding detail there! ${randomAppreciation} I love how you broke down your approach.`;
    } else {
      feedback = `${startPhrase} Fantastic comprehensive answer! ${randomAppreciation} That shows excellent problem-solving skills.`;
    }
  } else if (hasMetrics) {
    feedback = `${startPhrase} Great job including specific numbers and results! ${randomAppreciation} That really helps me understand the impact you made.`;
  } else if (hasSpecifics) {
    feedback = `${startPhrase} Nice example! ${randomAppreciation} The specifics you provided give me great insight into your experience.`;
  } else {
    if (isFollowUp) {
      feedback = `${startPhrase} Good point! ${randomAppreciation} Let me explore a different aspect of your experience.`;
    } else {
      feedback = `${startPhrase} That's helpful! ${randomAppreciation} Let's dive into another area where you can shine.`;
    }
  }
  
  return feedback;
}
