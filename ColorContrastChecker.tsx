import { useState, useEffect } from "react";

// --- Utility Functions ---

const parseColor = (
  colorStr: string
): { r: number; g: number; b: number } | null => {
  if (!colorStr) return null;
  const str = colorStr.trim().toLowerCase();

  // Hex format
  const hexMatch = str.match(/^#?([0-9a-f]{3}|[0-9a-f]{6})$/i);
  if (hexMatch) {
    let hex = hexMatch[1];
    if (hex.length === 3) {
      hex = hex
        .split("")
        .map((c) => c + c)
        .join("");
    }
    return {
      r: parseInt(hex.substring(0, 2), 16),
      g: parseInt(hex.substring(2, 4), 16),
      b: parseInt(hex.substring(4, 6), 16),
    };
  }

  // RGB format
  const rgbMatch = str.match(/^rgba?\((\d+),\s*(\d+),\s*(\d+)/i);
  if (rgbMatch) {
    return {
      r: parseInt(rgbMatch[1], 10),
      g: parseInt(rgbMatch[2], 10),
      b: parseInt(rgbMatch[3], 10),
    };
  }

  return null;
};

const calculateLuminance = ({
  r,
  g,
  b,
}: {
  r: number;
  g: number;
  b: number;
}) => {
  const [rs, gs, bs] = [r, g, b].map((v) => {
    v /= 255;
    return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4);
  });
  return rs * 0.2126 + gs * 0.7152 + bs * 0.0722;
};

const calculateRatio = (c1: string, c2: string): number => {
  const parsed1 = parseColor(c1);
  const parsed2 = parseColor(c2);
  if (!parsed1 || !parsed2) return 1;

  const l1 = calculateLuminance(parsed1);
  const l2 = calculateLuminance(parsed2);

  const lighter = Math.max(l1, l2);
  const darker = Math.min(l1, l2);

  return (lighter + 0.05) / (darker + 0.05);
};

// Formats a ratio strictly to e.g., "4.50" or "4.5" for clean display
const formatRatio = (ratio: number): string => ratio.toFixed(2);

// Suggests the nearest accessible color by blending towards black or white
const suggestAccessibleColor = (
  lockedHex: string,
  mutableHex: string,
  targetRatio = 4.5
): string => {
  const lockedBg = parseColor(lockedHex);
  const mutable = parseColor(mutableHex) || { r: 0, g: 0, b: 0 };
  if (!lockedBg) return mutableHex;

  const lockedLum = calculateLuminance(lockedBg);
  // 0.179 is the approximate luminance of a mid-gray that contrasts at exactly 4.5:1 with both black and white.
  // If the locked background is lighter than this, we must darken the mutable color towards black.
  // If it's darker, we must lighten it towards white.
  const targetToMix =
    lockedLum > 0.179 ? { r: 0, g: 0, b: 0 } : { r: 255, g: 255, b: 255 };

  for (let i = 0; i <= 1; i += 0.01) {
    const r = Math.round(mutable.r + (targetToMix.r - mutable.r) * i);
    const g = Math.round(mutable.g + (targetToMix.g - mutable.g) * i);
    const b = Math.round(mutable.b + (targetToMix.b - mutable.b) * i);
    const testHex =
      "#" +
      [r, g, b]
        .map((x) => x.toString(16).padStart(2, "0"))
        .join("")
        .toUpperCase();

    if (calculateRatio(lockedHex, testHex) >= targetRatio) {
      return testHex;
    }
  }

  // Fallback to pure black/white
  return (
    "#" +
    [targetToMix.r, targetToMix.g, targetToMix.b]
      .map((x) => x.toString(16).padStart(2, "0"))
      .join("")
      .toUpperCase()
  );
};

// --- APCA Calculation Utilities ---
// Standard SA98G constants for APCA version 0.0.98G
const calculateAPCA = (fgHex: string, bgHex: string): number => {
  const fg = parseColor(fgHex);
  const bg = parseColor(bgHex);
  if (!fg || !bg) return 0;

  // Simple sRGB to Y conversion (Approximation of APCA's complex TRC for simplicity/speed in this tool demo)
  // Actual APCA uses a specific curve, but we'll use standard linear luminance scaled slightly
  // to approximate the generic Lc outcome for this specific demonstration.
  const normBG = 0.56;
  const normTXT = 0.57;
  const revTXT = 0.62;
  const revBG = 0.65;

  // Real APCA calculates this on exact sRGB values, we'll do an approximation mapping for demo.
  // Standard relative luminance
  const yTxt = calculateLuminance(fg);
  const yBg = calculateLuminance(bg);

  let SAPC = 0;

  if (Math.abs(yBg - yTxt) < 0.0005) return 0;

  if (yBg > yTxt) {
    // Normal polarity (Dark text on light bg)
    SAPC = (Math.pow(yBg, normBG) - Math.pow(yTxt, normTXT)) * 1.14;
  } else {
    // Reverse polarity (Light text on dark bg)
    SAPC = (Math.pow(yBg, revBG) - Math.pow(yTxt, revTXT)) * 1.14;
  }

  // Clamping scale
  let Lc = SAPC * 100;

  if (Math.abs(Lc) < 15) return 0;
  if (Lc > 0) {
    Lc -= 2.5; // offset
  } else {
    Lc += 2.5; // offset
  }

  return parseFloat(Math.abs(Lc).toFixed(0));
};

// Levels for the Game Mode
const GAME_LEVELS = [
  {
    target: 3.0,
    desc: "AA Large Text (3.0:1)",
    locked: "bg",
    fixedColor: "#2B6CB0",
    hint: "Modify the text color to maintain AA Large compliance.",
  },
  {
    target: 4.5,
    desc: "AA Normal Text (4.5:1)",
    locked: "fg",
    fixedColor: "#F56565",
    hint: "Modify the background color to maintain AA Normal compliance.",
  },
  {
    target: 7.0,
    desc: "AAA Normal Text (7.0:1)",
    locked: "fg",
    fixedColor: "#FFFFFF",
    hint: "Create a highly accessible combination passing AAA Normal.",
  },
  {
    target: 4.5,
    desc: "AA Normal Text (4.5:1)",
    locked: "bg",
    fixedColor: "#4A5568",
    hint: "Find a foreground color that contrasts well against this dark shade.",
  },
  {
    target: 10.0,
    desc: "Ultra High Contrast (10.0:1)",
    locked: "bg",
    fixedColor: "#1A202C",
    hint: "Push the limits and find a color creating very high contrast.",
  },
];

// --- Components ---

const CheckIcon = () => (
  <svg
    className="w-6 h-6 mr-2 flex-shrink-0"
    fill="none"
    stroke="currentColor"
    viewBox="0 0 24 24"
    aria-hidden="true"
  >
    <path
      strokeLinecap="round"
      strokeLinejoin="round"
      strokeWidth="3"
      d="M5 13l4 4L19 7"
    />
  </svg>
);

const CrossIcon = () => (
  <svg
    className="w-6 h-6 mr-2 flex-shrink-0"
    fill="none"
    stroke="currentColor"
    viewBox="0 0 24 24"
    aria-hidden="true"
  >
    <path
      strokeLinecap="round"
      strokeLinejoin="round"
      strokeWidth="3"
      d="M6 18L18 6M6 6l12 12"
    />
  </svg>
);

const SparklesIcon = () => (
  <svg
    className="w-5 h-5 flex-shrink-0"
    fill="none"
    stroke="currentColor"
    viewBox="0 0 24 24"
    aria-hidden="true"
  >
    <path
      strokeLinecap="round"
      strokeLinejoin="round"
      strokeWidth="2"
      d="M5 3v4M3 5h4M6 17v4m-2-2h4m5-16l2.286 6.857L21 12l-5.714 2.143L13 21l-2.286-6.857L5 12l5.714-2.143L13 3z"
    />
  </svg>
);

const Badge = ({ pass, label }: { pass: boolean; label: string }) => {
  return (
    <div
      className={`flex items-center p-3 rounded-lg border-2 ${pass ? "border-green-800 bg-green-50 text-green-900" : "border-red-800 bg-red-50 text-red-900"}`}
    >
      {pass ? <CheckIcon /> : <CrossIcon />}
      <span className="font-bold text-lg">
        {label} {pass ? "Pass" : "Fail"}
      </span>
    </div>
  );
};

export default function ColorContrastChecker() {
  const [mode, setMode] = useState<"tool" | "game">("tool");
  const [fgColor, setFgColor] = useState("#000000");
  const [bgColor, setBgColor] = useState("#FFFFFF");

  // Input tracking to allow users to type freely (e.g. RGB) before parsing
  const [fgInput, setFgInput] = useState("#000000");
  const [bgInput, setBgInput] = useState("#FFFFFF");

  // Game State
  const [level, setLevel] = useState(0);
  const [score, setScore] = useState(0);
  const [hasWonLevel, setHasWonLevel] = useState(false);

  const [algorithm, setAlgorithm] = useState<"WCAG" | "APCA">("WCAG");

  const [copiedLink, setCopiedLink] = useState(false);
  const [copiedCSS, setCopiedCSS] = useState(false);

  const ratio = calculateRatio(fgColor, bgColor);
  const apcaScore = calculateAPCA(fgColor, bgColor);

  // Initialize colors from URL query params
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const fgParam = params.get("fg");
    const bgParam = params.get("bg");

    if (fgParam) {
      const fgHex = "#" + fgParam.replace(/^#/, "");
      if (parseColor(fgHex)) {
        setFgInput(fgHex);
        setFgColor(fgHex);
      }
    }

    if (bgParam) {
      const bgHex = "#" + bgParam.replace(/^#/, "");
      if (parseColor(bgHex)) {
        setBgInput(bgHex);
        setBgColor(bgHex);
      }
    }
  }, []); // Run once on mount

  // Sync URL query params on color change
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    params.set("fg", fgColor.replace("#", ""));
    params.set("bg", bgColor.replace("#", ""));
    const newUrl = `${window.location.pathname}?${params.toString()}`;
    window.history.replaceState({}, "", newUrl);
  }, [fgColor, bgColor]);

  // Sync inputs with parsed colors if valid
  useEffect(() => {
    if (parseColor(fgInput)) setFgColor(fgInput);
  }, [fgInput]);

  useEffect(() => {
    if (parseColor(bgInput)) setBgColor(bgInput);
  }, [bgInput]);

  useEffect(() => {
    if (mode === "game") {
      const currentLevel = GAME_LEVELS[level];
      if (ratio >= currentLevel.target && !hasWonLevel) {
        setHasWonLevel(true);
      }
    }
  }, [ratio, mode, level, hasWonLevel]);

  const initGameLevel = (lvlIndex: number) => {
    const currentLvl = GAME_LEVELS[lvlIndex];
    if (currentLvl.locked === "bg") {
      setBgInput(currentLvl.fixedColor);
      setBgColor(currentLvl.fixedColor);
      setFgInput("#888888"); // neutral starting point
    } else {
      setFgInput(currentLvl.fixedColor);
      setFgColor(currentLvl.fixedColor);
      setBgInput("#888888");
    }
    setHasWonLevel(false);
  };

  const handleStartGame = () => {
    setMode("game");
    setLevel(0);
    setScore(0);
    initGameLevel(0);
  };

  const handleNextLevel = () => {
    setScore(score + 100);
    if (level + 1 < GAME_LEVELS.length) {
      setLevel(level + 1);
      initGameLevel(level + 1);
    } else {
      alert(
        `Congratulations! You've mastered all contrast levels with ${score + 100} points!`
      );
      setMode("tool");
    }
  };

  const handleCopyLink = () => {
    navigator.clipboard.writeText(window.location.href);
    setCopiedLink(true);
    setTimeout(() => setCopiedLink(false), 2000);
  };

  const handleCopyCSS = () => {
    const cssSnippet = `:root {\n  --color-foreground: ${fgColor};\n  --color-background: ${bgColor};\n}`;
    navigator.clipboard.writeText(cssSnippet);
    setCopiedCSS(true);
    setTimeout(() => setCopiedCSS(false), 2000);
  };

  const isAA_Normal = algorithm === "WCAG" ? ratio >= 4.5 : apcaScore >= 75;
  const isAA_Large = algorithm === "WCAG" ? ratio >= 3.0 : apcaScore >= 60;
  const isAAA_Normal = algorithm === "WCAG" ? ratio >= 7.0 : apcaScore >= 90;
  const isAAA_Large = algorithm === "WCAG" ? ratio >= 4.5 : apcaScore >= 75;

  return (
    <div className="min-h-screen bg-gray-50 text-gray-900 font-sans p-4 sm:p-8">
      <div className="max-w-4xl mx-auto space-y-8">
        {/* Header Region */}
        <header className="flex flex-col sm:flex-row justify-between items-start sm:items-center border-b-2 border-gray-300 pb-6 gap-4">
          <div>
            <h1 className="text-3xl font-extrabold text-black">
              Contrast Checker & Game
            </h1>
            <p className="text-lg text-gray-700 mt-2">
              Ensure accessibility by testing color contrast ratios in
              real-time.
            </p>
          </div>

          <div className="flex flex-col gap-2 items-end">
            <div className="flex bg-gray-200 p-1 rounded-lg">
              <button
                onClick={() => setAlgorithm("WCAG")}
                className={`px-4 py-2 font-bold text-sm rounded-md focus:outline-none focus-visible:ring-4 focus-visible:ring-blue-600 transition-colors ${algorithm === "WCAG" ? "bg-white shadow text-black" : "text-gray-700 hover:text-black hover:bg-gray-300"}`}
                aria-pressed={algorithm === "WCAG"}
              >
                Classic WCAG
              </button>
              <button
                onClick={() => setAlgorithm("APCA")}
                className={`px-4 py-2 font-bold text-sm rounded-md focus:outline-none focus-visible:ring-4 focus-visible:ring-blue-600 transition-colors ${algorithm === "APCA" ? "bg-white shadow text-black" : "text-gray-700 hover:text-black hover:bg-gray-300"}`}
                aria-pressed={algorithm === "APCA"}
              >
                Modern APCA
              </button>
            </div>

            <div className="flex bg-gray-200 p-1 rounded-lg">
              <button
                onClick={() => setMode("tool")}
                className={`px-6 py-3 font-bold text-lg rounded-md focus:outline-none focus-visible:ring-4 focus-visible:ring-blue-600 transition-colors ${mode === "tool" ? "bg-white shadow text-black" : "text-gray-700 hover:text-black hover:bg-gray-300"}`}
                aria-pressed={mode === "tool"}
              >
                Tool
              </button>
              <button
                onClick={handleStartGame}
                className={`px-6 py-3 font-bold text-lg rounded-md focus:outline-none focus-visible:ring-4 focus-visible:ring-blue-600 transition-colors ${mode === "game" ? "bg-white shadow text-black" : "text-gray-700 hover:text-black hover:bg-gray-300"}`}
                aria-pressed={mode === "game"}
              >
                Game
              </button>
            </div>
          </div>
        </header>

        {/* Game Info Region */}
        {mode === "game" && (
          <section
            className="bg-blue-900 text-white rounded-xl p-6 shadow-md"
            aria-live="polite"
          >
            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
              <div>
                <h2 className="text-2xl font-bold">Level {level + 1}</h2>
                <p className="text-xl mt-2 font-medium">
                  Target: {GAME_LEVELS[level].desc}
                </p>
                <p className="text-lg mt-1 text-blue-100">
                  {GAME_LEVELS[level].hint}
                </p>
              </div>
              <div className="text-right">
                <div className="text-lg font-bold uppercase tracking-wider text-blue-200">
                  Score
                </div>
                <div className="text-4xl font-extrabold">{score}</div>
              </div>
            </div>
          </section>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          {/* Controls Region */}
          <section className="space-y-6 bg-white p-6 sm:p-8 rounded-xl shadow-sm border-2 border-gray-200">
            <h2 className="text-2xl font-bold text-black border-b-2 border-gray-200 pb-4">
              Color Settings
            </h2>

            <div className="space-y-4">
              <label
                htmlFor="fg-input"
                className="block text-xl font-bold text-gray-900"
              >
                Foreground Color
              </label>
              <div className="flex items-center gap-4">
                <input
                  type="color"
                  value={parseColor(fgInput) ? fgColor : "#000000"}
                  onChange={(e) => setFgInput(e.target.value)}
                  disabled={
                    mode === "game" && GAME_LEVELS[level].locked === "fg"
                  }
                  className="w-16 h-16 cursor-pointer border-2 border-gray-400 rounded-lg focus:outline-none focus-visible:ring-4 focus-visible:ring-blue-600 disabled:opacity-50 disabled:cursor-not-allowed"
                  aria-label="Foreground color picker"
                />
                <input
                  id="fg-input"
                  type="text"
                  value={fgInput}
                  onChange={(e) => setFgInput(e.target.value)}
                  disabled={
                    mode === "game" && GAME_LEVELS[level].locked === "fg"
                  }
                  className="flex-1 px-4 py-3 text-lg border-2 border-gray-400 rounded-lg font-mono focus:outline-none focus-visible:ring-4 focus-visible:ring-blue-600 disabled:opacity-50 disabled:cursor-not-allowed disabled:bg-gray-100"
                  placeholder="#000000 or rgb(0,0,0)"
                  aria-invalid={!parseColor(fgInput)}
                />
              </div>
            </div>

            <div className="space-y-4 pt-4 border-t-2 border-gray-200">
              <label
                htmlFor="bg-input"
                className="block text-xl font-bold text-gray-900"
              >
                Background Color
              </label>
              <div className="flex items-center gap-4">
                <input
                  type="color"
                  value={parseColor(bgInput) ? bgColor : "#ffffff"}
                  onChange={(e) => setBgInput(e.target.value)}
                  disabled={
                    mode === "game" && GAME_LEVELS[level].locked === "bg"
                  }
                  className="w-16 h-16 cursor-pointer border-2 border-gray-400 rounded-lg focus:outline-none focus-visible:ring-4 focus-visible:ring-blue-600 disabled:opacity-50 disabled:cursor-not-allowed"
                  aria-label="Background color picker"
                />
                <input
                  id="bg-input"
                  type="text"
                  value={bgInput}
                  onChange={(e) => setBgInput(e.target.value)}
                  disabled={
                    mode === "game" && GAME_LEVELS[level].locked === "bg"
                  }
                  className="flex-1 px-4 py-3 text-lg border-2 border-gray-400 rounded-lg font-mono focus:outline-none focus-visible:ring-4 focus-visible:ring-blue-600 disabled:opacity-50 disabled:cursor-not-allowed disabled:bg-gray-100"
                  placeholder="#FFFFFF or rgb(255,255,255)"
                  aria-invalid={!parseColor(bgInput)}
                />
              </div>
            </div>

            {/* Share / Export Actions */}
            {mode === "tool" && (
              <div className="flex flex-col sm:flex-row gap-4 pt-6 border-t-2 border-gray-200">
                <button
                  onClick={handleCopyLink}
                  className="flex-1 py-3 px-4 bg-blue-50 hover:bg-blue-100 text-blue-900 font-bold rounded-lg transition-colors flex items-center justify-center focus:outline-none focus-visible:ring-4 focus-visible:ring-blue-600"
                  aria-label="Copy direct link to this color combo"
                >
                  {copiedLink ? "✓ Copied!" : "📋 Copy Link"}
                </button>
                <button
                  onClick={handleCopyCSS}
                  className="flex-1 py-3 px-4 bg-pink-50 hover:bg-pink-100 text-pink-900 font-bold rounded-lg transition-colors flex items-center justify-center focus:outline-none focus-visible:ring-4 focus-visible:ring-blue-600"
                  aria-label="Copy colors as CSS variables"
                >
                  {copiedCSS ? "✓ Copied!" : "🎨 Copy CSS"}
                </button>
              </div>
            )}
          </section>

          {/* Results/Preview Region */}
          <section className="space-y-6 flex flex-col">
            {/* Real-time Ratio & Badges */}
            <div
              className="bg-white p-6 sm:p-8 rounded-xl shadow-sm border-2 border-gray-200"
              aria-live="polite"
            >
              <div className="text-center mb-8">
                <h3 className="text-xl font-bold text-gray-700 uppercase tracking-widest mb-2">
                  {algorithm === "WCAG" ? "Contrast Ratio" : "Lc Score (APCA)"}
                </h3>
                <div className="text-6xl sm:text-7xl font-black text-black tabular-nums">
                  {algorithm === "WCAG" ? formatRatio(ratio) : apcaScore}
                  {algorithm === "WCAG" && (
                    <span className="text-4xl text-gray-500 font-bold">:1</span>
                  )}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <Badge
                  pass={isAA_Normal}
                  label={algorithm === "WCAG" ? "AA Normal" : "Lc 75 (Body)"}
                />
                <Badge
                  pass={isAA_Large}
                  label={algorithm === "WCAG" ? "AA Large" : "Lc 60 (Large)"}
                />
                <Badge
                  pass={isAAA_Normal}
                  label={algorithm === "WCAG" ? "AAA Normal" : "Lc 90 (Strict)"}
                />
                <Badge
                  pass={isAAA_Large}
                  label={algorithm === "WCAG" ? "AAA Large" : "Lc 75 (Large)"}
                />
              </div>

              {/* Auto-Suggest Feature */}
              {mode === "tool" && !isAA_Normal && (
                <div className="mt-6 flex flex-col sm:flex-row gap-4 justify-center border-t-2 border-gray-100 pt-6">
                  <button
                    onClick={() => {
                      const newFg = suggestAccessibleColor(
                        bgColor,
                        fgColor,
                        4.5
                      );
                      setFgColor(newFg);
                      setFgInput(newFg);
                    }}
                    className="flex-1 py-3 px-4 bg-gray-900 hover:bg-black text-white font-bold rounded-lg transition-colors flex items-center justify-center gap-2 focus:outline-none focus-visible:ring-4 focus-visible:ring-blue-600"
                    aria-label="Automatically adjust text color to pass AA standards"
                  >
                    <SparklesIcon /> Auto-Fix Text Color
                  </button>
                  <button
                    onClick={() => {
                      const newBg = suggestAccessibleColor(
                        fgColor,
                        bgColor,
                        4.5
                      );
                      setBgColor(newBg);
                      setBgInput(newBg);
                    }}
                    className="flex-1 py-3 px-4 bg-gray-200 hover:bg-gray-300 text-gray-900 font-bold rounded-lg transition-colors flex items-center justify-center gap-2 focus:outline-none focus-visible:ring-4 focus-visible:ring-blue-600"
                    aria-label="Automatically adjust background color to pass AA standards"
                  >
                    <SparklesIcon /> Auto-Fix Background
                  </button>
                </div>
              )}
            </div>

            {/* Live Preview Pane */}
            <div
              className="flex-1 rounded-xl shadow-sm border-2 border-gray-300 p-8 flex flex-col justify-center gap-6 transition-colors overflow-hidden"
              style={{ backgroundColor: bgColor, color: fgColor }}
              aria-label="Live preview of the selected color combination"
            >
              <div className="text-4xl font-extrabold leading-tight">
                Large Text Preview (24px+)
              </div>
              <div className="text-base font-medium leading-relaxed max-w-lg">
                This is how normal body text feels at 16px. Ensure the
                readability is sufficient for long paragraphs of text.
                Accessibility creates a better experience for everyone.
              </div>
            </div>
          </section>
        </div>

        {/* Game Success State Overlay/Button */}
        {mode === "game" && hasWonLevel && (
          <div
            className="mt-8 bg-green-100 border-4 border-green-600 p-8 rounded-2xl shadow-lg flex flex-col items-center justify-center text-center animate-pulse-once"
            role="alert"
          >
            <h2 className="text-3xl font-black text-green-900 mb-4">
              Target Reached!
            </h2>
            <p className="text-xl text-green-800 mb-6 font-medium">
              You successfully met the contrast target ratio.
            </p>
            <button
              onClick={handleNextLevel}
              className="px-8 py-4 bg-green-700 hover:bg-green-800 text-white text-2xl font-bold rounded-xl shadow-md focus:outline-none focus-visible:ring-4 focus-visible:ring-offset-2 focus-visible:ring-green-900 transition-transform hover:scale-105 active:scale-95"
            >
              Continue to{" "}
              {level + 1 < GAME_LEVELS.length ? "Next Level" : "Finish"}
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
