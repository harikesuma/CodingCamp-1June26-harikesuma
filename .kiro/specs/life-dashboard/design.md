# Design Document — Life Dashboard

## Overview

The Life Dashboard is a single-page web application delivered as a standalone `index.html` file. It requires no build toolchain, no server, and no third-party JavaScript frameworks. All persistence is handled through the browser's `localStorage` API.

The application is composed of four functional widgets — Greeting, Focus Timer (Pomodoro), To-Do List, and Quick Links — plus two cross-cutting concerns: a Light/Dark Theme Controller and a Skeuomorphic Design System. All widgets share a single JS module (`js/app.js`) and a single stylesheet (`css/style.css`).

**Selected challenge features (3 of 5):**
- Light / Dark mode
- Custom name in greeting
- Change Pomodoro time

**Design goals:**
- Zero external runtime dependencies (pure HTML + CSS + Vanilla JS).
- Predictable, event-driven state management using a single in-memory state object and a centralized `render()` dispatch.
- Skeuomorphic visual layer applied entirely through CSS (no canvas, no SVG images for chrome/texture).
- Accessible markup (ARIA labels, keyboard navigation) while maintaining the aesthetic.

---

## Architecture

### High-Level Structure

```
index.html
├── <head>  — meta, viewport, link to css/style.css
└── <body>
    ├── #theme-toggle          — Theme Controller control (button)
    ├── #greeting-widget       — Greeting Widget section
    ├── #timer-widget          — Focus Timer Widget section
    ├── #todo-widget           — To-Do List Widget section
    └── #quicklinks-widget     — Quick Links Widget section

css/style.css                  — All styles, CSS custom properties, theme variants
js/app.js                      — All logic: state, persistence, event handling, rendering
```

### Execution Model

The app uses a **centralized state + render** pattern without a virtual DOM:

1. On `DOMContentLoaded`, the app calls `init()`.
2. `init()` loads all state from `localStorage` into a single `state` object.
3. `init()` calls `render()` once to paint the full UI.
4. User events mutate `state`, persist the relevant slice to `localStorage`, then call the targeted render function for that widget.
5. A `setInterval` tick (every 5 seconds) updates the clock and greeting display.

```mermaid
flowchart TD
    A[DOMContentLoaded] --> B[init()]
    B --> C[loadState from localStorage]
    C --> D[render() — full paint]
    D --> E[User Interaction]
    E --> F{mutate state}
    F --> G[persist to localStorage]
    G --> H[renderWidget()]
    H --> E
    B --> I[startClockTick]
    I --> J[renderGreeting every 5s]
```

### Module / Responsibility Breakdown (all inside js/app.js)

| Namespace / Section | Responsibility |
|---|---|
| `state` | Single in-memory object holding all app data |
| `Storage` | `load(key)` / `save(key, value)` wrappers around `localStorage` with try/catch |
| `GreetingWidget` | Clock tick, name editing, greeting computation |
| `TimerWidget` | Countdown logic, custom duration, notifications |
| `TodoWidget` | Task CRUD, filter/sort, duplicate detection |
| `QuickLinksWidget` | Link CRUD, URL validation |
| `ThemeController` | Toggle, persist, apply on load |
| `render` | Top-level dispatcher calling each widget's render function |

---

## Components and Interfaces

### ThemeController

**DOM anchor:** `#theme-toggle` (a `<button>`)

**Behaviour:**
- On click: toggles `state.theme` between `'light'` and `'dark'`, persists, calls `applyTheme()`.
- `applyTheme()` sets `data-theme` attribute on `<html>` element; CSS variables respond via `[data-theme="dark"]` selector.
- On init: reads persisted theme and calls `applyTheme()` before first paint to avoid flash-of-wrong-theme.
- Button inner content updates to ☀️ (sun) when dark mode is active and 🌙 (moon) when light mode is active.

### GreetingWidget

**DOM anchors:** `#greeting-widget`
- `#greeting-time` — clock display
- `#greeting-date` — date display
- `#greeting-text` — greeting phrase + name
- `#name-input` — text input for custom name
- `#name-save` — save button
- `#name-error` — inline validation message (hidden by default, `aria-live="polite"`)

