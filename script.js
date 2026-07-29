// ==========================================
// CONFIGURATION
// ==========================================
const CONFIG = {
  API_URL: 'https://api.groq.com/openai/v1/chat/completions',
  API_KEY: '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', // Insert your API key here
  MODEL: 'openai/gpt-oss-120b'
};

const chatState = {
  name: '',
  birthdate: ''
};

// ==========================================
// MODULE 1: Input Parsing & Validation
// ==========================================
function validateAndParseInputs(name, birthdateStr, question) {
  const trimmedName = name ? name.trim() : '';
  const trimmedQuestion = question ? question.trim() : '';

  if (!trimmedName || !birthdateStr || !trimmedQuestion) {
    throw new Error('Please complete all form fields.');
  }

  const birthDateObj = new Date(birthdateStr);
  if (isNaN(birthDateObj.getTime())) {
    throw new Error('Invalid birthdate provided.');
  }

  const birthYear = birthDateObj.getFullYear();
  const currentYear = new Date().getFullYear();
  const age = currentYear - birthYear;

  return {
    name: trimmedName,
    birthdate: birthdateStr,
    age: age,
    question: trimmedQuestion
  };
}

// ==========================================
// MODULE 2: Prompt & Payload Construction
// ==========================================
function buildPayload(userData) {
  const systemPrompt = `You are 'Astra', an expert fortune teller and astrologer. 
Analyze the user's reading using their personal profile:
- Name: ${userData.name}
- Birthdate: ${userData.birthdate} (Age: ${userData.age})

Provide a personalized 3-part reading:
1) Astrological & Life Stage Energy
2) The Turning Point
3) The Personal Outcome

Keep the reading under 120 words, insightful, encouraging, and tailored directly to ${userData.name}.`;

  return {
    model: CONFIG.MODEL,
    messages: [
      { role: 'system', content: systemPrompt },
      { role: 'user', content: userData.question }
    ]
  };
}

// ==========================================
// MODULE 3: Async API Client & Output Formatter
// ==========================================
async function fetchOracleReading(payload) {
  const response = await fetch(CONFIG.API_URL, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${CONFIG.API_KEY}`
    },
    body: JSON.stringify(payload)
  });

  if (!response.ok) {
    throw new Error(`API returned HTTP status ${response.status}`);
  }

  const data = await response.json();
  const rawContent = data.choices[0]?.message?.content;

  if (!rawContent) {
    throw new Error('Received an empty reading response.');
  }

  return rawContent.replace(/\n/g, '<br>');
}

function appendMessage(role, content) {
  const chatHistory = document.getElementById('chatHistory');
  const message = document.createElement('div');
  message.className = `message ${role}`;
  message.innerHTML = content;
  chatHistory.appendChild(message);
  chatHistory.scrollTop = chatHistory.scrollHeight;
}

// ==========================================
// SESSION STARTUP
// ==========================================
function startChatSession() {
  const nameInput = document.getElementById('userName').value;
  const birthdateInput = document.getElementById('userBirthdate').value;

  try {
    const userData = validateAndParseInputs(nameInput, birthdateInput, 'Starting session');
    chatState.name = userData.name;
    chatState.birthdate = userData.birthdate;

    document.getElementById('setupSection').classList.add('hidden');
    document.getElementById('chatSection').classList.remove('hidden');
    appendMessage('assistant', `Welcome, ${chatState.name}. Ask Astra a question to begin.`);
  } catch (err) {
    alert(err.message);
  }
}

async function handleUserMessage(event) {
  event.preventDefault();

  const userInput = document.getElementById('userInput');
  const question = userInput.value.trim();

  if (!chatState.name || !chatState.birthdate) {
    alert('Please start the reading first.');
    return;
  }

  if (!question) {
    return;
  }

  appendMessage('user', question);
  userInput.value = '';

  try {
    appendMessage('assistant', '<i>Astra is reading the stars...</i>');

    const userData = validateAndParseInputs(chatState.name, chatState.birthdate, question);
    const payload = buildPayload(userData);
    const formattedResult = await fetchOracleReading(payload);

    const chatHistory = document.getElementById('chatHistory');
    chatHistory.lastElementChild.remove();
    appendMessage('assistant', formattedResult);
  } catch (err) {
    const chatHistory = document.getElementById('chatHistory');
    if (chatHistory.lastElementChild && chatHistory.lastElementChild.innerHTML.includes('Astra is reading the stars')) {
      chatHistory.lastElementChild.remove();
    }
    appendMessage('assistant', `⚠️ <b>Error:</b> ${err.message}`);
  }
}

// ==========================================
// MAIN UI CONTROLLER (E2E Integration Layer)
// ==========================================
async function handleFormSubmit(event) {
  event.preventDefault();

  const nameInput = document.getElementById('userName').value;
  const birthdateInput = document.getElementById('userBirthdate').value;
  const questionInput = document.getElementById('userQuestion').value;
  const resultDiv = document.getElementById('result');

  resultDiv.classList.remove('error');

  try {
    const userData = validateAndParseInputs(nameInput, birthdateInput, questionInput);

    resultDiv.innerHTML = `🔮 <i>Astra is analyzing ${userData.name}'s natal energy...</i>`;
    resultDiv.classList.remove('hidden');

    const payload = buildPayload(userData);
    const formattedResult = await fetchOracleReading(payload);

    resultDiv.innerHTML = formattedResult;
  } catch (err) {
    console.error('Execution Error:', err);
    resultDiv.classList.add('error');
    resultDiv.innerHTML = `⚠️ <b>Error:</b> ${err.message}`;
    resultDiv.classList.remove('hidden');
  }
}

if (typeof module !== 'undefined' && module.exports) {
  module.exports = { validateAndParseInputs, buildPayload, fetchOracleReading };
}
