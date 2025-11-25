const apiBase = 'http://localhost:5175/api';

const startBtn = document.getElementById('startBtn');
const micBtn = document.getElementById('micBtn');
const sendBtn = document.getElementById('sendBtn');
const questionEl = document.getElementById('question');
const listeningEl = document.getElementById('listening');
const userText = document.getElementById('userText');
const transcriptEl = document.getElementById('transcript');
const feedbackCard = document.getElementById('feedback');
const feedbackPre = document.getElementById('feedbackPre');

// Removed old recognition variable - now using speechRecognition
// Removed old listening variable - now using isListening
let autoSendTimeout = null;
let selectedRole = null;
// Enhanced Voice Agent Integration
let speechSynthesis = window.speechSynthesis;
let currentVoice = null;
let speechEnabled = true;
let isListening = false;
let speechRecognition = null;

// Voice Agent Configuration
const voiceConfig = {
  rate: 0.9,
  pitch: 1.0,
  volume: 0.8,
  lang: 'en-US'
};

// Initialize speech synthesis with better voice selection
function initializeSpeech() {
  const voices = speechSynthesis.getVoices();
  
  // Priority order for voice selection
  const preferredVoices = [
    'Google UK English Female',
    'Google US English Female', 
    'Microsoft Aria Online (Natural)',
    'Microsoft Jenny Online (Natural)',
    'Alex',
    'Samantha'
  ];
  
  // Try to find preferred voice
  for (const prefVoice of preferredVoices) {
    const voice = voices.find(v => v.name.includes(prefVoice));
    if (voice) {
      currentVoice = voice;
      break;
    }
  }
  
  // Fallback to first English voice
  if (!currentVoice) {
    currentVoice = voices.find(voice => 
      voice.lang.startsWith('en') && voice.name.toLowerCase().includes('female')
    ) || voices.find(voice => voice.lang.startsWith('en')) || voices[0];
  }
  
  console.log('Selected voice:', currentVoice?.name || 'Default');
}

