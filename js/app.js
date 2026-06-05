/* =============================================================
   Life Dashboard — js/app.js
   Single-file Vanilla JS application.
   Architecture: centralized state + render pattern.
   ============================================================= */

'use strict';

/* -------------------------------------------------------------
   STATE
   ------------------------------------------------------------- */
const state = {
  theme: 'light',
  name: '',
  timer: {
    duration: 25,       // configured minutes (1–120)
    remaining: 1500,    // countdown seconds (never persisted)
    running: false,
    intervalId: null,
  },
  tasks: [],            // [{ id, text, done }]
  quickLinks: [],       // [{ id, name, url }]
};

/* -------------------------------------------------------------
   STORAGE MODULE
   Thin wrapper around localStorage with try/catch.
   Task 1 + 3.1: save() catches quota errors and calls showStorageError.
   ------------------------------------------------------------- */
const Storage = {
  load(key, fallback = null) {
    try {
      const raw = localStorage.getItem(key);
      return raw !== null ? JSON.parse(raw) : fallback;
    } catch (e) {
      console.warn(`Storage.load failed for key "${key}":`, e);
      return fallback;
    }
  },

  save(key, value) {
    try {
      localStorage.setItem(key, JSON.stringify(value));
    } catch (e) {
      console.warn(`Storage.save failed for key "${key}":`, e);
      showStorageError(key);
    }
  },
};

/* -------------------------------------------------------------
   STORAGE ERROR HELPERS  (Task 3.1)
   Maps storage key → the relevant #*-storage-error element ID.
   ------------------------------------------------------------- */

/** @type {Record<string, string>} */
const STORAGE_ERROR_MAP = {
  ld_theme:          'greeting-storage-error',
  ld_name:           'greeting-storage-error',
  ld_timer_duration: 'timer-storage-error',
  ld_tasks:          'todo-storage-error',
  ld_quick_links:    'ql-storage-error',
};

/**
 * Reveal the inline storage-error element for the given localStorage key.
 * @param {string} key  — e.g. 'ld_tasks'
 */
function showStorageError(key) {
  const elementId = STORAGE_ERROR_MAP[key];
  if (!elementId) return;
  const el = document.getElementById(elementId);
  if (el) el.classList.remove('hidden');
}

/**
 * Hide the inline storage-error element for the given localStorage key.
 * @param {string} key  — e.g. 'ld_tasks'
 */
function hideStorageError(key) {
  const elementId = STORAGE_ERROR_MAP[key];
  if (!elementId) return;
  const el = document.getElementById(elementId);
  if (el) el.classList.add('hidden');
}

/* -------------------------------------------------------------
   THEME CONTROLLER
   ------------------------------------------------------------- */

/** Toggle between light and dark theme. */
function toggleTheme() {
  state.theme = state.theme === 'light' ? 'dark' : 'light';
  applyTheme(state.theme);
  Storage.save('ld_theme', state.theme);
}

/**
 * Apply a theme by setting data-theme on <html>.
 * @param {'light'|'dark'} theme
 */
function applyTheme(theme) {
  document.documentElement.setAttribute('data-theme', theme);
  renderThemeToggle();
}

/** Update the theme-toggle button icon. */
function renderThemeToggle() {
  const btn = document.getElementById('theme-toggle');
  if (!btn) return;
  // Show sun (☀️) when dark is active (click → go light); moon (🌙) when light is active
  btn.textContent = state.theme === 'dark' ? '☀️' : '🌙';
  btn.setAttribute(
    'aria-label',
    state.theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode',
  );
}

/* -------------------------------------------------------------
   GREETING WIDGET — Pure helpers
   ------------------------------------------------------------- */

/**
 * Format a Date to HH:MM (zero-padded).
 * @param {Date} date
 * @returns {string}
 */
function formatTime(date) {
  const h = String(date.getHours()).padStart(2, '0');
  const m = String(date.getMinutes()).padStart(2, '0');
  return `${h}:${m}`;
}

/**
 * Format a Date to e.g. "Monday, 2 June 2025".
 * @param {Date} date
 * @returns {string}
 */
function formatDate(date) {
  return date.toLocaleDateString('en-GB', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });
}

