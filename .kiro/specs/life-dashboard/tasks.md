# Implementation Plan: Life Dashboard

## Overview

Core implementation is complete. `index.html`, `css/style.css`, and `js/app.js` are fully written with all widgets, skeuomorphic styles, state management, localStorage persistence, and error handling in place. The remaining work is exclusively the test suite — the `tests/` directory does not yet exist and all 27 property-based tests plus the unit/example tests still need to be written.

Tasks are ordered to build infrastructure first, then each widget in isolation, then wire everything together.

---

## Tasks

- [x] 1. Bootstrap project skeleton and core infrastructure
  - Create `index.html` with semantic sectioned layout: `#theme-toggle`, `#greeting-widget`, `#timer-widget`, `#todo-widget`, `#quicklinks-widget`; link `css/style.css` and `js/app.js`
  - Create `css/style.css` with CSS custom property tokens for light theme (colors, shadows, fonts, transitions); add `[data-theme="dark"]` block with dark palette overrides; add base reset and layout rules
  - Create `js/app.js` with the `state` object shape, `Storage.load` / `Storage.save` wrappers (try/catch), `init()` stub, and `render()` stub
  - Create `tests/` directory with `test-runner.html` (loads fast-check via CDN and both test files) and empty `properties.test.js` and `examples.test.js`
  - _Requirements: 7.1, 7.2, 7.3_

- [x] 2. Implement ThemeController
  - [x] 2.1 Implement `ThemeController` module
    - Write `toggleTheme()`, `applyTheme(theme)`, and `renderThemeToggle()` in `js/app.js`
    - `applyTheme` sets `data-theme` attribute on `<html>`; `renderThemeToggle` swaps ☀️ / 🌙 icon text on `#theme-toggle`
    - Wire into `init()`: load `ld_theme`, call `applyTheme` before first paint; wire click handler to `#theme-toggle`
    - _Requirements: 5.1, 5.3, 5.4_

  - [ ]* 2.2 Write property tests for ThemeController (Properties 25, 26)
    - **Property 25: Theme toggle is an involution** — `fc.oneof(fc.constant('light'), fc.constant('dark'))` — toggle twice → original value
    - **Property 26: Theme persistence round-trip** — save then load `ld_theme` → equals original
    - **Validates: Requirements 5.1, 5.3**

  - [ ]* 2.3 Write unit tests for ThemeController
    - Verify `data-theme` attribute is set to `'dark'` after toggle from light
    - Verify `data-theme` attribute reverts to `'light'` after second toggle
    - Verify icon text updates correctly in both directions
    - _Requirements: 5.1, 5.4_

- [x] 3. Implement Storage module and cross-cutting error handling
  - [x] 3.1 Harden `Storage` module and per-widget error elements
    - Ensure `Storage.save` catches quota errors and calls `showStorageError(key)`
    - Add `#greeting-storage-error`, `#timer-storage-error`, `#todo-storage-error`, `#ql-storage-error` elements in `index.html` (hidden by default)
    - Implement `showStorageError(key)` to reveal the correct element; implement `hideStorageError(key)` to hide it
    - _Requirements: 7.6_

  - [ ]* 3.2 Write property test for Storage failure isolation (Property 27)
    - **Property 27: Storage failure does not corrupt in-memory state** — mock `localStorage.setItem` to throw; call `Storage.save`; assert all `state` properties unchanged and error signal returned
    - **Validates: Requirements 7.6**

  - [ ]* 3.3 Write unit tests for Storage error path
    - Verify `showStorageError` is called when `localStorage.setItem` throws
    - Verify in-memory state is unmodified after a save failure
    - _Requirements: 7.6_

