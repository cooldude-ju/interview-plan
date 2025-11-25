import { callLLM } from './llm.js';
import { get_role_data } from './getRoleData.js';

export class EvaluatorAgent {
  constructor(role) {
    this.role = role;
  }

  async evaluateTranscript(transcript) {
    // transcript is an array of { q, a, followUps }
    const rubric = await get_role_data(this.role, 'rubric');
    const system = `You are an experienced technical interviewer and hiring manager. Given a role rubric, analyze the transcript and produce a JSON report describing strengths, weaknesses, and detailed improvement suggestions. Include a numeric band for areas (0-5).`;

    const user = `Role: ${this.role}\nRubric: ${JSON.stringify(rubric, null, 2)}\nTranscript: ${JSON.stringify(transcript, null, 2)}\n\nPlease produce a JSON with keys: {
  summary: string,
  areas: {Communication: {score: number, notes: string}, TechnicalDepth: {score:number, notes:string}, Impact: {...}, Behavioral: {...}},
  actionItems: [string]
}`;

    const res = await callLLM({ system, user, temperature: 0.2, max_tokens: 900 });
    // Try to parse
    try {
      return JSON.parse(res);
    } catch (e) {
      // fallback: return raw text under summary
      return { summary: res, raw: res };
    }
  }
}
