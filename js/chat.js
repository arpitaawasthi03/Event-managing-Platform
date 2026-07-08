import { getEvents } from './storage.js';
import { sanitizeHTML } from './utils.js';

export function initChatbot() {
  const chatToggleBtn = document.getElementById('chat-toggle-btn');
  const chatWindow = document.getElementById('chat-window');
  const closeChatBtn = document.getElementById('close-chat-btn');
  const chatForm = document.getElementById('chat-form');
  const chatInput = document.getElementById('chat-input');
  const chatMessages = document.getElementById('chat-messages');

  if (!chatToggleBtn || !chatWindow || !closeChatBtn || !chatForm || !chatInput || !chatMessages) {
    return; // Chatbot elements not present on this page
  }

  // Initial welcome message
  let welcomeSent = false;

  // Toggle chat window open/close
  chatToggleBtn.addEventListener('click', () => {
    const isOpen = chatWindow.style.display === 'flex';
    if (isOpen) {
      chatWindow.style.display = 'none';
    } else {
      chatWindow.style.display = 'flex';
      // Hide unread notification badge once chat is opened
      const unreadDot = chatToggleBtn.querySelector('.unread-dot');
      if (unreadDot) unreadDot.style.display = 'none';
      
      // Send welcome message if not already sent
      if (!welcomeSent) {
        sendBotResponse("Hi! I'm your GatherWay Event Assistant. Ask me about upcoming events (e.g. 'Show tech events', 'music', 'workshops', or 'weekend events')!");
        welcomeSent = true;
      }
      scrollToBottom();
      chatInput.focus();
    }
  });

  closeChatBtn.addEventListener('click', () => {
    chatWindow.style.display = 'none';
  });

  // Handle Form Submission
  chatForm.addEventListener('submit', (e) => {
    e.preventDefault();
    const messageText = chatInput.value.trim();
    if (!messageText) return;

    // Render User Message
    appendMessage(messageText, 'user');
    chatInput.value = '';
    scrollToBottom();

    // Trigger Bot Response with Typing Loader
    showTypingIndicator();
    scrollToBottom();

    setTimeout(() => {
      removeTypingIndicator();
      processUserQuery(messageText);
      scrollToBottom();
    }, 800); // realistic reading & typing delay
  });

  function appendMessage(text, sender, htmlContent = null) {
    const timestamp = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    const messageDiv = document.createElement('div');
    messageDiv.className = `chat-message ${sender}`;

    const bubble = document.createElement('div');
    bubble.className = 'message-bubble';
    
    if (htmlContent) {
      bubble.innerHTML = htmlContent;
    } else {
      bubble.textContent = text;
    }

    const time = document.createElement('span');
    time.className = 'message-time';
    time.textContent = timestamp;

    messageDiv.appendChild(bubble);
    messageDiv.appendChild(time);
    chatMessages.appendChild(messageDiv);
  }

  function sendBotResponse(text, htmlContent = null) {
    appendMessage(text, 'bot', htmlContent);
  }

  function showTypingIndicator() {
    const indicator = document.createElement('div');
    indicator.className = 'typing-indicator';
    indicator.id = 'chat-typing-indicator';
    indicator.innerHTML = `
      <span class="typing-dot"></span>
      <span class="typing-dot"></span>
      <span class="typing-dot"></span>
    `;
    chatMessages.appendChild(indicator);
  }

  function removeTypingIndicator() {
    const indicator = document.getElementById('chat-typing-indicator');
    if (indicator) {
      indicator.remove();
    }
  }

  function scrollToBottom() {
    chatMessages.scrollTop = chatMessages.scrollHeight;
  }

  // Keyword Analyzer
  function processUserQuery(query) {
    const normalized = query.toLowerCase().trim();
    const events = getEvents();

    // 1. GREETINGS
    if (normalized === 'hi' || normalized === 'hello' || normalized === 'hey' || normalized.includes('help')) {
      sendBotResponse("Hello! How can I help you today? You can search for event categories like 'Technology', 'Music', 'Workshops', 'Sports', or ask for 'weekend events'.");
      return;
    }

    // 2. TECH / TECHNOLOGY
    if (normalized.includes('tech') || normalized.includes('technology') || normalized.includes('code') || normalized.includes('developer')) {
      const matches = events.filter(e => e.category.toLowerCase() === 'technology');
      if (matches.length > 0) {
        const listHtml = buildEventListHtml(matches, "Here are our upcoming technology events:");
        sendBotResponse(null, listHtml);
      } else {
        sendBotResponse("I couldn't find any upcoming Technology events at the moment.");
      }
      return;
    }

    // 3. MUSIC / CONCERT
    if (normalized.includes('music') || normalized.includes('concert') || normalized.includes('song') || normalized.includes('jazz')) {
      const matches = events.filter(e => e.category.toLowerCase() === 'music');
      if (matches.length > 0) {
        const listHtml = buildEventListHtml(matches, "Here are our upcoming music events:");
        sendBotResponse(null, listHtml);
      } else {
        sendBotResponse("We don't have any Music events listed currently.");
      }
      return;
    }

    // 4. WORKSHOPS / LEARN / BOOTCAMPS
    if (normalized.includes('workshop') || normalized.includes('learn') || normalized.includes('bootcamp')) {
      const matches = events.filter(e => e.category.toLowerCase() === 'workshop');
      if (matches.length > 0) {
        const listHtml = buildEventListHtml(matches, "Here are our upcoming workshops:");
        sendBotResponse(null, listHtml);
      } else {
        sendBotResponse("There are no active workshops scheduled at this time.");
      }
      return;
    }

    // 5. WEEKEND
    if (normalized.includes('weekend') || normalized.includes('saturday') || normalized.includes('sunday')) {
      const matches = events.filter(e => {
        const parts = e.date.split('-');
        if (parts.length === 3) {
          const date = new Date(parts[0], parts[1] - 1, parts[2]);
          const day = date.getDay(); // 0 is Sunday, 6 is Saturday
          return day === 0 || day === 6;
        }
        return false;
      });
      if (matches.length > 0) {
        const listHtml = buildEventListHtml(matches, "Here are the events happening this weekend:");
        sendBotResponse(null, listHtml);
      } else {
        sendBotResponse("There are no events scheduled on the weekend. Feel free to browse weekday workshops!");
      }
      return;
    }

    // 6. DEFAULT FALLBACK
    sendBotResponse("I'm sorry, I couldn't understand that. Try asking about technology, music, workshops, or upcoming weekend events.");
  }

  function buildEventListHtml(eventArray, headingText) {
    let html = `<p>${sanitizeHTML(headingText)}</p><ul class="bot-event-list">`;
    eventArray.forEach(evt => {
      html += `
        <li class="bot-event-item">
          <div>
            <a href="event.html?id=${evt.id}">${sanitizeHTML(evt.title)}</a>
            <br>
            <span>${sanitizeHTML(evt.venue)}</span>
          </div>
        </li>
      `;
    });
    html += '</ul>';
    return html;
  }
}
