# Interview Practice Partner (IPP) — Demo

This repository contains a minimal, production-oriented demo of a multi-agent Interview Practice Partner (Orchestrator, Interviewer, Evaluator) with voice-focused frontend features.

Overview
- Backend: Node + Express, simple LLM wrapper that calls an Gemini-compatible Chat API using env var GEMINI_API_KEY`.
- Frontend: Single-page UI demonstrating a sleek interview interface with a "Listening..." indicator and auto-send when silence is detected.

Not production-ready notes:
- This demo uses an in-memory orchestrator (single session). For production, persist sessions and secure keys.
- Replace the LLM wrapper endpoint or model name as appropriate for your LLM provider.

Setup
1. Install dependencies:

   npm install

2. Create a `.env` file in the repository root with either an OpenAI or Google Gemini key:

   # For OpenAI (optional fallback)
   OPENAI_API_KEY=sk-...

   # Or to use Google Gemini (preferred if you have a Gemini key)
   GEMINI_API_KEY=YOUR_GEMINI_API_KEY
   # Optionally set GEMINI_MODEL (default: chat-bison-001)
   GEMINI_MODEL=chat-bison-001

3. Start the server:

   npm start

4. Open `client/index.html` in a modern browser (or serve the `client/` folder via static hosting).

Files of interest
- `server/llm.js` — LLM wrapper and prompts
- `server/getRoleData.js` — abstract stub for `get_role_data(role, data_type)`
- `server/orchestrator.js` — orchestrator class coordinating agents
- `server/interviewer.js` — interviewer agent with adaptive follow-ups
- `server/evaluator.js` — evaluator agent that creates final feedback
- `client/` — front-end UI with voice features

Next steps
- Add session handling and user management
- Add richer UI/UX and store interviews persistently
- Integrate a dedicated multi-agent framework (LangGraph/CrewAI) if desired

