// ============================================================
//  Coach AI — AI Trainer Integration for FridgeChef
//  Drop this file next to your app.js and include it in index.html
// ============================================================

// ⬇️  Set this to your deployed Coach AI URL
const COACH_AI_URL = 'https://chef-trainer-ai--shaheer11coco.replit.app';

let aiConversationId = localStorage.getItem('aiConversationId')
  ? parseInt(localStorage.getItem('aiConversationId'))
  : null;
let aiIsStreaming = false;

// ─── Init ───────────────────────────────────────────────────
function initAITrainer() {
  const sendBtn  = document.getElementById('ai-send-btn');
  const input    = document.getElementById('ai-input');
  const newChat  = document.getElementById('ai-new-chat');

  if (!sendBtn || !input) return;

  sendBtn.addEventListener('click', () => window.handleAISend());

  input.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      window.handleAISend();
    }
  });

  input.addEventListener('input', () => {
    input.style.height = 'auto';
    input.style.height = Math.min(input.scrollHeight, 130) + 'px';
  });

  newChat?.addEventListener('click', resetAIChat);
  attachPromptChips();

  // Restore previous session
  if (aiConversationId) loadAIConversation(aiConversationId);
}

function attachPromptChips() {
  document.querySelectorAll('.ai-prompt-chip').forEach(chip => {
    chip.addEventListener('click', () => {
      const input = document.getElementById('ai-input');
      if (input) {
        input.value = chip.dataset.prompt;
        input.dispatchEvent(new Event('input'));
        window.handleAISend();
      }
    });
  });
}

// ─── Load existing conversation ─────────────────────────────
async function loadAIConversation(id) {
  try {
    const res = await fetch(`${COACH_AI_URL}/api/openai/conversations/${id}`);
    if (!res.ok) { clearAISession(); return; }
    const data = await res.json();
    if (data.messages && data.messages.length > 0) {
      hideAIWelcome();
      data.messages.forEach(m => renderAIMessage(m.role, m.content, false));
      scrollAIToBottom();
    }
  } catch (e) {
    clearAISession();
  }
}

// ─── Send message ────────────────────────────────────────────
window.handleAISend = async function(customContent = null) {
  const input   = document.getElementById('ai-input');
  const sendBtn = document.getElementById('ai-send-btn');
  const content = customContent || input?.value.trim();
  if (!content || aiIsStreaming) return;

  if (input) {
    input.value = '';
    input.style.height = 'auto';
  }
  aiIsStreaming = true;
  if (sendBtn) sendBtn.disabled = true;

  hideAIWelcome();
  renderAIMessage('user', content, false);

  const typingId = showAITyping();

  try {
    // Create conversation on first message
    if (!aiConversationId) {
      const title = content.split(' ').slice(0, 6).join(' ');
      const r = await fetch(`${COACH_AI_URL}/api/openai/conversations`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ title }),
      });
      const conv = await r.json();
      aiConversationId = conv.id;
      localStorage.setItem('aiConversationId', aiConversationId);
    }

    // Open SSE stream
    const response = await fetch(
      `${COACH_AI_URL}/api/openai/conversations/${aiConversationId}/messages`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ content }),
      }
    );

    if (!response.body) throw new Error('No body');

    removeAITyping(typingId);
    const bubble = renderAIMessage('assistant', '', true);

    const reader  = response.body.getReader();
    const decoder = new TextDecoder();
    let buffer = '';
    let full   = '';

    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      buffer += decoder.decode(value, { stream: true });
      const lines = buffer.split('\n');
      buffer = lines.pop() ?? '';
      for (const line of lines) {
        if (!line.startsWith('data: ')) continue;
        try {
          const json = JSON.parse(line.slice(6));
          if (json.content) {
            full += json.content;
            updateAIBubble(bubble, full, true);
            scrollAIToBottom();
          }
          if (json.done) updateAIBubble(bubble, full, false);
        } catch (_) {}
      }
    }

    updateAIBubble(bubble, full, false);

  } catch (err) {
    removeAITyping(typingId);
    renderAIMessage(
      'assistant',
      'Connection error — please check your internet and try again.',
      false
    );
  } finally {
    aiIsStreaming = false;
    if (sendBtn) sendBtn.disabled = false;
    input?.focus();
  }
}

// ─── New chat ────────────────────────────────────────────────
function resetAIChat() {
  clearAISession();
  const messages = document.getElementById('ai-messages');
  if (!messages) return;
  messages.innerHTML = buildWelcomeHTML();
  attachPromptChips();
}

function clearAISession() {
  aiConversationId = null;
  localStorage.removeItem('aiConversationId');
}

// ─── Render helpers ──────────────────────────────────────────
function hideAIWelcome() {
  const el = document.getElementById('ai-welcome');
  if (!el) return;
  el.style.transition = 'opacity 0.3s, transform 0.3s';
  el.style.opacity = '0';
  el.style.transform = 'translateY(-10px)';
  setTimeout(() => el.remove(), 320);
}