/**
 * Return greeting phrase for a given hour (0–23).
 * @param {number} hour
 * @returns {string}
 */
function getGreeting(hour) {
  if (hour >= 5 && hour <= 11) return 'Good Morning';
  if (hour >= 12 && hour <= 17) return 'Good Afternoon';
  if (hour >= 18 && hour <= 21) return 'Good Evening';
  return 'Good Night'; // 22–23, 0–4
}

/**
 * Build full greeting string, appending name when present.
 * @param {string} phrase
 * @param {string} name
 * @returns {string}
 */
function formatGreeting(phrase, name) {
  return name && name.trim() ? `${phrase}, ${name.trim()}` : phrase;
}

/**
 * Validate a name: 1–50 non-whitespace characters.
 * @param {string} str
 * @returns {boolean}
 */
function validateName(str) {
  if (typeof str !== 'string') return false;
  const trimmed = str.trim();
  return trimmed.length >= 1 && trimmed.length <= 50;
}

/** Render the greeting widget DOM. */
function renderGreeting() {
  const now = new Date();
  const timeEl = document.getElementById('greeting-time');
  const dateEl = document.getElementById('greeting-date');
  const textEl = document.getElementById('greeting-text');
  if (timeEl) timeEl.textContent = formatTime(now);
  if (dateEl) dateEl.textContent = formatDate(now);
  if (textEl) {
    const phrase = getGreeting(now.getHours());
    textEl.textContent = formatGreeting(phrase, state.name);
  }
}

/* Clock tick — runs every 5 s; only triggers renderGreeting on minute change. */
let _lastRenderedHHMM = '';

function startClockTick() {
  _lastRenderedHHMM = formatTime(new Date());
  renderGreeting();

  setInterval(() => {
    const current = formatTime(new Date());
    if (current !== _lastRenderedHHMM) {
      _lastRenderedHHMM = current;
      renderGreeting();
    }
  }, 5000);
}

/** Wire greeting widget event handlers. */
function wireGreetingHandlers() {
  const input = document.getElementById('name-input');
  const btn   = document.getElementById('name-save');
  const err   = document.getElementById('name-error');

  function saveName() {
    const val = input ? input.value : '';
    if (validateName(val)) {
      state.name = val.trim();
      Storage.save('ld_name', state.name);
      if (err) err.textContent = '';
      renderGreeting();
    } else {
      if (err) {
        err.textContent =
          val.trim().length === 0
            ? 'Name cannot be empty.'
            : 'Name must be 1–50 characters.';
      }
    }
  }

  if (btn) btn.addEventListener('click', saveName);

  if (input) {
    input.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') saveName();
    });
    input.addEventListener('input', () => {
      if (err) err.textContent = '';
    });
  }
}

/* -------------------------------------------------------------
   TIMER WIDGET — Pure helpers
   ------------------------------------------------------------- */

/**
 * Format seconds as MM:SS (zero-padded). Input clamped to [0, 7200].
 * @param {number} seconds
 * @returns {string}
 */
function formatTimer(seconds) {
  const s = Math.max(0, Math.min(7200, Math.floor(seconds)));
  const m = Math.floor(s / 60);
  const sec = s % 60;
  return `${String(m).padStart(2, '0')}:${String(sec).padStart(2, '0')}`;
}

/**
 * Validate Pomodoro duration: whole integer in [1, 120].
 * @param {*} value
 * @returns {boolean}
 */
function validateDuration(value) {
  const n = Number(value);
  return Number.isInteger(n) && n >= 1 && n <= 120;
}

/** Render timer display and button states. */
function renderTimer() {
  const display   = document.getElementById('timer-display');
  const btnStart  = document.getElementById('timer-start');
  const btnStop   = document.getElementById('timer-stop');
  const btnReset  = document.getElementById('timer-reset');
  const alertEl   = document.getElementById('timer-alert');

  if (display) display.textContent = formatTimer(state.timer.remaining);
  if (btnStart) btnStart.disabled = state.timer.running;
  if (btnStop)  btnStop.disabled  = !state.timer.running;
  if (alertEl) {
    if (state.timer.remaining === 0 && !state.timer.running) {
      alertEl.classList.remove('hidden');
    } else {
      alertEl.classList.add('hidden');
    }
  }
}