**Behaviour:**
- Clock tick runs every 5 seconds (actual minute change is detected by comparing current HH:MM to last rendered HH:MM).
- Greeting phrase computed from local hour per Requirement 1 criteria (05–11 Morning, 12–17 Afternoon, 18–21 Evening, 22–23/0–4 Night).
- Name validation: 1–50 non-whitespace characters; rejects empty / whitespace-only / >50 char strings.
- On valid save: `state.name` updated, persisted, greeting re-rendered.

### TimerWidget

**DOM anchors:** `#timer-widget`
- `#timer-display` — MM:SS countdown
- `#timer-start`, `#timer-stop`, `#timer-reset` — action buttons
- `#timer-duration-input` — custom duration (minutes)
- `#timer-duration-save` — save duration button
- `#timer-duration-error` — inline validation message (`aria-live="polite"`)
- `#timer-alert` — in-widget alert shown on session completion (hidden by default)

**Behaviour:**
- Countdown uses `setInterval` at 1-second resolution; interval handle stored in `state.timer.intervalId`.
- On Start: if `intervalId` is null, set interval, update button states.
- On Stop: clear interval, set `intervalId` to null.
- On Reset: clear interval, restore `state.timer.remaining` to configured duration, render.
- On completion (remaining === 0): clear interval, show `#timer-alert`, request browser notification if permission granted (`Notification.permission === 'granted'`).
- Duration validation: integer 1–120; rejects otherwise, shows error message, preserves previous value.

### TodoWidget

**DOM anchors:** `#todo-widget`
- `#todo-input` — task text input
- `#todo-add` — add button
- `#todo-input-error` — inline error (`aria-live="polite"`)
- `#todo-list` — `<ul>` of task items
- `#todo-filter` — `<select>` with options All / Active / Completed / A–Z
- `#todo-count` — incomplete task count badge

**Task Item Template (generated per task):**
```html
<li data-id="{id}">
  <button class="todo-check" aria-label="Mark complete">{checkbox icon}</button>
  <span class="todo-text">{text}</span>
  <button class="todo-edit" aria-label="Edit task">✏️</button>
  <button class="todo-delete" aria-label="Delete task">🗑️</button>
  <!-- edit mode injects: -->
  <input class="todo-edit-input" />
  <button class="todo-edit-save">Save</button>
  <button class="todo-edit-cancel">Cancel</button>
  <span class="todo-edit-error" aria-live="polite"></span>
</li>
```

**Behaviour:**
- Add: trim input, reject empty/whitespace-only, reject case-insensitive duplicate, append task object to `state.tasks`, persist, re-render list.
- Toggle complete: flip `task.done`, persist, re-render.
- Edit: enter edit mode in place; validate on confirm (same rules as add + reject if same as a *different* task); Escape cancels without saving.
- Delete: splice from `state.tasks`, persist, re-render.
- Filter/sort: applied at render time to a copy of `state.tasks`; original array order is preserved.
- Count badge: count of tasks where `done === false`, updated on every list mutation.

### QuickLinksWidget

**DOM anchors:** `#quicklinks-widget`
- `#ql-name-input`, `#ql-url-input` — form inputs
- `#ql-add` — add button
- `#ql-error` — inline error (`aria-live="polite"`)
- `#ql-list` — container for link buttons
- `#ql-empty` — placeholder message (shown when list is empty)

**Behaviour:**
- Validation: name must be non-empty; URL must start with `http://` or `https://` (case-insensitive); URL must not already exist (case-insensitive duplicate check).
- Max 20 links enforced before allowing add.
- On add: push to `state.quickLinks`, persist, re-render, clear inputs.
- Link buttons open `target="_blank" rel="noopener noreferrer"`.
- Delete button per link removes from `state.quickLinks`, persists, re-renders.

---

## Data Models

### State Object Shape

```js
const state = {
  theme: 'light',           // 'light' | 'dark'
  name: '',                 // string, 0–50 chars (empty = no custom name)

  timer: {
    duration: 25,           // integer minutes (1–120), the configured value
    remaining: 1500,        // integer seconds, countdown remainder
    running: false,         // boolean
    intervalId: null,       // number | null (setInterval handle)
  },

  tasks: [
    // { id: string, text: string, done: boolean }
  ],

  quickLinks: [
    // { id: string, name: string, url: string }
  ],
};
```

### localStorage Keys

