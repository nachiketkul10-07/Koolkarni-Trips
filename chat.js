(()=>{
  'use strict';
  if (document.querySelector('.kt-chat-launch')) return;

  const launch = document.createElement('button');
  launch.className = 'kt-chat-launch';
  launch.textContent = '✦ Travel Assistant';
  launch.setAttribute('aria-expanded', 'false');
  launch.setAttribute('aria-label', 'Open Koolkarni Trips travel assistant');

  const box = document.createElement('section');
  box.className = 'kt-chat';
  box.setAttribute('aria-label', 'Travel assistant');

  const head = document.createElement('div');
  head.className = 'kt-chat-head';
  head.innerHTML = `
    <div style="display:flex;align-items:center;gap:10px">
      <div style="width:34px;height:34px;border-radius:50%;background:var(--sunset);display:grid;place-items:center;color:var(--midnight);font-weight:900;font-size:1.05rem;box-shadow:0 2px 6px rgba(0,0,0,0.25);flex:none">✦</div>
      <div>
        <div style="font-weight:800;font-size:0.95rem;line-height:1.2;color:#fff8e8">Koolkarni Assistant</div>
        <div style="font-size:0.74rem;color:rgba(255,248,232,0.72);display:flex;align-items:center;gap:5px">
          <span style="width:7px;height:7px;border-radius:50%;background:#4ade80;display:inline-block"></span> 558k Places • Database Connected
        </div>
      </div>
    </div>
    <button type="button" aria-label="Close chat" class="kt-chat-close-btn">×</button>
  `;

  const log = document.createElement('div');
  log.className = 'kt-chat-log';
  log.setAttribute('aria-live', 'polite');

  const suggestions = document.createElement('div');
  suggestions.className = 'kt-chat-suggestions';
  suggestions.setAttribute('aria-label', 'Suggested questions');

  const prompts = [
    'bol na',
    'bolo na',
    'पुणे ते मुंबई बस दाखवा',
    'pune te mumbai bus dakhva na',
    'delhi se jaipur train batao na',
    'ticket kasa book karaycha',
    'ticket kaise book kare',
    'रद्द करण्याचे नियम काय आहेत?',
    'Explain DBMS architecture'
  ];

  const form = document.createElement('form');
  form.className = 'kt-chat-form';
  const input = document.createElement('input');
  input.maxLength = 1200;
  input.required = true;
  input.placeholder = "Ask in English, मराठी, हिंदी, Minglish ('bol na'), Hinglish ('bolo na')...";
  input.setAttribute('aria-label', 'Your travel question');
  const send = document.createElement('button');
  send.type = 'submit';
  send.className = 'kt-chat-send-btn';
  send.innerHTML = '<span>Send</span> <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><line x1="22" y1="2" x2="11" y2="13"></line><polygon points="22 2 15 22 11 13 2 9 22 2"></polygon></svg>';
  form.append(input, send);
  box.append(head, log, suggestions, form);
  document.body.append(launch, box);

  function escapeHtml(text) {
    return String(text || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;');
  }

  function formatContent(text) {
    const escaped = escapeHtml(text);
    // Format bold text **word**
    const withBold = escaped.replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>');
    // Format inline code `code`
    const withCode = withBold.replace(/`([^`]+)`/g, '<code style="background:rgba(0,0,0,0.06);padding:2px 5px;border-radius:4px">$1</code>');
    // Preserve newlines with paragraphs or line breaks
    return withCode.replace(/\n/g, '<br>');
  }

  function show(role, content) {
    const message = document.createElement('div');
    message.className = 'kt-chat-msg' + (role === 'user' ? ' user' : '');
    message.innerHTML = formatContent(content);
    log.append(message);
    log.scrollTop = log.scrollHeight;
    return message;
  }

  function renderActions(parent, actions) {
    for (const action of (Array.isArray(actions) ? actions : [])) {
      if (typeof action.href !== 'string' || !/^(?:hotels\.html|transport\.html|login\.html|bookings\.html)\b/.test(action.href)) continue;
      const link = document.createElement('a');
      link.className = 'kt-chat-action';
      link.href = action.href;
      link.textContent = String(action.label || 'Open').slice(0, 60);
      parent.append(link);
    }
  }

  let history = [], busy = false;
  try {
    history = JSON.parse(sessionStorage.getItem('kt_chat_history_v2') || '[]').filter(m => m && ['user','assistant'].includes(m.role) && typeof m.content === 'string').slice(-8);
  } catch {}

  if (!history.length) {
    show('assistant', 'Hello / नमस्कार / नमस्ते! I am your multilingual travel assistant. You can speak to me in English, मराठी, हिंदी, Español, or any language you prefer. How can I help you today?');
  } else {
    history.forEach(m => show(m.role, m.content));
  }

  for (const prompt of prompts) {
    const button = document.createElement('button');
    button.type = 'button';
    button.textContent = prompt;
    button.onclick = () => {
      if (!busy) {
        input.value = prompt;
        form.requestSubmit();
      }
    };
    suggestions.append(button);
  }

  function open(value) {
    box.classList.toggle('open', value);
    launch.setAttribute('aria-expanded', String(value));
    if (value) input.focus();
  }

  launch.onclick = () => open(!box.classList.contains('open'));
  head.querySelector('button').onclick = () => open(false);

  async function submit(messageText, retry = false) {
    if (busy) return;
    if (!retry) {
      show('user', messageText);
      history.push({ role: 'user', content: messageText });
    }
    const waiting = retry ? (log.lastElementChild?.classList.contains('error') ? log.lastElementChild : show('assistant', 'Retrying…')) : show('assistant', 'Thinking…');
    waiting.classList.remove('error');
    busy = true;
    send.disabled = true;
    send.innerHTML = '<span>…</span>';
    const controller = new AbortController(), timeout = setTimeout(() => controller.abort(), 30000);

    try {
      const compactHistory = history.filter(m => m.role !== 'user' || m.content !== messageText).slice(-6).map(m => ({ role: m.role, content: m.content.slice(0, 600) }));
      const response = await fetch('/api/v1/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'same-origin',
        body: JSON.stringify({ message: messageText, history: compactHistory }),
        signal: controller.signal
      });
      const data = await response.json();
      if (!response.ok) {
        throw Error(data.error || 'The travel assistant could not complete that request.');
      }
      const replyText = data.reply || 'I could not prepare a useful answer. Please try asking again.';
      waiting.innerHTML = formatContent(replyText);
      renderActions(waiting, data.actions);
      history.push({ role: 'assistant', content: replyText });
      history = history.slice(-8);
      try {
        sessionStorage.setItem('kt_chat_history_v2', JSON.stringify(history));
      } catch {}
    } catch (error) {
      waiting.classList.add('error');
      waiting.textContent = error.name === 'AbortError' ? 'That search took too long. Please try again.' : (error.message || 'The assistant is temporarily unavailable.');
      const retryButton = document.createElement('button');
      retryButton.type = 'button';
      retryButton.textContent = 'Retry';
      retryButton.onclick = () => submit(messageText, true);
      waiting.append(document.createTextNode(' '), retryButton);
    } finally {
      clearTimeout(timeout);
      busy = false;
      send.disabled = false;
      send.innerHTML = '<span>Send</span> <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><line x1="22" y1="2" x2="11" y2="13"></line><polygon points="22 2 15 22 11 13 2 9 22 2"></polygon></svg>';
      log.scrollTop = log.scrollHeight;
    }
  }

  form.addEventListener('submit', event => {
    event.preventDefault();
    const question = input.value.trim();
    if (question && !busy) {
      input.value = '';
      submit(question);
    }
  });
})();