/* Wall-clock drift compensation */
let _lastTickTime = null;

function startTimer() {
  if (state.timer.running) return;
  state.timer.running = true;
  _lastTickTime = Date.now();

  state.timer.intervalId = setInterval(() => {
    const now = Date.now();
    const elapsed = Math.round((now - _lastTickTime) / 1000);
    _lastTickTime = now;

    state.timer.remaining = Math.max(0, state.timer.remaining - elapsed);
    renderTimer();

    if (state.timer.remaining === 0) {
      stopTimer();
      onTimerComplete();
    }
  }, 1000);

  renderTimer();
}

function stopTimer() {
  if (state.timer.intervalId !== null) {
    clearInterval(state.timer.intervalId);
    state.timer.intervalId = null;
  }
  state.timer.running = false;
  renderTimer();
}

function resetTimer() {
  stopTimer();
  state.timer.remaining = state.timer.duration * 60;
  const alertEl = document.getElementById('timer-alert');
  if (alertEl) alertEl.classList.add('hidden');
  renderTimer();
}

let _notificationRequested = false;

function onTimerComplete() {
  const alertEl = document.getElementById('timer-alert');
  if (alertEl) alertEl.classList.remove('hidden');

  // Request notification permission on first completion, then fire if granted
  if (!_notificationRequested && typeof Notification !== 'undefined') {
    _notificationRequested = true;
    if (Notification.permission === 'granted') {
      sendNotification();
    } else if (Notification.permission !== 'denied') {
      Notification.requestPermission().then((perm) => {
        if (perm === 'granted') sendNotification();
      }).catch(() => {});
    }
  } else if (typeof Notification !== 'undefined' && Notification.permission === 'granted') {
    sendNotification();
  }
}

function sendNotification() {
  try {
    new Notification('Life Dashboard', {
      body: '⏰ Pomodoro session complete! Time for a break.',
      icon: '',
    });
  } catch (e) {
    console.warn('Notification failed:', e);
  }
}

/** Wire timer widget event handlers. */
function wireTimerHandlers() {
  document.getElementById('timer-start')?.addEventListener('click', startTimer);
  document.getElementById('timer-stop')?.addEventListener('click', stopTimer);
  document.getElementById('timer-reset')?.addEventListener('click', resetTimer);

  const durationInput = document.getElementById('timer-duration-input');
  const durationSave  = document.getElementById('timer-duration-save');
  const durationErr   = document.getElementById('timer-duration-error');

  function saveDuration() {
    const val = durationInput ? durationInput.value : '';
    if (validateDuration(val)) {
      state.timer.duration = Number(val);
      Storage.save('ld_timer_duration', state.timer.duration);
      if (durationErr) durationErr.textContent = '';
      resetTimer();
    } else {
      if (durationErr) {
        durationErr.textContent = 'Duration must be a whole number between 1 and 120.';
      }
    }
  }

  durationSave?.addEventListener('click', saveDuration);
  durationInput?.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') saveDuration();
  });
  durationInput?.addEventListener('input', () => {
    if (durationErr) durationErr.textContent = '';
  });
}

/* -------------------------------------------------------------
   TO-DO WIDGET — Pure helpers
   ------------------------------------------------------------- */

/**
 * Validate task text: non-empty after trim, ≤ 100 chars.
 * @param {string} text
 * @returns {boolean}
 */
function validateTaskText(text) {
  if (typeof text !== 'string') return false;
  const t = text.trim();
  return t.length >= 1 && t.length <= 100;
}

/**
 * Check if a task with the same trimmed/lowercased text already exists.
 * @param {Array<{id:string,text:string,done:boolean}>} tasks
 * @param {string} text
 * @param {string|undefined} excludeId — skip this id (for edit case)
 * @returns {boolean}
 */
function isDuplicateTask(tasks, text, excludeId) {
  const norm = text.trim().toLowerCase();
  return tasks.some(
    (t) => t.text.trim().toLowerCase() === norm && t.id !== excludeId,
  );
}

