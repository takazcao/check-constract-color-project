# Detailed Feature Implementation Plan

## User Review Required

Please review this detailed `implementation_plan.md`.

- **I will wait for your explicit approval before executing any code.**

---

## 1. Feature: Auto-Suggest Nearest Accessible Color

### Objective

Provide a one-click solution for users when their selected colors fail WCAG AA contrast standards. The system should automatically find the nearest color (lighter or darker) that passes the 4.5:1 ratio.

### Technical Implementation

- **Utility Function (`suggestAccessibleColor`)**:
  - **Input**: `lockedHex` (e.g., Background), `mutableHex` (e.g., Text).
  - **Logic**: Calculate the required luminance for the `mutableHex` to achieve a > 4.5 ratio against `lockedHex`.
  - **Algorithm**: Loop through color blending steps (`i` from `0` to `1` in `0.01` increments), mixing the `mutableHex` towards pure black (if the background is light) or pure white (if the background is dark).
  - **Output**: Return the first valid HEX string that passes the ratio calculation.
- **UI Components (`ColorContrastChecker.tsx`)**:
  - **Buttons**: Add two buttons below the Pass/Fail badges (only visible in "Tool" mode when the current contrast is < 4.5).
    - Button 1: "Auto-Fix Text Color" (locks Background, mutates Foreground).
    - Button 2: "Auto-Fix Background" (locks Foreground, mutates Background).
  - **State Updates**: Implement `onClick` handlers that call `suggestAccessibleColor`, then update the respective React state (`setFgColor`, `setBgColor`) and input state (`setFgInput`, `setBgInput`).
  - **Styling**: Use distinct, noticeable Tailwind classes (`bg-gray-900 text-white` vs `bg-gray-200 text-gray-900`) and include an SVG "Sparkles" icon for flair.

---

## 2. Feature: APCA Integration (Advanced Mode)

### Objective

Modernize the tool by allowing users to test color pairs against the Accessible Perceptual Contrast Algorithm (APCA), which is the draft standard for WCAG 3.0.

### Technical Implementation

- **Utility Function (`calculateAPCA`)**:
  - **Constants**: Define the standard `SA98G` mathematical constants (e.g., `mainTRC=2.4`, `normBG=0.56`).
  - **Logic**: Convert sRGB values to 'Y' luminance metrics using the APCA specific formula (not standard WCAG relative luminance).
  - **Algorithm**: Calculate the Lightness Contrast (Lc) value. Apply proper rounding and return the absolute value.
- **State Management**:
  - Add a new state variable: `const [algorithm, setAlgorithm] = useState<"WCAG" | "APCA">("WCAG");`.
  - Compute properties on the fly: `const apcaScore = calculateAPCA(fgColor, bgColor);`
- **UI Components**:
  - **Toggle Switch**: Add a highly visible toggle (using styled buttons or a custom radio group) in the header to switch between "WCAG 2.1" and "APCA" modes.
  - **Dynamic Badges**:
    - If `algorithm === "WCAG"`: Badges evaluate against ratios `4.5` and `7.0`.
    - If `algorithm === "APCA"`: Badges evaluate against Lc scores `60` (Large), `75` (Normal), and `90` (Strict). Text labels change from "AA Normal" to "Lc 75".
  - **Main Display**: Change the large number display from `ratio:1` to `Lc Score` when APCA is active.

---

## 3. Feature: Share & Export Palette

### Objective

Enable users to bookmark their accessible color pairs or share them with others, and provide a quick way to extract CSS variables for development.

### Technical Implementation

- **URL Parameter Syncing (State to URL)**:
  - Use the `useEffect` hook to listen for changes to `fgColor` and `bgColor`.
  - Update the browser window URL using `window.history.replaceState` to append query parameters (e.g., `?fg=000000&bg=FFFFFF`) without triggering a page reload.
- **URL Parameter Initialization (URL to State)**:
  - On component mount (e.g., `useEffect` with empty dependency array `[]`), parse `window.location.search` using `URLSearchParams`.
  - If valid hex codes exist in the URL, initialize the React `useState` hooks (`fgColor`, `bgColor`) with those values instead of defaults.
- **UI Components**:
  - **Action Bar**: Add a new row of utility buttons at the bottom of the "Color Settings" section.
  - "Copy Link" Button: Uses the `navigator.clipboard` API to copy the full current `window.location.href`. Show a temporary "Copied!" toast/tooltip state.
  - "Copy CSS" Button: Uses `navigator.clipboard` to copy a code snippet block:
    ```css
    :root {
      --color-foreground: {fgColor};
      --color-background: {bgColor};
    }
    ```
