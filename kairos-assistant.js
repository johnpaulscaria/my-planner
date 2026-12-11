/* Kairos Core v0.1 — local-first command centre. Does not mutate planner.v1. */
(function () {
  'use strict';
  const STORE = 'kairos.core.v1';
  const $ = (id) => document.getElementById(id);
  const today = () => {
    const d = new Date();
    return [d.getFullYear(), String(d.getMonth()+1).padStart(2,'0'), String(d.getDate()).padStart(2,'0')].join('-');
  };
  const safe = (value) => String(value == null ? '' : value).replace(/[&<>"']/g, c => ({
    '&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'
  }[c]));
  const makeId = () => (window.crypto && crypto.randomUUID) ? crypto.randomUUID() : 'k-' + Date.now() + '-' + Math.random().toString(36).slice(2,8);
  const load = () => {
    try {
      const value = JSON.parse(localStorage.getItem(STORE) || '{}');
      return {
        tasks: Array.isArray(value.tasks) ? value.tasks : [],
        memories: Array.isArray(value.memories) ? value.memories : [],
        conversations: Array.isArray(value.conversations) ? value.conversations : [],
        preferences: value.preferences && typeof value.preferences === 'object' ? value.preferences : {}
      };
    } catch (_) {
      return { tasks: [], memories: [], conversations: [], preferences: {} };
    }
  };
  let state = load();
  let recognition = null;
  let listening = false;
  let voiceReply = false;
  let lastAssistantReply = '';

  function persist() {
    try { localStorage.setItem(STORE, JSON.stringify(state)); }
    catch (_) { setStatus('Storage is full — export or clear some Kairos notes.', true); }
  }
  function plannerSnapshot() {
    try {
      const p = JSON.parse(localStorage.getItem('planner.v1') || '{}');
      return {
        events: Array.isArray(p.events) ? p.events : [],
        habits: Array.isArray(p.habits) ? p.habits : [],
        books: Array.isArray(p.books) ? p.books : []
      };
    } catch (_) { return { events: [], habits: [], books: [] }; }
  }
  function dateLabel(date) {
    return new Date(date + 'T12:00:00').toLocaleDateString(undefined, { weekday:'short', month:'short', day:'numeric' });
  }
  function greeting() {
    const h = new Date().getHours();
    return h < 12 ? 'Good morning' : h < 17 ? 'Good afternoon' : 'Good evening';
  }
  function setStatus(message, error) {
    const node = $('kairos-core-status');
    if (node) {
      node.textContent = message;
      node.classList.toggle('is-error', !!error);
    }
  }
  function renderHome() {
    const now = today();
    const plan = plannerSnapshot();
    const openTasks = state.tasks.filter(t => !t.done);
    const todayEvents = plan.events.filter(e => e && e.date === now).sort((a,b) => String(a.time || '').localeCompare(String(b.time || '')));
    const nextEvents = plan.events.filter(e => e && e.date > now).sort((a,b) => String(a.date).localeCompare(String(b.date))).slice(0,2);
    const overline = document.querySelector('.home-intro .home-overline');
    if (overline) overline.textContent = new Date().toLocaleDateString(undefined, { weekday:'long', day:'2-digit', month:'long', year:'numeric' }).toUpperCase();
    const hello = $('kairos-greeting');
    if (hello) hello.textContent = greeting() + '.';
    const date = $('kairos-briefing-date');
    if (date) date.textContent = new Date().toLocaleDateString(undefined, { weekday:'long', month:'long', day:'numeric' });
    const taskCount = $('kairos-open-count');
    if (taskCount) taskCount.textContent = String(openTasks.length);
    const eventCount = $('kairos-events-count');
    if (eventCount) eventCount.textContent = String(todayEvents.length);
    const bookCount = $('kairos-reading-count');
    if (bookCount) bookCount.textContent = String(plan.books.filter(b => b && b.status === 'reading').length);

    const lines = [];
    if (todayEvents.length) {
      todayEvents.slice(0,3).forEach(e => lines.push('<li><span class="brief-dot"></span><span><b>' + safe(e.title || 'Untitled event') + '</b><small>' + (e.time ? safe(e.time) + ' · ' : '') + 'Today</small></span></li>'));
    } else {
      lines.push('<li><span class="brief-dot"></span><span><b>No events scheduled today</b><small>Keep some room for focused work.</small></span></li>');
    }
    if (openTasks.length) {
      lines.push('<li><span class="brief-dot brief-dot-cyan"></span><span><b>' + openTasks.length + ' open Kairos ' + (openTasks.length === 1 ? 'task' : 'tasks') + '</b><small>' + safe(openTasks[0].text) + '</small></span></li>');
    } else {
      lines.push('<li><span class="brief-dot brief-dot-cyan"></span><span><b>Choose one meaningful outcome</b><small>Add a task below to give today a direction.</small></span></li>');
    }
    if (nextEvents.length) {
      lines.push('<li><span class="brief-dot brief-dot-gold"></span><span><b>Coming up: ' + safe(nextEvents[0].title || 'Upcoming event') + '</b><small>' + dateLabel(nextEvents[0].date) + '</small></span></li>');
    } else {
      lines.push('<li><span class="brief-dot brief-dot-gold"></span><span><b>Your next step is yours to choose</b><small>Protect time for learning, health and rest.</small></span></li>');
    }
    const brief = $('kairos-briefing-list');
    if (brief) brief.innerHTML = lines.join('');
    renderPriorities();
  }
  function renderPriorities() {
    const node = $('kairos-priority-list');
    if (!node) return;
    const open = state.tasks.filter(t => !t.done).slice(0,4);
    if (!open.length) {
      node.innerHTML = '<li class="priority-empty">No personal tasks yet. Capture one small next step above.</li>';
      return;
    }
    node.innerHTML = open.map(t => '<li><label><input type="checkbox" data-kairos-done="' + safe(t.id) + '"><span>' + safe(t.text) + '</span></label><small>' + (t.kind === 'idea' ? 'Idea' : 'Personal task') + '</small></li>').join('');
  }
  function addItem(text, kind) {
    const clean = String(text || '').trim();
    if (!clean) return false;
    const item = { id: makeId(), text: clean.slice(0,240), kind: kind === 'idea' ? 'idea' : 'task', done:false, createdAt:new Date().toISOString() };
    if (item.kind === 'idea') state.memories.unshift(item);
    else state.tasks.unshift(item);
    persist();
    renderHome();
    return true;
  }
  function appendMessage(role, text, speak) {
    const list = $('kairos-messages');
    if (!list) return;
    const item = document.createElement('div');
    item.className = 'kairos-message ' + (role === 'user' ? 'is-user' : 'is-assistant');
    item.textContent = text;
    list.appendChild(item);
    list.scrollTop = list.scrollHeight;
    if (role === 'assistant') {
      lastAssistantReply = text;
      if (speak && voiceReply) speakText(text);
    }
    state.conversations.push({ role, text:String(text).slice(0,1200), at:new Date().toISOString() });
    state.conversations = state.conversations.slice(-24);
    persist();
  }
  function contextSummary() {
    const p = plannerSnapshot(), open = state.tasks.filter(t => !t.done);
    const todayEvents = p.events.filter(e => e && e.date === today());
    const upcoming = p.events.filter(e => e && e.date > today()).sort((a,b)=>String(a.date).localeCompare(String(b.date))).slice(0,3);
    return { open, todayEvents, upcoming, reading:p.books.filter(b=>b && b.status==='reading') };
  }
  function localReply(message) {
    const q = message.toLowerCase();
    const c = contextSummary();
    if (/money|finance|budget|expense|income|salary|bill|saving|investment|portfolio|stock|investiq|bank|balance|cash flow|net worth/.test(q)) {
      const finance = window.KairosFinanceSnapshot;
      if (!finance) return 'Your financial workspace is separate and private. Sign in to InvestIQ in the Finance section first; then I can summarise your recorded cash flow and portfolio totals. I cannot read your phone SMS inbox directly.';
      const inr = value => new Intl.NumberFormat('en-IN',{style:'currency',currency:'INR',maximumFractionDigits:0}).format(value || 0);
      return 'Your recorded financial snapshot: income ' + inr(finance.income) + ', expenses ' + inr(finance.expense) + ', investments detected ' + inr(finance.invested) + '. Your manually tracked equity portfolio cost is ' + inr(finance.cost) + ' and its reference value is ' + inr(finance.value) + '. Your tracked bank balances total ' + inr(finance.bankTotal) + ', with ' + finance.openBills + ' unpaid bill(s), ' + finance.budgetCount + ' budget(s) and ' + finance.goalCount + ' savings goal(s). These are recorded totals, not live valuations or investment recommendations.';
    }
    if (/^(hi|hello|hey|good morning|good afternoon|good evening)\b/.test(q)) {
      return greeting() + '. I’m here. I can help you organise your day, capture tasks and ideas, and review the information already saved in your Kairos planner.';
    }
    if (/today|briefing|my day|plan my day|schedule/.test(q)) {
      const events = c.todayEvents.length ? c.todayEvents.map(e => (e.time ? e.time + ' — ' : '') + e.title).join('; ') : 'no events scheduled';
      const tasks = c.open.length ? c.open.slice(0,3).map(t=>t.text).join('; ') : 'no open personal tasks yet';
      return 'Here is your current picture. Today: ' + events + '. Your open Kairos tasks: ' + tasks + '. I suggest choosing one important outcome, completing it before adding more, and leaving space for rest.';
    }
    if (/what should i do|what next|free time|focus|priorit/.test(q)) {
      if (c.open.length) return 'Your best next step is: ' + c.open[0].text + '. It is already in your personal task list. Give it 25–45 minutes, then review what remains.';
      return 'You have room to choose. My suggestion: spend 45 minutes on one skill or project that compounds over time, capture the outcome as a task, and stop when the session is complete. Would you like to add that as a task?';
    }
    if (/week|progress|completed|targets/.test(q)) {
      const done = state.tasks.filter(t=>t.done).length;
      return 'Your Kairos personal list has ' + c.open.length + ' open task(s) and ' + done + ' completed task(s). Your existing planner has ' + c.todayEvents.length + ' event(s) today and ' + c.reading.length + ' book(s) marked as currently reading. I only read that planner information; I do not change it.';
    }
    if (/remember|save this|keep this in mind/.test(q)) {
      return 'I can save a thought in your private Kairos Ideas list. Use the capture field and choose “Idea”; it will be stored separately from your existing planner and Heaven workspace.';
    }
    if (/heaven|prayer|scripture|rosary|spiritual/.test(q)) {
      return 'Your Heaven workspace remains separate. Open Heaven from the workspace cards for prayer, Scripture and spiritual reflection. Kairos Core does not read or summarise private Heaven journal content.';
    }
    if (/world|work|career|convogenie|webcrs|signaldesk/.test(q)) {
      return 'Your World workspace remains the place for work, projects, learning and planning. I can read the existing planner’s events and reading list for a briefing, while keeping its records unchanged.';
    }
    return 'I understand the request. In this first release I can use your saved Kairos tasks and read your existing planner for a daily overview. The connected language-model service is not configured yet, so I won’t pretend this local assistant has full generative AI. You can still use voice, capture ideas and tasks, and ask about your day.';
  }
  function proposeTask(text) {
    const clean = text.replace(/^(please\s+)?(add|create|remind me to|remember to)\s+/i,'').replace(/[.!?]+$/,'').trim();
    if (!clean) return false;
    const card = document.createElement('div');
    card.className = 'kairos-action-proposal';
    const label = document.createElement('span');
    label.textContent = 'I can add this to your Kairos task list: “' + clean + '”';
    const button = document.createElement('button');
    button.type = 'button'; button.className = 'kairos-confirm-task'; button.textContent = 'Add task';
    button.addEventListener('click', () => {
      addItem(clean, 'task');
      label.textContent = 'Added to your Kairos task list.';
      button.remove();
    });
    card.append(label, button);
    $('kairos-messages').appendChild(card);
    $('kairos-messages').scrollTop = $('kairos-messages').scrollHeight;
    return true;
  }
  function sendMessage(source) {
    const input = $('kairos-chat-input');
    const text = input && input.value.trim();
    if (!text) return;
    input.value = '';
    appendMessage('user', text, false);
    if (/^(please\s+)?(add|create|remind me to|remember to)\s+/i.test(text)) {
      appendMessage('assistant', 'I can prepare that as a task. Please confirm before I save it.', false);
      proposeTask(text);
      return;
    }
    appendMessage('assistant', localReply(text), source === 'voice');
  }
  function speakText(text) {
    if (!('speechSynthesis' in window) || !text) return;
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = 'en-IN';
    utterance.rate = 1;
    window.speechSynthesis.speak(utterance);
  }
  function setupVoice() {
    const mic = $('kairos-mic');
    const status = $('kairos-voice-status');
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!mic) return;
    if (!SpeechRecognition) {
      mic.disabled = true;
      mic.title = 'Speech recognition is not supported in this browser. You can still type.';
      if (status) status.textContent = 'Voice input is not supported here. Try Chrome or Edge.';
      return;
    }
    recognition = new SpeechRecognition();
    recognition.lang = 'en-IN';
    recognition.interimResults = false;
    recognition.continuous = false;
    recognition.onstart = () => {
      listening = true; voiceReply = true;
      mic.classList.add('is-listening');
      mic.setAttribute('aria-pressed','true');
      if (status) status.textContent = 'Listening… speak naturally.';
    };
    recognition.onresult = event => {
      const transcript = Array.from(event.results).map(r=>r[0].transcript).join(' ').trim();
      if ($('kairos-chat-input')) $('kairos-chat-input').value = transcript;
    };
    recognition.onerror = event => {
      if (status) status.textContent = event.error === 'not-allowed' ? 'Microphone permission was blocked. You can type instead.' : 'I didn’t catch that. Tap the microphone to try again.';
    };
    recognition.onend = () => {
      listening = false;
      mic.classList.remove('is-listening');
      mic.setAttribute('aria-pressed','false');
      const input = $('kairos-chat-input');
      if (input && input.value.trim()) sendMessage('voice');
      else if (status) status.textContent = 'Ready when you are.';
    };
    mic.addEventListener('click', () => {
      if (listening) { recognition.stop(); return; }
      try { recognition.start(); }
      catch (_) { if (status) status.textContent = 'Microphone is busy. Please try again.'; }
    });
  }
  function bind() {
    const form = $('kairos-chat-form');
    if (form) form.addEventListener('submit', e => { e.preventDefault(); sendMessage('text'); });
    const capture = $('kairos-capture-form');
    if (capture) capture.addEventListener('submit', e => {
      e.preventDefault();
      const input = $('kairos-capture-input'), kind = $('kairos-capture-type');
      if (!input || !input.value.trim()) return;
      if (addItem(input.value, kind ? kind.value : 'task')) {
        input.value = '';
        setStatus('Saved locally');
      }
    });
    const priorities = $('kairos-priority-list');
    if (priorities) priorities.addEventListener('change', e => {
      const id = e.target && e.target.dataset.kairosDone;
      if (!id) return;
      const task = state.tasks.find(t=>t.id===id);
      if (task) { task.done = !!e.target.checked; task.completedAt = task.done ? new Date().toISOString() : ''; persist(); renderHome(); }
    });
    const messages = $('kairos-messages');
    if (messages && !messages.children.length) {
      const saved = state.conversations.slice(-6);
      saved.forEach(m => {
        const item = document.createElement('div');
        item.className = 'kairos-message ' + (m.role === 'user' ? 'is-user' : 'is-assistant');
        item.textContent = m.text;
        messages.appendChild(item);
      });
    }
    setupVoice();
  }
  function init() {
    if (!$('kairos-command-centre')) return;
    renderHome();
    bind();
    const input = $('kairos-chat-input');
    if (input) input.addEventListener('focus', () => setStatus('Ready'));
    setStatus('LOCAL MODE · YOUR DATA STAYS HERE');
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
  window.KairosCore = {
    refresh: renderHome,
    addTask: text => addItem(text, 'task'),
    addIdea: text => addItem(text, 'idea'),
    getStatus: () => ({ mode:'local', openTasks:state.tasks.filter(t=>!t.done).length, savedIdeas:state.memories.length })
  };
})();