/**
 * Filter / sort tasks without mutating the original array.
 * @param {Array} tasks
 * @param {'all'|'active'|'completed'|'az'} filter
 * @returns {Array}
 */
function filterTasks(tasks, filter) {
  let result = [...tasks];
  if (filter === 'active')    return result.filter((t) => !t.done);
  if (filter === 'completed') return result.filter((t) => t.done);
  if (filter === 'az')        return result.sort((a, b) =>
    a.text.trim().toLowerCase().localeCompare(b.text.trim().toLowerCase()),
  );
  return result; // 'all'
}

/**
 * Count incomplete tasks.
 * @param {Array} tasks
 * @returns {number}
 */
function getIncompleteCount(tasks) {
  return tasks.filter((t) => !t.done).length;
}

/** Generate a unique id. */
function generateId() {
  return typeof crypto !== 'undefined' && crypto.randomUUID
    ? crypto.randomUUID()
    : Date.now().toString(36) + Math.random().toString(36).slice(2);
}

let _currentFilter = 'all';

function addTask(text) {
  if (!validateTaskText(text)) {
    const err = document.getElementById('todo-input-error');
    if (err) {
      err.textContent =
        text.trim().length === 0
          ? 'Task cannot be empty.'
          : 'Task must be 100 characters or fewer.';
    }
    return;
  }
  if (isDuplicateTask(state.tasks, text)) {
    const err = document.getElementById('todo-input-error');
    if (err) err.textContent = 'This task already exists.';
    return;
  }

  state.tasks.push({ id: generateId(), text: text.trim(), done: false });
  Storage.save('ld_tasks', state.tasks);
  const err = document.getElementById('todo-input-error');
  if (err) err.textContent = '';
  const input = document.getElementById('todo-input');
  if (input) input.value = '';
  renderTodoList();
}

function toggleTask(id) {
  const task = state.tasks.find((t) => t.id === id);
  if (!task) return;
  task.done = !task.done;
  Storage.save('ld_tasks', state.tasks);
  renderTodoList();
}

function deleteTask(id) {
  state.tasks = state.tasks.filter((t) => t.id !== id);
  Storage.save('ld_tasks', state.tasks);
  renderTodoList();
}

function editTask(id, newText) {
  if (!validateTaskText(newText)) return false;
  if (isDuplicateTask(state.tasks, newText, id)) return false;
  const task = state.tasks.find((t) => t.id === id);
  if (!task) return false;
  task.text = newText.trim();
  Storage.save('ld_tasks', state.tasks);
  renderTodoList();
  return true;
}

/** Render the to-do list. */
function renderTodoList() {
  const list    = document.getElementById('todo-list');
  const countEl = document.getElementById('todo-count');

  if (!list) return;

  const displayed = filterTasks(state.tasks, _currentFilter);
  list.innerHTML = '';

  displayed.forEach((task) => {
    const li = document.createElement('li');
    li.dataset.id = task.id;

    // Complete toggle
    const checkBtn = document.createElement('button');
    checkBtn.className = 'todo-check';
    checkBtn.setAttribute('aria-label', task.done ? 'Mark incomplete' : 'Mark complete');
    checkBtn.textContent = task.done ? '✅' : '⬜';
    checkBtn.addEventListener('click', () => toggleTask(task.id));

    // Task text
    const textSpan = document.createElement('span');
    textSpan.className = task.done ? 'todo-text done' : 'todo-text';
    textSpan.textContent = task.text;

    // Edit button
    const editBtn = document.createElement('button');
    editBtn.className = 'todo-edit';
    editBtn.setAttribute('aria-label', 'Edit task');
    editBtn.textContent = '✏️';
    editBtn.addEventListener('click', () => enterEditMode(li, task));

    // Delete button
    const delBtn = document.createElement('button');
    delBtn.className = 'todo-delete';
    delBtn.setAttribute('aria-label', 'Delete task');
    delBtn.textContent = '🗑️';
    delBtn.addEventListener('click', () => deleteTask(task.id));

    li.append(checkBtn, textSpan, editBtn, delBtn);
    list.appendChild(li);
  });

  if (countEl) {
    const n = getIncompleteCount(state.tasks);
    countEl.textContent = `${n} task${n !== 1 ? 's' : ''} left`;
  }
}

