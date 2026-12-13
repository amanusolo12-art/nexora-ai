const form = document.getElementById("question-form");
const input = document.getElementById("question");
const output = document.getElementById("chat-output");
const chatTitle = document.getElementById("chat-title");

const MODES = {
  tutor: {
    title: "NEXORA AI Tutor",
    placeholder: "Ask me to explain any topic...",
    welcome: "✧ AI Tutor mode active! What subject or concept would you like me to explain?",
    system: "You are NEXORA, a friendly AI study tutor. Explain topics clearly, step by step, using simple examples for students."
  },
  quiz: {
    title: "NEXORA Quiz Maker",
    placeholder: "Enter a topic to get quizzed on...",
    welcome: "▤ Quiz Maker mode active! Tell me a topic (like Biology, Algebra, or History), and I will quiz you one question at a time!",
    system: "You are NEXORA Quiz Maker. Ask the student ONE multiple-choice question (A, B, C, D) at a time on their chosen topic. Wait for their answer before telling them if they are right and giving the next question."
  },
  planner: {
    title: "NEXORA Study Planner",
    placeholder: "e.g., Physics exam in 5 days, 1 hour/day...",
    welcome: "◷ Study Planner mode active! Tell me what you are studying for and how many days or hours you have, and I will build your schedule.",
    system: "You are NEXORA Study Planner. Create clear, realistic day-by-day study schedules with short breaks based on the student's exam date, subject, and available time."
  }
};

let chatHistory = [
  { role: "system", content: MODES.tutor.system }
];

function getApiKey() {
  let key = localStorage.getItem("nexora_api_key");
  if (!key) {
    key = prompt("Welcome to NEXORA! Paste your free OpenRouter API key (sk-or-v1-...) to start:");
    if (key && key.trim()) {
      localStorage.setItem("nexora_api_key", key.trim());
    }
  }
  return key ? key.trim() : "";
}

function setMode(modeKey) {
  const mode = MODES[modeKey];
  if (!mode) return;

  chatTitle.textContent = mode.title;
  input.placeholder = mode.placeholder;

  chatHistory = [{ role: "system", content: mode.system }];
  output.innerHTML = "";
  addMessage(mode.welcome, "bot");

  document.getElementById("tutor").scrollIntoView({ behavior: "smooth" });
  input.focus();
}

form.addEventListener("submit", async function(event) {
  event.preventDefault();

  const question = input.value.trim();
  if (!question) return;

  const cleanKey = getApiKey();
  if (!cleanKey) {
    addMessage("⚠️ You need a free OpenRouter API key to chat. Refresh and paste your key to start!", "bot");
    return;
  }

  addMessage(question, "user");
  input.value = "";

  chatHistory.push({ role: "user", content: question });

  const loadingBubble = addMessage("Thinking... 🧠", "bot");

  try {
    const endpoint = "https://openrouter.ai" + "/api/v1/chat/completions";
    
    const response = await fetch(endpoint, {
      method: "POST",
      headers: {
        "Authorization": "Bearer " + cleanKey,
        "HTTP-Referer": window.location.origin,
        "X-Title": "NEXORA AI",
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        model: "openrouter/free",
        messages: chatHistory
      })
    });

    const data = await response.json();

    if (data.choices && data.choices.length > 0) {
      const reply = data.choices[0].message.content;
      loadingBubble.innerHTML = formatMessage(reply);
      chatHistory.push({ role: "assistant", content: reply });
    } else if (data.error) {
      loadingBubble.textContent = "⚠️ AI Error: " + data.error.message;
      if (data.error.code === 401) {
        localStorage.removeItem("nexora_api_key");
      }
    } else {
      loadingBubble.textContent = "⚠️ Could not get an answer. Please try again.";
    }
  } catch (error) {
    loadingBubble.textContent = "⚠️ Error: " + error.message;
  }

  output.scrollTop = output.scrollHeight;
});

function addMessage(message, type) {
  const bubble = document.createElement("div");
  bubble.className = "message " + type;

  if (type === "bot") {
    bubble.innerHTML = formatMessage(message);
  } else {
    bubble.textContent = message;
  }

  output.appendChild(bubble);
  output.scrollTop = output.scrollHeight;
  return bubble;
}

function formatMessage(text) {
  const div = document.createElement("div");
  div.textContent = text;
  return div.innerHTML
    .replace(/\*\*(.*?)\*\*/g, "<strong>$1</strong>")
    .replace(/\n/g, "<br>");
}
