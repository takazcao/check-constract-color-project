# Color Contrast Checker - Detailed Project Tasks

## Setup & Security

- [x] Initial React/Vite setup with TailwindCSS.
- [x] Apply `.antigravityrules` execution policy.
- [x] Security review of application code and dependencies.
- [x] Create `.gitignore` file.

## Planning & Approval

- [x] Generate implementation plan and task list.
- [x] Generate `GEMINI.md` core rules and `.agent/skills` maintenance workflow.
- [x] Expand feature plans and checklists with detailed granularity.
- [ ] **Wait for user approval before proceeding to the code execution phases.**

---

## Feature 1 Execution: Auto-Suggest Nearest Accessible Color

- [x] Write `suggestAccessibleColor(bg, fg, ratio)` utility function.
  - [x] Implement blending algorithm towards black/white based on luminance limits.
- [x] Add `SparklesIcon` SVG component for UI flair.
- [x] Inject conditional rendering in the Results block:
  - [x] Display only when `mode === "tool"` AND current contrast is below 4.5.
- [x] Wire the "Auto-Fix Text Color" button to the `setFgColor` state.
- [x] Wire the "Auto-Fix Background" button to the `setBgColor` state.

## Feature 2 Execution: APCA Evaluation Toggle

- [x] Define the `calculateAPCA` utility function using SA98G constants.
- [x] Add the `[algorithm, setAlgorithm]` state to the main React component.
- [x] Build a stylized Toggle Component in the Header (WCAG vs APCA).
- [x] Refactor the large ratio display:
  - [x] Show `ratio:1` for WCAG.
  - [x] Show `Lc {score}` for APCA.
- [x] Refactor Badge validation logic:
  - [x] WCAG rules (4.5 and 7.0 thresholds).
  - [x] APCA rules (Lc 60, 75, and 90 thresholds).
- [x] Update Badge text labels based on the selected algorithm.

## Feature 3 Execution: Share/Export Feature

- [x] Add `useEffect` to parse `window.location.search` on mount and populate initial colors.
- [x] Add `useEffect` to update `window.history.replaceState` when colors change.
- [x] Build UI snippet for Action Buttons (Copy Link, Copy CSS).
- [x] Write `handleCopyLink` using `navigator.clipboard`.
- [x] Write `handleCopyCSS` generating a formatted string of CSS variables.
- [x] Implement temporary "Copied!" feedback state for the buttons (requires `setTimeout`).

---

## Final Verification (Safe Commands Only)

- [x] Run `npm run lint` or `npm run typecheck` to ensure code quality.
- [x] Run `npm run build` to verify standard Vite production build.
- [x] Yield to User for manual browser navigation and visual inspection.
