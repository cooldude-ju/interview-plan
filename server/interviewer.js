import { analyzeAnswerForFollowUp } from './llm.js';
import { get_role_data } from './getRoleData.js';

export class InterviewerAgent {
  constructor(role) {
    this.role = role;
    this.questions = [];
    this.currentIndex = 0;
    this.history = []; // {question, answer, followUps[]}
    this.currentFollowUpCount = 0; // Track follow-ups for current question
  }

  async init() {
    this.questions = await get_role_data(this.role, 'questions');
    this.currentIndex = 0;
  }

  hasMore() {
    return this.currentIndex < this.questions.length;
  }

  currentQuestion() {
    return this.questions[this.currentIndex];
  }

  // Process user answer: decide whether to ask follow-up or move to next
  async processAnswer(answer, options = { efficientSkip: false }) {
    const q = this.currentQuestion();
    
    // Find or create record for current question
    let record = this.history.find(h => h.question.id === q.id);
    if (!record) {
      record = { question: q, answer, followUps: [] };
    } else {
      // This is a follow-up answer
      record.followUps[record.followUps.length - 1].answer = answer;
    }

    // Efficient user can skip follow-ups
    if (options.efficientSkip) {
      if (!this.history.includes(record)) this.history.push(record);
      this.currentIndex += 1;
      this.currentFollowUpCount = 0;
      return { action: 'next-question' };
    }

    // Check if we've reached max follow-ups (2)
    if (this.currentFollowUpCount >= 2) {
      // Give appreciation and move to next question
      const appreciation = this.getRoleSpecificAppreciation();
      if (!this.history.includes(record)) this.history.push(record);
      this.currentIndex += 1;
      this.currentFollowUpCount = 0;
      return { 
        action: 'next-question', 
        appreciation: appreciation 
      };
    }

    // Ask LLM to analyze the answer for a follow-up
    const analysis = await analyzeAnswerForFollowUp(q.text, answer, this.role, q.category || '');

    if (analysis.shouldFollowUp && analysis.confidence > 0.6) {
      record.followUps.push({ 
        question: analysis.followUp, 
        reason: analysis.reason,
        confidence: analysis.confidence,
        answer: '' // Will be filled when user responds
      });
      
      if (!this.history.includes(record)) this.history.push(record);
      this.currentFollowUpCount += 1;
      
      return { action: 'follow-up', followUp: analysis.followUp };
    }

    // No follow-up needed, move on with appreciation
    const appreciation = this.getRoleSpecificAppreciation();
    if (!this.history.includes(record)) this.history.push(record);
    this.currentIndex += 1;
    this.currentFollowUpCount = 0;
    return { 
      action: 'next-question',
      appreciation: appreciation
    };
  }

  // Get role-specific appreciation phrases
  getRoleSpecificAppreciation() {
    const appreciations = {
      'software-engineer': [
        'Excellent technical insight! That\'s exactly what I was looking for.',
        'Brilliant implementation approach! Great engineering mindset.',
        'Fantastic problem-solving! Your technical depth really shows.',
        'Outstanding solution design! Well thought out approach.',
        'Impressive coding strategy! Nice technical thinking.',
        'Superb architectural thinking! Great attention to detail.',
        'Excellent debugging approach! That\'s solid engineering.',
        'Perfect technical execution! Really well structured.',
        'Amazing system design thinking! Great scalability awareness.',
        'Brilliant optimization approach! Excellent performance mindset.'
      ],
      'sales': [
        'Outstanding sales strategy! That\'s a winning approach.',
        'Excellent client relationship building! Great people skills.',
        'Fantastic results-driven mindset! Love the focus on outcomes.',
        'Impressive business acumen! You really understand the market.',
        'Superb sales methodology! That\'s how you close deals.',
        'Perfect customer engagement! Excellent relationship building.',
        'Amazing revenue generation strategy! Great business thinking.',
        'Brilliant negotiation approach! That\'s how you win clients.',
        'Excellent pipeline management! Great sales process.',
        'Outstanding territory development! Impressive growth mindset.'
      ],
      'retail': [
        'Wonderful customer service! That\'s exactly how to delight customers.',
        'Excellent team collaboration! Great leadership qualities.',
        'Fantastic customer-first approach! Love your service mindset.',
        'Outstanding problem resolution! That\'s how you build loyalty.',
        'Impressive service quality! Great attention to customer needs.',
        'Superb interpersonal skills! Excellent people connection.',
        'Perfect customer experience focus! Great service delivery.',
        'Amazing conflict resolution! That\'s how you turn problems into opportunities.',
        'Brilliant customer retention strategy! Excellent relationship building.',
        'Outstanding store management! Great operational thinking.'
      ]
    };
    
    const roleAppreciations = appreciations[this.role] || appreciations['software-engineer'];
    return roleAppreciations[Math.floor(Math.random() * roleAppreciations.length)];
  }

  // returns full transcript
  getTranscript() {
    return this.history.map(h => ({ q: h.question.text, a: h.answer, followUps: h.followUps }));
  }
}
