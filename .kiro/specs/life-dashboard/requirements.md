# Requirements Document

## Introduction

The Life Dashboard is a single-page web application built with HTML, CSS, and Vanilla JavaScript. It provides users with a personal productivity hub featuring a time-aware greeting, a Pomodoro focus timer, a persistent to-do list, and a customizable quick links panel. The visual theme is Skeuomorphism — all UI elements mimic real-world physical objects using textures, depth shadows, embossed/debossed effects, and material-like surfaces (leather, wood, metal, paper). All user data is persisted in LocalStorage with no backend required.

## Glossary

- **Dashboard**: The single HTML page that hosts all widgets.
- **Greeting_Widget**: The UI component displaying the current time, date, and a personalized greeting.
- **Timer_Widget**: The Pomodoro focus timer component with configurable duration.
- **TodoList_Widget**: The task management component for adding, editing, completing, and deleting tasks.
- **QuickLinks_Widget**: The configurable panel of shortcut buttons that open external URLs.
- **Storage**: The browser's `localStorage` API used for all data persistence.
- **Theme_Controller**: The component responsible for toggling between light and dark mode.
- **Task**: A single to-do item with a text label and a completion state.
- **Quick_Link**: A user-defined name/URL pair rendered as a button.
- **Pomodoro_Session**: A single countdown interval from a configured duration to zero.
- **Skeuomorphism**: A design style that mimics the appearance of real-world physical objects through textures, shadows, bevels, and material surfaces.

---

## Requirements

### Requirement 1: Greeting Widget

**User Story:** As a user, I want to see the current time, date, and a personalized greeting so that I feel welcomed and oriented when I open my dashboard.

#### Acceptance Criteria

1. THE Greeting_Widget SHALL display the current time in HH:MM format, updating on each minute boundary (when the HH:MM value changes).
2. THE Greeting_Widget SHALL display the current day of the week and full date (e.g., "Monday, 2 June 2025").
3. IF the local hour is between 05 and 11 inclusive, THEN THE Greeting_Widget SHALL display "Good Morning".
4. IF the local hour is between 12 and 17 inclusive, THEN THE Greeting_Widget SHALL display "Good Afternoon".
5. IF the local hour is between 18 and 21 inclusive, THEN THE Greeting_Widget SHALL display "Good Evening".
6. IF the local hour is between 22 and 23 or between 0 and 4 inclusive, THEN THE Greeting_Widget SHALL display "Good Night".
7. WHERE a custom name has been saved, THE Greeting_Widget SHALL append the saved name to the greeting (e.g., "Good Morning, Hari").
8. WHEN the user enters a custom name (1–50 non-whitespace characters) and confirms by pressing Enter or activating the Save button, THE Storage SHALL persist the name so that it is restored on the next page load.
9. WHEN no custom name is saved, THE Greeting_Widget SHALL display the greeting without a name suffix.
10. IF the user enters a name that is empty or exceeds 50 characters or consists entirely of whitespace, THEN THE Greeting_Widget SHALL reject the input and display an inline validation message adjacent to the name input field.

---

### Requirement 2: Focus Timer (Pomodoro)

**User Story:** As a user, I want a configurable countdown timer so that I can manage focused work sessions using the Pomodoro technique.

#### Acceptance Criteria

1. THE Timer_Widget SHALL display a countdown in MM:SS format.
2. WHEN the user clicks the Start button, THE Timer_Widget SHALL begin counting down from the configured duration, defaulting to 25 minutes if no custom duration has been saved.
3. WHILE the timer is running, WHEN the user clicks the Stop button, THE Timer_Widget SHALL pause the countdown at the current remaining time.
4. WHEN the user clicks the Reset button, THE Timer_Widget SHALL stop the countdown (regardless of running or paused state) and restore the display to the configured duration.
5. WHEN the countdown reaches 00:00, THE Timer_Widget SHALL stop automatically and display a visible alert message within the Timer_Widget area.
6. IF the user has previously granted browser notification permission, THEN WHEN the countdown reaches 00:00, THE Timer_Widget SHALL also send a browser notification.
7. WHERE the user has set a custom Pomodoro duration, WHEN the user clicks Reset, THE Timer_Widget SHALL restore the display to that custom duration.
8. WHEN the user enters a custom duration (in whole minutes) and saves it, THE Storage SHALL persist the value so that it is restored on the next page load.
9. IF the user enters a duration less than 1 or greater than 120, THEN THE Timer_Widget SHALL reject the input, display an inline validation message adjacent to the duration input field specifying the valid range (1–120 minutes), and preserve the previously saved duration value.

---

### Requirement 3: To-Do List

**User Story:** As a user, I want to manage a list of tasks so that I can track what I need to do during my day.

#### Acceptance Criteria