| Key | Value type | Contents |
|---|---|---|
| `ld_theme` | `string` | `'light'` or `'dark'` |
| `ld_name` | `string` | Custom greeting name (may be empty string) |
| `ld_timer_duration` | `number` | Configured Pomodoro duration in minutes |
| `ld_tasks` | `JSON array` | Array of `{ id, text, done }` objects |
| `ld_quick_links` | `JSON array` | Array of `{ id, name, url }` objects |

*Note: `timer.remaining` and `timer.running` are NOT persisted — the timer always resets to `duration` on page load.*

### Task Object

```ts
interface Task {
  id: string;       // crypto.randomUUID() or Date.now().toString()
  text: string;     // 1–100 chars, trimmed
  done: boolean;    // completion state
}
```

### QuickLink Object

```ts
interface QuickLink {
  id: string;       // crypto.randomUUID() or Date.now().toString()
  name: string;     // non-empty display label
  url: string;      // validated http:// or https:// URL
}
```

---

## Correctness Properties

*A property is a characteristic or behavior that should hold true across all valid executions of a system — essentially, a formal statement about what the system should do. Properties serve as the bridge between human-readable specifications and machine-verifiable correctness guarantees.*

This feature is suitable for property-based testing because it contains several pure functions (time formatting, greeting computation, validation, filter/sort logic) and clear round-trip behaviors (persistence load/save, task toggle, theme toggle).