function enterEditMode(li, task) {
  // Clear existing children, inject edit UI
  li.innerHTML = '';

  const editInput = document.createElement('input');
  editInput.type = 'text';
  editInput.className = 'todo-edit-input';
  editInput.value = task.text;
  editInput.maxLength = 100;
  editInput.setAttribute('aria-label', 'Edit task text');

  const saveBtn = document.createElement('button');
  saveBtn.className = 'todo-edit-save';
  saveBtn.textContent = 'Save';
  saveBtn.setAttribute('aria-label', 'Save task edit');

  const cancelBtn = document.createElement('button');
  cancelBtn.className = 'todo-edit-cancel';
  cancelBtn.textContent = 'Cancel';
  cancelBtn.setAttribute('aria-label', 'Cancel task edit');

  const editErr = document.createElement('span');
  editErr.className = 'todo-edit-error inline-error';
  editErr.setAttribute('aria-live', 'polite');

  function attemptSave() {
    const newText = editInput.value;
    if (!validateTaskText(newText)) {
      editErr.textContent = newText.trim().length === 0
        ? 'Task cannot be empty.'
        : 'Task must be 100 characters or fewer.';
      return;
    }
    if (isDuplicateTask(state.tasks, newText, task.id)) {
      editErr.textContent = 'This task already exists.';
      return;
    }
    editTask(task.id, newText);
  }

  saveBtn.addEventListener('click', attemptSave);
  editInput.addEventListener('keydown', (e) => {
    if (e.key === 'Enter')  attemptSave();
    if (e.key === 'Escape') renderTodoList(); // cancel — re-render without saving
  });
  cancelBtn.addEventListener('click', () => renderTodoList());
  editInput.addEventListener('input', () => { editErr.textContent = ''; });

  li.append(editInput, saveBtn, cancelBtn, editErr);
  editInput.focus();
}

/** Wire to-do widget event handlers. */
function wireTodoHandlers() {
  const input  = document.getElementById('todo-input');
  const addBtn = document.getElementById('todo-add');
  const err    = document.getElementById('todo-input-error');
  const filter = document.getElementById('todo-filter');

  addBtn?.addEventListener('click', () => {
    addTask(input ? input.value : '');
  });

  input?.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') addTask(input.value);
  });

  input?.addEventListener('input', () => {
    if (err) err.textContent = '';
  });

  filter?.addEventListener('change', () => {
    _currentFilter = filter.value;
    renderTodoList();
  });
}

/* -------------------------------------------------------------
   QUICK LINKS WIDGET — Pure helpers
   ------------------------------------------------------------- */

/**
 * Validate a quick link: name non-empty, url starts with http(s)://.
 * @param {string} name
 * @param {string} url
 * @returns {boolean}
 */
function validateQuickLink(name, url) {
  if (typeof name !== 'string' || name.trim().length === 0) return false;
  if (typeof url !== 'string') return false;
  return /^https?:\/\//i.test(url.trim());
}

/**
 * Check if a URL already exists in the list (case-insensitive).
 * @param {Array<{id:string,name:string,url:string}>} links
 * @param {string} url
 * @returns {boolean}
 */
function isDuplicateUrl(links, url) {
  const norm = url.trim().toLowerCase();
  return links.some((l) => l.url.trim().toLowerCase() === norm);
}

function addQuickLink(name, url) {
  if (!validateQuickLink(name, url)) {
    const err = document.getElementById('ql-error');
    if (err) {
      err.textContent =
        !name.trim()
          ? 'Name cannot be empty.'
          : 'URL must start with http:// or https://.';
    }
    return;
  }
  if (isDuplicateUrl(state.quickLinks, url)) {
    const err = document.getElementById('ql-error');
    if (err) err.textContent = 'This URL already exists in your quick links.';
    return;
  }
  if (state.quickLinks.length >= 20) {
    const err = document.getElementById('ql-error');
    if (err) err.textContent = 'Maximum of 20 quick links reached.';
    return;
  }

  state.quickLinks.push({ id: generateId(), name: name.trim(), url: url.trim() });
  Storage.save('ld_quick_links', state.quickLinks);

  const err = document.getElementById('ql-error');
  if (err) err.textContent = '';
  const nameInput = document.getElementById('ql-name-input');
  const urlInput  = document.getElementById('ql-url-input');
  if (nameInput) nameInput.value = '';
  if (urlInput)  urlInput.value  = '';

  renderQuickLinks();
}