1. WHEN the user submits a task name between 1 and 100 characters (non-empty after trimming), THE TodoList_Widget SHALL add the task to the list.
2. IF the user attempts to add a task whose trimmed text (case-insensitive) already exists in the list, THEN THE TodoList_Widget SHALL reject the input and display a duplicate warning message adjacent to the task input field.
3. WHEN the user clicks the complete toggle on an incomplete task, THE TodoList_Widget SHALL mark the task as done and apply a visual strikethrough style. WHEN the user clicks the complete toggle on a completed task, THE TodoList_Widget SHALL mark the task as incomplete and remove the strikethrough style.
4. WHEN the user clicks the edit button on a task, THE TodoList_Widget SHALL display an inline editable field pre-filled with the current task text.
5a. WHEN the user confirms an edit by pressing Enter or activating the Save button, THE TodoList_Widget SHALL update the task text (if valid and not a duplicate) and persist the change to Storage.
5b. IF the confirmed edit text is empty, exceeds 100 characters, or (case-insensitive) matches an existing different task, THEN THE TodoList_Widget SHALL reject the change and display an inline validation message without closing the edit field.
6. WHEN the user cancels an edit by pressing Escape or activating the Cancel button, THE TodoList_Widget SHALL discard the edit and restore the original task text without modifying Storage.
7. WHEN the user clicks the delete button on a task, THE TodoList_Widget SHALL remove the task from the list.
8. WHEN the task list is modified (add, edit, complete-toggle, delete), THE Storage SHALL persist the updated full task list (text and completion state).
9. WHEN the Dashboard loads, THE TodoList_Widget SHALL restore all tasks from Storage; if no tasks are stored, the list SHALL render empty without error.
10. WHEN the user selects a filter/sort option, THE TodoList_Widget SHALL update the displayed list: "All" (show all tasks), "Active" (show only incomplete tasks), "Completed" (show only completed tasks), or "A–Z" (show all tasks sorted alphabetically by task text, case-insensitive).
11. THE TodoList_Widget SHALL display the current count of incomplete tasks, updating immediately on any list change.
12. IF the task input field is empty or contains only whitespace, THEN THE TodoList_Widget SHALL prevent submission and display an inline validation message adjacent to the task input field.

---

### Requirement 4: Quick Links

**User Story:** As a user, I want a panel of shortcut buttons to my favorite websites so that I can navigate quickly without searching.

#### Acceptance Criteria

1. WHEN the user adds a new Quick_Link (name and URL) and the total count of saved Quick_Links is fewer than 20, THE QuickLinks_Widget SHALL display it as a clickable button and clear the input form fields.
2. WHEN the user clicks a Quick_Link button, THE Dashboard SHALL open the associated URL in a new browser tab.
3. WHEN the user deletes a Quick_Link, THE QuickLinks_Widget SHALL remove the button from the panel.
4. THE Storage SHALL persist all Quick_Links (name and URL pairs) so that they are restored on the next page load.
5. IF the user submits a Quick_Link with an empty name or an invalid URL (not starting with http:// or https://), THEN THE QuickLinks_Widget SHALL reject the input, display an inline validation message adjacent to the form, and preserve the invalid input values for correction.
6. THE QuickLinks_Widget SHALL display a placeholder message when no Quick_Links have been saved.
7. IF the user submits a Quick_Link whose URL (case-insensitive) already exists in the saved list, THEN THE QuickLinks_Widget SHALL reject the input and display a duplicate URL warning message adjacent to the form.

---

### Requirement 5: Light / Dark Mode

**User Story:** As a user, I want to toggle between light and dark visual themes so that I can reduce eye strain in low-light environments.

#### Acceptance Criteria

1. WHEN the user clicks the theme toggle control, THE Theme_Controller SHALL switch the Dashboard between light mode and dark mode.
2. WHEN dark mode is active, THE Dashboard SHALL apply a dark background palette and adjust all widget surface colors accordingly while preserving Skeuomorphism depth effects (box-shadow, bevel, texture contrast).
3. THE Storage SHALL persist the user's theme preference (light or dark) so that it is restored on the next page load.
4. THE Theme_Controller SHALL display a visual indicator (icon or label) that reflects the currently active mode (e.g., sun icon for light, moon icon for dark).

---

### Requirement 6: Skeuomorphic Visual Design

**User Story:** As a user, I want the dashboard to look like real physical objects so that the interface feels tactile and visually engaging.

#### Acceptance Criteria

1. THE Dashboard SHALL apply a background texture simulating leather, wood, or fabric using CSS gradients or SVG patterns; if the pattern fails to load, a solid fallback color defined in the CSS variables SHALL be applied.
2. THE Timer_Widget SHALL be styled to resemble a physical clock or timer face with raised outer edges (outset box-shadow) and an inset display area (inset box-shadow).
3. THE TodoList_Widget SHALL be styled to resemble a physical notepad or paper surface with ruled lines or a paper-texture background.
4. WHEN the user clicks a Quick_Link button, THE QuickLinks_Widget SHALL simulate a physical press by applying a translateY(1–2px) transform and reducing box-shadow depth by at least 50% for the duration of the active state.
5. ALL interactive elements SHALL use CSS transitions of 80–150ms to simulate physical press/release behavior: scale SHALL reduce to 0.95–0.98 on active state and box-shadow depth SHALL reduce by at least 40%.
6. THE Dashboard SHALL use a cursive or monospace CSS generic font family for headings and a sans-serif CSS generic font family for body text.

---

### Requirement 7: Technical and Structural Constraints

**User Story:** As a developer, I want the codebase to follow strict structural rules so that the project is maintainable and meets assignment criteria.

#### Acceptance Criteria

1. THE Dashboard SHALL be implemented as a single HTML file (`index.html`) at the project root.
2. THE Dashboard SHALL reference exactly one CSS file located at `css/style.css`.
3. THE Dashboard SHALL reference exactly one JavaScript file located at `js/app.js`.
4. THE Dashboard SHALL function correctly in the latest stable release of Chrome, Firefox, Edge, and Safari — meaning all MVP features are operable, no uncaught JavaScript errors appear in the console, and no broken layout occurs.
5. THE Dashboard SHALL reach a fully interactive state in under 3 seconds when loaded over a connection of at least 25 Mbps download speed, measured from navigation start to the point where all widgets are rendered and responsive to user input.
6. WHEN any Storage read or write operation fails, THE Dashboard SHALL retain any previously saved data in memory for the current session, display an inline error message within the affected widget, and keep all other widgets fully operable.