// Enhanced text-to-speech with better error handling
function speakText(text) {
  if (!speechSynthesis || !text || !speechEnabled) return;
  
  // Clean text for better speech
  const cleanText = text
    .replace(/[{}\[\]"]/g, '') // Remove JSON artifacts
    .replace(/\n+/g, '. ') // Replace newlines with pauses
    .replace(/\s+/g, ' ') // Normalize whitespace
    .trim();
  
  if (!cleanText || cleanText.length < 2) return;
  
  // Stop any current speech
  speechSynthesis.cancel();
  
  const utterance = new SpeechSynthesisUtterance(cleanText);
  
  if (currentVoice) {
    utterance.voice = currentVoice;
  }
  
  utterance.rate = voiceConfig.rate;
  utterance.pitch = voiceConfig.pitch;
  utterance.volume = voiceConfig.volume;
  utterance.lang = voiceConfig.lang;
  
  // Add event listeners for better control
  utterance.onstart = () => console.log('Speech started');
  utterance.onend = () => console.log('Speech ended');
  utterance.onerror = (e) => console.error('Speech error:', e);
  
  speechSynthesis.speak(utterance);
}

// Enhanced speech recognition setup
function initializeSpeechRecognition() {
  if ('webkitSpeechRecognition' in window || 'SpeechRecognition' in window) {
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    speechRecognition = new SpeechRecognition();
    
    speechRecognition.continuous = false;
    speechRecognition.interimResults = true;
    speechRecognition.lang = 'en-US';
    speechRecognition.maxAlternatives = 1;
    
    speechRecognition.onstart = () => {
      isListening = true;
      listeningEl.classList.remove('hidden');
      micBtn.textContent = '🎤 Stop Listening';
      console.log('Voice recognition started');
    };
    
    speechRecognition.onresult = (event) => {
      let finalTranscript = '';
      let interimTranscript = '';
      
      for (let i = event.resultIndex; i < event.results.length; i++) {
        const transcript = event.results[i][0].transcript;
        if (event.results[i].isFinal) {
          finalTranscript += transcript;
        } else {
          interimTranscript += transcript;
        }
      }
      
      if (finalTranscript) {
        userText.value = finalTranscript;
        console.log('Final transcript:', finalTranscript);
      } else if (interimTranscript) {
        userText.value = interimTranscript;
      }
    };
    
    speechRecognition.onend = () => {
      isListening = false;
      listeningEl.classList.add('hidden');
      micBtn.textContent = '🎤 Start Voice';
      console.log('Voice recognition ended');
      
      // Auto-send if we have text
      if (userText.value.trim()) {
        setTimeout(() => {
          sendBtn.click();
        }, 1000);
      }
    };
    
    speechRecognition.onerror = (event) => {
      console.error('Speech recognition error:', event.error);
      isListening = false;
      listeningEl.classList.add('hidden');
      micBtn.textContent = '🎤 Start Voice';
    };
    
    return true;
  }
  
  return false;
}

// Initialize speech and recognition when voices are loaded
if (speechSynthesis.onvoiceschanged !== undefined) {
  speechSynthesis.onvoiceschanged = initializeSpeech;
}
initializeSpeech();

// Initialize speech recognition
const speechRecognitionAvailable = initializeSpeechRecognition();
if (!speechRecognitionAvailable) {
  console.warn('Speech recognition not available in this browser');
}

const roleSelection = document.getElementById('roleSelection');
const backBtn = document.getElementById('backBtn');
const card = document.getElementById('card');
const toggleSpeechBtn = document.getElementById('toggleSpeechBtn');

async function apiStart(role) {
  const res = await fetch(apiBase + '/start', { method: 'POST', headers: {'Content-Type': 'application/json'}, body: JSON.stringify({ role: role, mode: 'voice' }) });
  const data = await res.json();
  questionEl.textContent = data.question;
  
  // Speak the first question
  setTimeout(() => {
    speakText(data.question);
  }, 500);
}

async function apiRespond(text, efficientSkip=false) {
  const res = await fetch(apiBase + '/respond', { method: 'POST', headers: {'Content-Type': 'application/json'}, body: JSON.stringify({ userMessage: text, efficientSkip }) });
  const data = await res.json();
  
  // Handle interviewer feedback
    if (data.feedback) {
      console.log('Received feedback:', data.feedback);
      appendTranscript('Interviewer: ' + data.feedback);
      speakText(data.feedback);    // Pause before next question
    setTimeout(() => {
      if (data.type === 'follow-up') {
        questionEl.textContent = data.text;
        appendTranscript('Interviewer (follow-up): ' + data.text);
        speakText(data.text);
      } else if (data.type === 'question') {
        questionEl.textContent = data.text;
        appendTranscript('Interviewer: ' + data.text);
        speakText(data.text);
      } else if (data.type === 'evaluation') {
        const completeMsg = 'Thank you for your time. The interview is now complete. Please review your feedback below.';
        questionEl.textContent = completeMsg;
        appendTranscript('Interviewer: ' + completeMsg);
        speakText(completeMsg);
        feedbackCard.classList.remove('hidden');
        feedbackPre.textContent = JSON.stringify(data.report, null, 2);
      }
    }, 1500);
  } else {
    // Fallback for responses without feedback
    if (data.type === 'follow-up') {
      questionEl.textContent = data.text;
      appendTranscript('Interviewer (follow-up): ' + data.text);
      speakText(data.text);
    } else if (data.type === 'question') {
      questionEl.textContent = data.text;
      appendTranscript('Interviewer: ' + data.text);
      speakText(data.text);
    } else if (data.type === 'evaluation') {
      const completeMsg = 'Interview complete — see feedback below.';
      questionEl.textContent = completeMsg;
      appendTranscript('Interviewer: ' + completeMsg);
      speakText(completeMsg);
      feedbackCard.classList.remove('hidden');
      feedbackPre.textContent = JSON.stringify(data.report, null, 2);
    }
  }
}

function appendTranscript(line) {
  transcriptEl.textContent += '\n' + line;
}

// Role selection handlers
document.querySelectorAll('.role-btn').forEach(btn => {
  btn.addEventListener('click', async () => {
    selectedRole = btn.dataset.role;
    roleSelection.classList.add('hidden');
    card.classList.remove('hidden');
    questionEl.textContent = 'Starting your interview...';
    await apiStart(selectedRole);
  });
});

backBtn.addEventListener('click', () => {
  roleSelection.classList.remove('hidden');
  card.classList.add('hidden');
  feedbackCard.classList.add('hidden');
  questionEl.textContent = 'Select a role above to begin your interview.';
  selectedRole = null;
});

toggleSpeechBtn.addEventListener('click', () => {
  speechEnabled = !speechEnabled;
  toggleSpeechBtn.textContent = speechEnabled ? '🔊 Speech: ON' : '🔇 Speech: OFF';
  if (!speechEnabled) {
    speechSynthesis.cancel(); // Stop any current speech
  }
});

startBtn.addEventListener('click', () => apiStart(selectedRole));

sendBtn.addEventListener('click', async () => {
  const txt = userText.value.trim();
  if (!txt) return;
  userText.value = '';
  await apiRespond(txt);
});

// Old speech recognition code removed - now using enhanced speechRecognition

micBtn.addEventListener('click', () => {
  if (!speechRecognition) {
    alert('Voice recognition is not available in this browser. Please try Chrome or Edge.');
    return;
  }
  
  if (isListening) {
    speechRecognition.stop();
  } else {
    // Stop any current speech before listening
    speechSynthesis.cancel();
    speechRecognition.start();
  }
});

// Add voice settings button
const voiceSettingsBtn = document.getElementById('voiceSettingsBtn');
voiceSettingsBtn.addEventListener('click', () => {
  const newRate = prompt('Speech rate (0.5 - 2.0):', voiceConfig.rate);
  if (newRate && !isNaN(newRate)) {
    voiceConfig.rate = Math.max(0.5, Math.min(2.0, parseFloat(newRate)));
  }
  
  const newPitch = prompt('Speech pitch (0.5 - 2.0):', voiceConfig.pitch);
  if (newPitch && !isNaN(newPitch)) {
    voiceConfig.pitch = Math.max(0.5, Math.min(2.0, parseFloat(newPitch)));
  }
  
  speakText('Voice settings updated. This is how I sound now.');
});

// Edge-case handling: quick commands typed by efficient users
userText.addEventListener('keydown', (e) => {
  if (e.key === 'Enter' && e.shiftKey === false) {
    e.preventDefault();
    sendBtn.click();
  }
});

// Initialization: small visual polish
questionEl.textContent = 'Press Start to begin an interview.';