- [x] 4. Implement GreetingWidget
  - [x] 4.1 Implement pure helper functions: `formatTime`, `formatDate`, `getGreeting`, `formatGreeting`, `validateName`
    - `formatTime(date)` → `HH:MM` (zero-padded)
    - `formatDate(date)` → e.g., `"Monday, 2 June 2025"`
    - `getGreeting(hour)` → one of four phrases based on hour ranges in Requirements 1.3–1.6
    - `formatGreeting(phrase, name)` → `"${phrase}, ${name}"` when name present, else phrase alone
    - `validateName(str)` → truthy when 1–50 non-whitespace chars, falsy otherwise
    - _Requirements: 1.1, 1.2, 1.3, 1.4, 1.5, 1.6, 1.7, 1.10_

  - [ ]* 4.2 Write property tests for GreetingWidget helpers (Properties 1–6)
    - **Property 1: Time format always HH:MM** — `fc.date()` → `formatTime` matches `^\d{2}:\d{2}$`
    - **Property 2: Date format contains valid components** — `fc.date()` → `formatDate` contains weekday + numeric day + month + 4-digit year
    - **Property 3: Greeting phrase correct for any hour** — `fc.integer({min:0,max:23})` → `getGreeting` returns exact expected phrase for each range
    - **Property 4: Greeting includes name when present** — valid name + phrase → `formatGreeting` contains both
    - **Property 5: Name validation rejects invalid inputs** — empty / whitespace-only / >50 chars → `validateName` returns falsy
    - **Property 6: Custom name persistence round-trip** — valid name → save `ld_name` → load → equals original
    - **Validates: Requirements 1.1, 1.2, 1.3, 1.4, 1.5, 1.6, 1.7, 1.8, 1.10**

  - [x] 4.3 Implement `GreetingWidget` render and event handlers
    - Implement `renderGreeting()`: update `#greeting-time`, `#greeting-date`, `#greeting-text`
    - Wire Save button (`#name-save`) and Enter keydown on `#name-input`: run `validateName`, show/hide `#name-error`, persist `ld_name`, call `renderGreeting()`
    - Start clock tick (`setInterval` every 5 s): compare current HH:MM to last rendered value and call `renderGreeting()` only when changed
    - _Requirements: 1.1, 1.2, 1.3, 1.4, 1.5, 1.6, 1.7, 1.8, 1.9, 1.10_

  - [ ]* 4.4 Write unit tests for GreetingWidget integration
    - Verify clock tick only calls `renderGreeting` on minute boundary
    - Verify inline error shown/hidden correctly on invalid/valid name input
    - _Requirements: 1.1, 1.10_

- [x] 5. Implement TimerWidget
  - [x] 5.1 Implement pure helper functions: `formatTimer`, `validateDuration`
    - `formatTimer(seconds)` → `MM:SS` (zero-padded), input range [0, 7200]
    - `validateDuration(value)` → truthy only when whole-number integer in [1, 120]
    - _Requirements: 2.1, 2.9_

  - [ ]* 5.2 Write property tests for TimerWidget helpers (Properties 7, 9, 10)
    - **Property 7: Timer format always MM:SS** — `fc.integer({min:0,max:7200})` → `formatTimer` matches `^\d{2}:\d{2}$`
    - **Property 9: Duration validation rejects out-of-range** — values outside [1,120] or non-integers → `validateDuration` falsy, previous duration unchanged
    - **Property 10: Duration persistence round-trip** — valid duration D → save `ld_timer_duration` → load → numerically equals D
    - **Validates: Requirements 2.1, 2.8, 2.9**

  - [x] 5.3 Implement `TimerWidget` countdown logic and event handlers
    - Implement `startTimer()`, `stopTimer()`, `resetTimer()` mutating `state.timer`; use wall-clock drift compensation (compare `Date.now()` to last tick timestamp; clamp `remaining` to 0)
    - Wire `#timer-start`, `#timer-stop`, `#timer-reset` click handlers
    - On completion: clear interval, show `#timer-alert`; request `Notification` permission on first completion; send notification if `permission === 'granted'`; fall back gracefully if API unavailable
    - Wire duration save: validate with `validateDuration`, show/hide `#timer-duration-error`, persist `ld_timer_duration`, update `state.timer.duration` and `state.timer.remaining`
    - Implement `renderTimer()`: update `#timer-display`, toggle button disabled states
    - _Requirements: 2.1, 2.2, 2.3, 2.4, 2.5, 2.6, 2.7, 2.8, 2.9_

  - [ ]* 5.4 Write property test for timer reset invariant (Property 8)
    - **Property 8: Timer reset invariant** — `fc.integer({min:1,max:120})` for duration; call `resetTimer()`; assert `state.timer.remaining === duration * 60` and `state.timer.running === false`
    - **Validates: Requirements 2.4, 2.7**

  - [ ]* 5.5 Write unit tests for TimerWidget
    - Verify drift clamping: if computed remaining goes negative, it is set to 0 and completion fires
    - Verify `Notification` mock: notification sent when `Notification.permission === 'granted'`, not sent when `'denied'`
    - Verify `#timer-alert` visibility on completion
    - _Requirements: 2.5, 2.6_

