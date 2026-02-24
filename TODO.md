# Color Contrast Checker - TODO List

## 1.## Feature## 1. Feature: Auto-Suggest Nearest Accessible Color

- [x] Receive explicit user approval to begin coding.
- [x] Create `suggestAccessibleColor` math utility function.
- [x] Create `SparklesIcon` SVG component.
- [x] Add "Auto-Fix Text" & "Auto-Fix Background" buttons to the UI.
- [x] Connect buttons to update the `fgColor` and `bgColor` react state.
- [ ] Inject conditional rendering in the Results block:
  - [ ] Display only when `mode === "tool"` AND current contrast is below 4.5.
- [ ] Wire the "Auto-Fix Text Color" button to the `setFgColor` state.
- [ ] Wire the "Auto-Fix Background" button to the `setBgColor` state.nd `bgColor` react state.

## 2. Feature: APCA Integration (Advanced Mode)

- [ ] Create `calculateAPCA` math utility function using standard SA98G constants.
- [ ] Introduce a new React state variable: `[algorithm, setAlgorithm] = useState("WCAG")`.
- [ ] Add a toggle button group to the UI Header for switching between "WCAG" and "APCA".
- [ ] Refactor the large ratio display to show either the `ratio` or the `Lc score`.
- [ ] Refactor the Pass/Fail badges (e.g. AA Normal) to evaluate correctly based on the selected algorithm.

## 3. Feature: Share & Export Palette

- [ ] Update `useEffect` to parse `window.location.search` on load and set initial front/back colors.
- [ ] Update `useEffect` to push new URL parameters (e.g. `?fg=000&bg=fff`) when colors change.
- [ ] Add "Copy Link" and "Copy CSS" action buttons to the UI.
- [ ] Implement `navigator.clipboard.writeText()` logic for both buttons, and build a temporary "Copied!" feedback state.

## 4. Verification

- [ ] Run `npm run lint` or `npm run typecheck` to ensure there are no React/TypeScript errors.
- [ ] Run `npm run build` to verify standard Vite production build.
- [ ] Do not execute unprompted runtime tests. Yield to the user for manual browser validation.
