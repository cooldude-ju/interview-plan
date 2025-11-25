import fs from 'fs';
import { dirname, join } from 'path';
import { fileURLToPath } from 'url';
import dotenv from 'dotenv';

// Load .env from repo root or server/ directory (auto-detect). This lets users put .env in the project root
// or inside the `server/` folder. If neither exists, dotenv will still try a default load.
const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);
const rootEnv = join(__dirname, '..', '.env');
const serverEnv = join(__dirname, '.env');
let envPath = null;
if (fs.existsSync(rootEnv)) envPath = rootEnv;
else if (fs.existsSync(serverEnv)) envPath = serverEnv;
if (envPath) {
  dotenv.config({ path: envPath });
} else {
  dotenv.config();
}

// Now import modules that depend on environment variables
import express from 'express';
import cors from 'cors';
import bodyParser from 'body-parser';

const app = express();
app.use(cors());
app.use(bodyParser.json());

// Import Orchestrator after dotenv has loaded environment variables
const { Orchestrator } = await import('./orchestrator.js');

// Simple single-instance orchestrator for demo. In prod, create per-session orchestration.
const orchestrator = new Orchestrator();

app.post('/api/start', async (req, res) => {
  const { role = 'engineer', mode = 'voice' } = req.body || {};
  try {
    const start = await orchestrator.startInterview(role, { mode });
    res.json(start);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: String(err) });
  }
});

app.post('/api/respond', async (req, res) => {
  const { userMessage, efficientSkip = false } = req.body || {};
  try {
    const next = await orchestrator.receiveUserResponse(userMessage, { efficientSkip });
    res.json(next);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: String(err) });
  }
});

app.get('/api/status', (req, res) => {
  res.json(orchestrator.getState());
});

const PORT = process.env.PORT || 5175;
app.listen(PORT, () => console.log(`IPP demo server listening at http://localhost:${PORT}`));