- [ ] 6. Checkpoint — Ensure all tests pass for ThemeController, Storage, Greeting, and Timer
  - Ensure all tests pass, ask the user if questions arise.

- [x] 7. Implement TodoWidget
  - [x] 7.1 Implement pure helper functions: `validateTaskText`, `isDuplicateTask`, `filterTasks`, `getIncompleteCount`
    - `validateTaskText(text)` → truthy when non-empty after trim and ≤ 100 chars
    - `isDuplicateTask(tasks, text, excludeId?)` → truthy when trimmed-lowercased match found (excluding `excludeId` for edit case)
    - `filterTasks(tasks, filter)` → applies All / Active / Completed / A–Z logic; returns copy, does not mutate original array
    - `getIncompleteCount(tasks)` → `tasks.filter(t => !t.done).length`
    - _Requirements: 3.1, 3.2, 3.5b, 3.10, 3.11, 3.12_

  - [ ]* 7.2 Write property tests for TodoWidget helpers (Properties 11–15, 18, 19)
    - **Property 11: Task add/reject based on validity** — valid text → `addTask` increases length by 1; invalid → unchanged
    - **Property 12: Duplicate detection is case-insensitive** — existing task text T → adding case-variant rejected, length unchanged
    - **Property 13: Task toggle is an involution** — toggle twice → `task.done` returns to original value
    - **Property 14: Edit cancel is a no-op** — cancel edit → `task.text` unchanged, no Storage write
    - **Property 15: Edit validation matches add validation** — invalid edit text → rejected, `task.text` unchanged, no Storage write
    - **Property 18: Filter and sort correctness** — `fc.array(taskArbitrary)` → each filter/sort returns correct subset/ordering
    - **Property 19: Incomplete count is always accurate** — `fc.array(taskArbitrary)` → `getIncompleteCount` equals `tasks.filter(t => !t.done).length`
    - **Validates: Requirements 3.1, 3.2, 3.3, 3.5b, 3.6, 3.10, 3.11, 3.12**

  - [x] 7.3 Implement `addTask`, `toggleTask`, `deleteTask` and `renderTodoList`
    - `addTask(text)`: trim, validate, duplicate-check, push `{id: crypto.randomUUID(), text, done:false}`, persist `ld_tasks`, call `renderTodoList()`
    - `toggleTask(id)`: flip `task.done`, persist, re-render
    - `deleteTask(id)`: splice from `state.tasks`, persist, re-render
    - `renderTodoList()`: apply current filter to a copy of `state.tasks`, generate `<li>` items per task template in design, update `#todo-count`
    - Wire `#todo-add` click and Enter keydown on `#todo-input`; show/hide `#todo-input-error`; wire `#todo-filter` change
    - _Requirements: 3.1, 3.2, 3.3, 3.7, 3.8, 3.10, 3.11, 3.12_

  - [x] 7.4 Implement inline edit mode for tasks
    - On edit button click: inject edit input pre-filled with current text, show Save/Cancel, hide text/edit/delete controls
    - On Save (Enter or button): run `validateTaskText` + `isDuplicateTask(excludeId=task.id)`, show/hide `#todo-edit-error`; on valid → update `task.text`, persist, exit edit mode, re-render
    - On Cancel (Escape or button): discard changes, restore original DOM without touching Storage
    - _Requirements: 3.4, 3.5a, 3.5b, 3.6, 3.8_

  - [ ]* 7.5 Write property test for task persistence round-trip (Property 17)
    - **Property 17: Task list persistence round-trip** — `fc.array(taskArbitrary)` → save to Storage → `loadState()` → `state.tasks` deeply equals saved array
    - **Validates: Requirements 3.8, 3.9**

  - [ ]* 7.6 Write unit tests for TodoWidget
    - Verify edit mode pre-fills input with current task text
    - Verify Escape cancels without Storage write
    - Verify `#todo-count` updates immediately after add, toggle, and delete
    - _Requirements: 3.4, 3.6, 3.11_