function renderAIMessage(role, content, streaming) {
  const messages = document.getElementById('ai-messages');
  const wrapper  = document.createElement('div');
  wrapper.className = `ai-msg-row ai-msg-${role}`;

  const avatar = document.createElement('div');
  avatar.className = 'ai-avatar';
  avatar.textContent = role === 'user' ? 'U' : '🔥';

  const bubble = document.createElement('div');
  bubble.className = 'ai-bubble';

  if (role === 'user') {
    bubble.textContent = content;
  } else if (content) {
    bubble.innerHTML = aiMarkdown(content);
  }

  if (streaming) {
    const cursor = document.createElement('span');
    cursor.className = 'ai-cursor';
    bubble.appendChild(cursor);
  }

  if (role === 'user') {
    wrapper.appendChild(bubble);
    wrapper.appendChild(avatar);
  } else {
    wrapper.appendChild(avatar);
    wrapper.appendChild(bubble);
  }

  messages.appendChild(wrapper);
  scrollAIToBottom();
  return bubble;
}

function updateAIBubble(bubble, content, streaming) {
  bubble.innerHTML = aiMarkdown(content);
  if (streaming) {
    const cursor = document.createElement('span');
    cursor.className = 'ai-cursor';
    bubble.appendChild(cursor);
  }
}

function showAITyping() {
  const id = 'ai-typing-' + Date.now();
  const messages = document.getElementById('ai-messages');
  const wrapper = document.createElement('div');
  wrapper.id = id;
  wrapper.className = 'ai-msg-row ai-msg-assistant';
  wrapper.innerHTML = `
    <div class="ai-avatar">🔥</div>
    <div class="ai-bubble ai-typing">
      <span class="ai-dot"></span>
      <span class="ai-dot"></span>
      <span class="ai-dot"></span>
    </div>`;
  messages.appendChild(wrapper);
  scrollAIToBottom();
  return id;
}

function removeAITyping(id) {
  document.getElementById(id)?.remove();
}

function scrollAIToBottom() {
  const el = document.getElementById('ai-messages');
  if (el) el.scrollTop = el.scrollHeight;
}

function buildWelcomeHTML() {
  return `
    <div class="ai-welcome" id="ai-welcome">
      <div class="ai-welcome-icon">🔥</div>
      <h3>Meet Your AI Coach</h3>
      <p>Your personal expert in food, fitness, and healthy habits — all in one place.</p>
      <div class="ai-quick-prompts">
        <button class="ai-prompt-chip" data-prompt="I want to lose weight. What should I eat today and this week?">Lose Weight</button>
        <button class="ai-prompt-chip" data-prompt="Give me a high-protein meal plan to build muscle.">Build Muscle</button>
        <button class="ai-prompt-chip" data-prompt="Give me a 20-minute beginner workout I can do at home right now.">Quick Workout</button>
        <button class="ai-prompt-chip" data-prompt="What are the most important healthy habits I should build this week?">Build Habits</button>
      </div>
    </div>`;
}

// ─── Simple Markdown renderer ────────────────────────────────
function aiMarkdown(text) {
  const lines   = text.split('\n');
  let html      = '';
  let inList    = false;

  for (let i = 0; i < lines.length; i++) {
    let line = lines[i]
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

    // Headings
    if (/^### (.+)/.test(line)) {
      if (inList) { html += '</ul>'; inList = false; }
      html += `<h4 class="ai-h4">${line.replace(/^### /, '')}</h4>`;
      continue;
    }
    if (/^## (.+)/.test(line)) {
      if (inList) { html += '</ul>'; inList = false; }
      html += `<h3 class="ai-h3">${line.replace(/^## /, '')}</h3>`;
      continue;
    }

    // Bullet list
    if (/^[-*•] (.+)/.test(line)) {
      if (!inList) { html += '<ul class="ai-list">'; inList = true; }
      const item = line.replace(/^[-*•] /, '');
      html += `<li>${inlineFormat(item)}</li>`;
      continue;
    }

    // Numbered list
    if (/^\d+\. (.+)/.test(line)) {
      if (!inList) { html += '<ol class="ai-list">'; inList = true; }
      const item = line.replace(/^\d+\. /, '');
      html += `<li>${inlineFormat(item)}</li>`;
      continue;
    }

    // Close list
    if (inList) { html += '</ul>'; inList = false; }

    // Empty line = paragraph break
    if (line.trim() === '') {
      html += '<br>';
      continue;
    }

    html += `<p>${inlineFormat(line)}</p>`;
  }

  if (inList) html += '</ul>';
  return html;
}

function inlineFormat(text) {
  return text
    .replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
    .replace(/\*(.+?)\*/g,     '<em>$1</em>')
    .replace(/`(.+?)`/g,       '<code>$1</code>');
}

// ─── Trigger AI Cooking ─────────────────────────────────────
window.triggerAICooking = function(recipe) {
  const prompt = `I want to cook "${recipe.name}". 
  
Description: ${recipe.description}

Steps:
${recipe.steps.map((s, i) => `${i+1}. ${s}`).join('\n')}

Can you guide me through this recipe step-by-step? Please start with the first step and wait for me to say "next" or ask a question before moving on.`;

  // Switch to AI tab if not already there
  const tabAi = document.getElementById('tab-ai');
  if (tabAi) tabAi.click();

  // Give a small timeout for the UI to switch
  setTimeout(() => {
    window.handleAISend(prompt);
  }, 300);
};

// ─── Boot ────────────────────────────────────────────────────
document.addEventListener('DOMContentLoaded', initAITrainer);