**PBT library:** [fast-check](https://github.com/dubzzz/fast-check) (works in plain JS with no build toolchain; can be loaded via CDN for test runner use).

---

### Property 1: Time format output is always HH:MM

*For any* JavaScript `Date` object, calling `formatTime(date)` shall return a string that is exactly 5 characters long and matches the regular expression `^\d{2}:\d{2}$`.

**Validates: Requirements 1.1**

---

### Property 2: Date format output contains valid weekday and date components

*For any* JavaScript `Date` object, calling `formatDate(date)` shall return a string containing a valid English weekday name (Monday–Sunday) and a numeric day, month name, and 4-digit year.

**Validates: Requirements 1.2**

---

### Property 3: Greeting phrase is correct for any hour of day

*For any* integer hour in [0, 23], calling `getGreeting(hour)` shall return exactly:
- `"Good Morning"` when `hour` ∈ [5, 11]
- `"Good Afternoon"` when `hour` ∈ [12, 17]
- `"Good Evening"` when `hour` ∈ [18, 21]
- `"Good Night"` when `hour` ∈ [22, 23] ∪ [0, 4]

**Validates: Requirements 1.3, 1.4, 1.5, 1.6**

---

### Property 4: Greeting includes name when name is present

*For any* non-empty valid name string (1–50 non-whitespace characters) and any greeting phrase string, calling `formatGreeting(phrase, name)` shall return a string that contains both `phrase` and `name`.

**Validates: Requirements 1.7**

---

### Property 5: Name validation rejects all invalid inputs

*For any* string that is empty, consists entirely of whitespace, or has length > 50, calling `validateName(str)` shall return a falsy/error result.

**Validates: Requirements 1.10**

---

### Property 6: Custom name persistence round-trip

*For any* valid name string (1–50 non-whitespace characters), saving the name via `Storage.save('ld_name', name)` and then loading it via `Storage.load('ld_name')` shall return a value equal to the original `name`.

**Validates: Requirements 1.8**

---

### Property 7: Timer format output is always MM:SS

*For any* integer seconds in [0, 7200] (0–120 minutes), calling `formatTimer(seconds)` shall return a string matching `^\d{2}:\d{2}$`.

**Validates: Requirements 2.1**

---

### Property 8: Timer reset invariant

*For any* configured duration `D` in [1, 120] minutes, calling `resetTimer()` shall set `state.timer.remaining` to exactly `D * 60` seconds and `state.timer.running` to `false`, regardless of whether the timer was running or paused before the call.

**Validates: Requirements 2.4, 2.7**

---

### Property 9: Duration validation rejects out-of-range values

*For any* value that is not a whole-number integer in [1, 120] (including negative numbers, zero, numbers > 120, and non-integer values), calling `validateDuration(value)` shall return a falsy/error result, and the previously saved duration shall remain unchanged.

**Validates: Requirements 2.9**

---

### Property 10: Duration persistence round-trip

*For any* valid duration integer `D` in [1, 120], saving via `Storage.save('ld_timer_duration', D)` and loading via `Storage.load('ld_timer_duration')` shall return a value numerically equal to `D`.

**Validates: Requirements 2.8**

---

### Property 11: Task add and reject — valid inputs are accepted, invalid are rejected

*For any* string that is non-empty after trimming and has 1–100 characters, calling `addTask(text)` shall increase `state.tasks.length` by exactly 1 and the new task's `text` property shall equal the trimmed input. *For any* string that is empty, whitespace-only, or longer than 100 characters, `addTask(text)` shall leave `state.tasks` unchanged.

**Validates: Requirements 3.1, 3.12**

---

### Property 12: Duplicate task detection is case-insensitive

*For any* existing task in `state.tasks` with text `T`, attempting to add any string whose trimmed, lowercased form equals `T.trim().toLowerCase()` shall be rejected, and `state.tasks.length` shall remain unchanged.

**Validates: Requirements 3.2**

---

### Property 13: Task toggle is an involution

*For any* task with any initial `done` state `d`, toggling the task twice shall return `task.done` to the original value `d`.

**Validates: Requirements 3.3**

---

### Property 14: Edit cancel is a no-op

*For any* task with text `T`, entering edit mode, modifying the input to any string, and then cancelling (via Escape or Cancel button) shall leave `task.text` equal to `T` and `state.tasks` unchanged in Storage.

**Validates: Requirements 3.6**

---

### Property 15: Edit validation matches add validation

*For any* confirmed edit text that is empty, whitespace-only, exceeds 100 characters, or (case-insensitively) matches a different existing task's text, the edit shall be rejected, the task's `text` property shall remain unchanged, and no Storage write shall occur.

**Validates: Requirements 3.5b**

---

### Property 16: Task deletion removes exactly that task

*For any* task `T` present in `state.tasks`, calling `deleteTask(T.id)` shall result in `state.tasks` containing no element with `id === T.id`, while all other tasks remain.

**Validates: Requirements 3.7**

---

### Property 17: Task list persistence round-trip

*For any* array of task objects `[{id, text, done}]`, saving to Storage and then calling `loadState()` shall restore `state.tasks` to a value deeply equal to the saved array.

**Validates: Requirements 3.8, 3.9**

---

### Property 18: Filter and sort correctness

*For any* array of tasks:
- `filterAll(tasks)` returns all tasks unchanged.
- `filterActive(tasks)` returns only tasks where `done === false`.
- `filterCompleted(tasks)` returns only tasks where `done === true`.
- `filterAZ(tasks)` returns all tasks sorted by `text.toLowerCase()` in ascending order.

**Validates: Requirements 3.10**

---

### Property 19: Incomplete task count is always accurate

*For any* array of tasks, `getIncompleteCount(tasks)` shall return a value equal to `tasks.filter(t => !t.done).length`.

**Validates: Requirements 3.11**

---

### Property 20: Quick link add is gated at 20 items

*For any* valid name/URL pair, when `state.quickLinks.length < 20`, calling `addQuickLink(name, url)` shall increase `state.quickLinks.length` by 1. When `state.quickLinks.length >= 20`, the call shall leave `state.quickLinks` unchanged.

**Validates: Requirements 4.1**

---

### Property 21: Quick link deletion removes exactly that link

*For any* link `L` present in `state.quickLinks`, calling `deleteQuickLink(L.id)` shall result in `state.quickLinks` containing no element with `id === L.id`, while all other links remain.

**Validates: Requirements 4.3**

---

### Property 22: Quick links persistence round-trip

*For any* array of `{ id, name, url }` objects, saving to Storage and then calling `loadState()` shall restore `state.quickLinks` to a value deeply equal to the saved array.

**Validates: Requirements 4.4**

---

### Property 23: Quick link URL validation rejects non-http(s) and empty name

*For any* string that does not start with `http://` or `https://` (case-insensitive), or *for any* empty name string, calling `validateQuickLink(name, url)` shall return a falsy/error result.

**Validates: Requirements 4.5**

---

### Property 24: Duplicate URL detection is case-insensitive

*For any* URL already present in `state.quickLinks`, attempting to add any string whose lowercased form equals that URL's lowercased form shall be rejected, and `state.quickLinks` shall remain unchanged.

**Validates: Requirements 4.7**

---

### Property 25: Theme toggle is an involution

*For any* initial theme value `t` in `{'light', 'dark'}`, calling `toggleTheme()` twice shall return `state.theme` to `t`.

**Validates: Requirements 5.1**

---

### Property 26: Theme persistence round-trip

*For any* theme value `t` in `{'light', 'dark'}`, saving via `Storage.save('ld_theme', t)` and loading via `Storage.load('ld_theme')` shall return a value equal to `t`.

**Validates: Requirements 5.3**

---

### Property 27: Storage failure does not corrupt in-memory state

*For any* valid in-memory state and any simulated `localStorage` write failure (mocked to throw), calling `Storage.save()` shall leave all `state` properties unchanged and shall set an error flag or return an error signal.

**Validates: Requirements 7.6**

---

## Error Handling

### Storage Errors

All `localStorage` operations are wrapped in a `Storage` module:

```js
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
      showStorageError(key); // displays inline error in affected widget
    }
  }
};
```

- If `load` fails (e.g., JSON parse error), the widget initialises from its default value.
- If `save` fails (e.g., storage quota exceeded), the in-memory `state` is still updated so the current session continues working. An inline error message is shown in the affected widget.
- Each widget has a dedicated `#*-storage-error` element that is shown/hidden as needed.

### Validation Errors

Each widget exposes inline error elements (`aria-live="polite"`) adjacent to the input that triggered the error. Errors are cleared when:
- The user modifies the input field.
- A successful operation completes.

### Timer Edge Cases

- If the browser tab is backgrounded, `setInterval` may fire late. The timer tracks wall-clock drift: on each tick, it compares `Date.now()` against the last tick timestamp and adjusts `remaining` accordingly.
- If `remaining` would go negative due to drift, it is clamped to 0 and the completion handler fires.

### Browser Notification

- Notification permission is requested only on the first time the timer completes (not on page load).
- If `Notification.permission === 'denied'` or the API is unavailable, the timer falls back gracefully to the in-widget alert only — no error is thrown.

---

## Testing Strategy

### Overview

This project uses two complementary testing approaches:

1. **Property-based tests** — verify universal properties hold across many generated inputs.
2. **Unit/example tests** — verify specific scenarios, edge cases, and integration points.

Because the project has no build toolchain, tests are implemented as a separate `tests/` directory with a minimal HTML test harness (or run via Node.js with `require` shims for `localStorage`).

**PBT library:** [fast-check](https://fast-check.dev/) — pure JS, no transpilation required. Load via CDN for browser-based test runner.

### Property-Based Tests

Each property from the Correctness Properties section is implemented as a single `fc.assert(fc.property(...))` test block configured with `{ numRuns: 100 }` (minimum).

Each test is tagged with a comment:
```js
// Feature: life-dashboard, Property 3: Greeting phrase is correct for any hour of day
```

**Properties covered by PBT tests:**
- Properties 1–27 (all 27 properties above)

**Input generators needed:**
- `fc.integer({ min: 0, max: 23 })` — for hour-based tests
- `fc.integer({ min: 0, max: 7200 })` — for timer seconds
- `fc.integer({ min: 1, max: 120 })` — for valid durations
- `fc.string({ minLength: 1, maxLength: 50 }).filter(s => s.trim().length > 0)` — for valid names
- `fc.string()` — for invalid name testing (filtered)
- `fc.array(taskArbitrary)` — for task list tests
- `fc.oneof(fc.constant('light'), fc.constant('dark'))` — for theme tests
- Custom `taskArbitrary` and `quickLinkArbitrary` composed from `fc.record`

### Unit / Example Tests

Unit tests cover:
- Specific UI state transitions (entering edit mode pre-fills input).
- Browser Notification integration (mocked `Notification` object).
- `window.open` called with correct args when Quick Link is clicked.
- Storage error path: `showStorageError()` is called when `localStorage.setItem` throws.
- Timer drift compensation: verify clamping to 0 on negative remaining.
- Empty quick links list shows placeholder element.
- `data-theme` attribute set correctly on `<html>` when theme toggles.

### Balance

- Property tests handle broad input coverage — no need to enumerate edge-case inputs manually.
- Unit tests focus on integration points and specific behaviors that properties don't cover (UI attribute changes, API mocking, browser environment interactions).
- Target: fewer than 30 unit test cases total; the property tests provide the heavy lifting.

### Test File Structure

```
tests/
├── test-runner.html       — browser-based test runner (loads fast-check via CDN)
├── properties.test.js     — all 27 property-based tests
└── examples.test.js       — unit / example tests
```