- [x] 8. Implement QuickLinksWidget
  - [x] 8.1 Implement pure helper functions: `validateQuickLink`, `isDuplicateUrl`
    - `validateQuickLink(name, url)` → truthy when name non-empty and url starts with `http://` or `https://` (case-insensitive)
    - `isDuplicateUrl(links, url)` → truthy when lowercased url matches any existing link's lowercased url
    - _Requirements: 4.5, 4.7_

  - [ ]* 8.2 Write property tests for QuickLinksWidget helpers (Properties 20–24)
    - **Property 20: Quick link add gated at 20 items** — valid link + `length < 20` → add increases length; `length >= 20` → unchanged
    - **Property 21: Quick link deletion removes exactly that link** — `deleteQuickLink(id)` → no element with that id remains, others intact
    - **Property 22: Quick links persistence round-trip** — `fc.array(quickLinkArbitrary)` → save → load → deeply equal
    - **Property 23: URL validation rejects non-http(s) and empty name** — non-http/s url or empty name → `validateQuickLink` falsy
    - **Property 24: Duplicate URL detection is case-insensitive** — existing url → adding case-variant rejected, list unchanged
    - **Validates: Requirements 4.1, 4.3, 4.4, 4.5, 4.7**

  - [x] 8.3 Implement `addQuickLink`, `deleteQuickLink`, and `renderQuickLinks`
    - `addQuickLink(name, url)`: validate, duplicate-check, enforce 20-item limit, push `{id, name, url}`, persist `ld_quick_links`, call `renderQuickLinks()`, clear inputs
    - `deleteQuickLink(id)`: splice from `state.quickLinks`, persist, re-render
    - `renderQuickLinks()`: generate link buttons (`target="_blank" rel="noopener noreferrer"`), show/hide `#ql-empty` placeholder, wire per-button delete handler
    - Wire `#ql-add` click; show/hide `#ql-error`
    - _Requirements: 4.1, 4.2, 4.3, 4.4, 4.5, 4.6, 4.7_

  - [ ]* 8.4 Write unit tests for QuickLinksWidget
    - Verify `#ql-empty` is shown when list is empty and hidden when at least one link exists
    - Verify link button opens with `target="_blank"` and `rel="noopener noreferrer"`
    - Verify add button is blocked (list unchanged) when count is already 20
    - _Requirements: 4.1, 4.2, 4.6_

- [ ] 9. Checkpoint — Ensure all tests pass for TodoWidget and QuickLinksWidget
  - Ensure all tests pass, ask the user if questions arise.