function deleteQuickLink(id) {
  state.quickLinks = state.quickLinks.filter((l) => l.id !== id);
  Storage.save('ld_quick_links', state.quickLinks);
  renderQuickLinks();
}

function renderQuickLinks() {
  const listEl  = document.getElementById('ql-list');
  const emptyEl = document.getElementById('ql-empty');

  if (!listEl) return;
  listEl.innerHTML = '';

  if (state.quickLinks.length === 0) {
    if (emptyEl) emptyEl.classList.remove('hidden');
    return;
  }

  if (emptyEl) emptyEl.classList.add('hidden');

  state.quickLinks.forEach((link) => {
    const wrapper = document.createElement('div');
    wrapper.style.display = 'inline-flex';
    wrapper.style.alignItems = 'center';
    wrapper.style.gap = '.25rem';

    const a = document.createElement('a');
    a.className = 'ql-link-btn';
    a.href = link.url;
    a.target = '_blank';
    a.rel = 'noopener noreferrer';
    a.textContent = link.name;
    a.setAttribute('aria-label', `Open ${link.name}`);

    const delBtn = document.createElement('button');
    delBtn.className = 'ql-delete-btn';
    delBtn.setAttribute('aria-label', `Delete ${link.name}`);
    delBtn.textContent = '✕';
    delBtn.addEventListener('click', () => deleteQuickLink(link.id));

    wrapper.append(a, delBtn);
    listEl.appendChild(wrapper);
  });
}

function wireQuickLinksHandlers() {
  const nameInput = document.getElementById('ql-name-input');
  const urlInput  = document.getElementById('ql-url-input');
  const addBtn    = document.getElementById('ql-add');
  const err       = document.getElementById('ql-error');

  addBtn?.addEventListener('click', () => {
    addQuickLink(
      nameInput ? nameInput.value : '',
      urlInput  ? urlInput.value  : '',
    );
  });

  [nameInput, urlInput].forEach((el) => {
    el?.addEventListener('input', () => {
      if (err) err.textContent = '';
    });
  });
}

/* -------------------------------------------------------------
   LOAD STATE
   Restores all persistent slices from localStorage.
   ------------------------------------------------------------- */
function loadState() {
  state.theme = Storage.load('ld_theme', 'light');
  state.name  = Storage.load('ld_name', '');

  const savedDuration = Storage.load('ld_timer_duration', 25);
  state.timer.duration  = validateDuration(savedDuration) ? savedDuration : 25;
  state.timer.remaining = state.timer.duration * 60; // always reset on load
  state.timer.running   = false;
  state.timer.intervalId = null;

  state.tasks      = Storage.load('ld_tasks', []);
  state.quickLinks = Storage.load('ld_quick_links', []);
}

/* -------------------------------------------------------------
   RENDER — Top-level dispatcher
   Safe to call multiple times (idempotent).
   ------------------------------------------------------------- */
function render() {
  renderThemeToggle();
  renderGreeting();
  renderTimer();
  renderTodoList();
  renderQuickLinks();
}

/* -------------------------------------------------------------
   INIT — Entry point
   Called on DOMContentLoaded.
   ------------------------------------------------------------- */
function init() {
  // 1. Apply theme before first paint to avoid flash-of-wrong-theme
  const savedTheme = Storage.load('ld_theme', 'light');
  state.theme = savedTheme === 'dark' ? 'dark' : 'light';
  applyTheme(state.theme);

  // 2. Load full state from localStorage
  loadState();

  // 3. Wire all event handlers
  document.getElementById('theme-toggle')?.addEventListener('click', toggleTheme);
  wireGreetingHandlers();
  wireTimerHandlers();
  wireTodoHandlers();
  wireQuickLinksHandlers();

  // 4. Full initial render
  render();

  // 5. Start clock tick for greeting widget
  startClockTick();
}

/* Boot */
document.addEventListener('DOMContentLoaded', init);
