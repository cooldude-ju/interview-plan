import { InterviewerAgent } from './interviewer.js';
import { EvaluatorAgent } from './evaluator.js';
import { generateInterviewerFeedback } from './llm.js';

export class Orchestrator {
  constructor() {
    this.state = {
      current_role: null,
      conversation_history: [],
      mode: 'voice',
      status: 'idle' // idle | interviewing | evaluating | done
    };
    this.interviewer = null;
    this.evaluator = null;
  }

  getState() {
    return this.state;
  }

  async startInterview(role, options = {}) {
    this.state.current_role = role;
    this.state.status = 'interviewing';
    this.state.conversation_history = [];
    this.state.mode = options.mode || 'voice';

    this.interviewer = new InterviewerAgent(role);
    await this.interviewer.init();
    this.evaluator = new EvaluatorAgent(role);

    const firstQ = this.interviewer.currentQuestion();
    return { question: firstQ.text, questionId: firstQ.id };
  }

  async receiveUserResponse(userMessage, options = {}) {
    if (!this.interviewer) throw new Error('Interview not started');
    // Agentic behavior: detect quick commands
    const quick = (userMessage || '').trim().toLowerCase();
    if (['next', 'done', 'skip'].includes(quick) || options.efficientSkip) {
      // Skip follow-ups
      const result = await this.interviewer.processAnswer('', { efficientSkip: true });
      return this._postProcessInterviewerResult(result, '', true);
    }

    // By default, process user's textual answer
    const result = await this.interviewer.processAnswer(userMessage, { efficientSkip: options.efficientSkip });
    return this._postProcessInterviewerResult(result, userMessage, false);
  }

  async _postProcessInterviewerResult(result, userAnswer, isSkipped) {
    let feedback = null;
    
    // Generate feedback for all answers (including skipped ones with different message)
    if (userAnswer && userAnswer.trim()) {
      const currentQ = this.interviewer.currentQuestion();
      try {
        feedback = await generateInterviewerFeedback(
          currentQ.text, 
          userAnswer, 
          this.state.current_role,
          result.action === 'follow-up'
        );
        console.log('Generated feedback:', feedback);
      } catch (error) {
        console.error('Failed to generate feedback:', error);
        feedback = "Thank you for sharing that. Let me continue with the next part.";
      }
    } else if (isSkipped) {
      feedback = "Let's move forward to the next question.";
    }

    if (result.action === 'follow-up') {
      // keep status interviewing
      return { 
        type: 'follow-up', 
        text: result.followUp,
        feedback: feedback
      };
    }

    if (result.action === 'next-question') {
      // Add appreciation if provided
      let finalFeedback = feedback;
      if (result.appreciation && feedback) {
        finalFeedback = `${feedback} ${result.appreciation}`;
      } else if (result.appreciation) {
        finalFeedback = result.appreciation;
      }
      
      if (this.interviewer.hasMore()) {
        const q = this.interviewer.currentQuestion();
        return { 
          type: 'question', 
          text: q.text,
          feedback: finalFeedback
        };
      }
      // finished — evaluate
      this.state.status = 'evaluating';
      const transcript = this.interviewer.getTranscript();
      const report = await this.evaluator.evaluateTranscript(transcript);
      this.state.status = 'done';
      return { 
        type: 'evaluation', 
        report: report,
        feedback: feedback
      };
    }

    throw new Error('Unknown interviewer action');
  }
}