- [x] 10. Apply skeuomorphic design system in CSS
  - [x] 10.1 Implement base skeuomorphic layer and widget surfaces
    - Add leather/wood/fabric background texture to `body` using CSS `repeating-linear-gradient` or layered radial gradients; define solid fallback color in CSS variable
    - Style `#timer-widget` with raised outer `box-shadow` (outset) and inset display area (`inset box-shadow`)
    - Style `#todo-widget` with ruled-line background (repeating-linear-gradient) simulating notebook paper
    - _Requirements: 6.1, 6.2, 6.3_

  - [x] 10.2 Implement interactive press states and transitions
    - Add `.active` / `:active` rules for all interactive elements: `transform: scale(0.95–0.98)` + reduced `box-shadow` depth (≥ 40% reduction)
    - For Quick Link buttons specifically: `translateY(1–2px)` + ≥ 50% box-shadow depth reduction on `:active`
    - Add CSS `transition` of 80–150ms on `transform`, `box-shadow`, and `background` properties for all interactive elements
    - Set heading font to `cursive` or `monospace` generic family; body text to `sans-serif`
    - _Requirements: 6.4, 6.5, 6.6_

  - [x] 10.3 Apply dark mode theme overlay to skeuomorphic styles
    - In `[data-theme="dark"]` selector block: override CSS custom properties to use dark background palette, adjusted widget surface colors, and preserved depth/bevel effects (ensure `box-shadow` values remain readable on dark backgrounds)
    - _Requirements: 5.2_

- [x] 11. Wire `init()`, `render()`, and integrate all widgets end-to-end
  - [x] 11.1 Implement `loadState()` and complete `init()`
    - `loadState()`: load all five `ld_*` keys from Storage; initialise `state.timer.remaining` from loaded duration (never from Storage directly); set defaults for missing keys
    - `init()`: call `applyTheme` first (before paint), call `loadState()`, then call `render()`; start clock tick; wire all event handlers not already wired in widget modules
    - _Requirements: 1.8, 2.8, 3.9, 4.4, 5.3, 7.4, 7.5_

  - [x] 11.2 Implement top-level `render()` dispatcher
    - `render()` calls `renderGreeting()`, `renderTimer()`, `renderTodoList()`, `renderQuickLinks()`, `renderThemeToggle()` in sequence
    - Ensure `render()` is safe to call multiple times (idempotent initial paint)
    - _Requirements: 7.4_

  - [ ]* 11.3 Write integration / wiring unit tests
    - Verify `init()` calls `applyTheme` before first render (no flash-of-wrong-theme)
    - Verify `loadState()` restores all five data slices from mocked `localStorage`
    - Verify `state.timer.remaining` is set to `duration * 60` on load, not a raw persisted value
    - _Requirements: 2.2, 5.3, 7.4_

- [ ] 12. Final checkpoint — Full test suite and cross-browser validation
  - Ensure all 27 property tests and all unit tests pass in `test-runner.html`
  - Verify no uncaught JavaScript errors in Chrome, Firefox, Edge, and Safari DevTools consoles
  - Verify the page reaches fully interactive state in under 3 seconds on a 25 Mbps connection (check Network waterfall in DevTools)
  - Ensure all `aria-live` regions, `aria-label` attributes on icon buttons, and keyboard navigation paths are in place
  - Ask the user if any questions arise before closing out.

---

## Notes

- Tasks marked with `*` are optional and can be skipped for a faster MVP delivery
- Each task references specific requirements for full traceability back to `requirements.md`
- Checkpoints at tasks 6 and 9 provide incremental validation gates
- Property tests use [fast-check](https://fast-check.dev/) loaded via CDN — no build toolchain required
- `state.timer.intervalId` is never persisted; timer always resets to `duration * 60` on page load
- All DOM IDs in tasks match the design specification exactly — do not rename them
- `crypto.randomUUID()` is available in all modern browsers; fall back to `Date.now().toString()` if needed

---

## Task Dependency Graph

```json
{
  "waves": [
    { "id": 0, "tasks": ["2.1", "3.1", "4.1", "5.1", "7.1", "8.1", "10.1"] },
    { "id": 1, "tasks": ["2.2", "2.3", "3.2", "3.3", "4.2", "5.2", "7.2", "8.2", "10.2"] },
    { "id": 2, "tasks": ["4.3", "5.3", "7.3", "8.3", "10.3"] },
    { "id": 3, "tasks": ["4.4", "5.4", "5.5", "7.4", "8.4"] },
    { "id": 4, "tasks": ["7.5", "7.6", "11.1"] },
    { "id": 5, "tasks": ["11.2"] },
    { "id": 6, "tasks": ["11.3"] }
  ]
}
```
