import React, { useState, useEffect, useRef, useCallback } from 'react';
import {
  Sparkles,
  Lock,
  Unlock,
  Copy,
  Check,
  Heart,
  Volume2,
  VolumeX,
  Bookmark,
  Code,
  Sliders,
  Layers,
  Eye,
  Shuffle,
  ArrowLeftRight,
  X,
  Palette,
  CheckCircle2,
  AlertTriangle,
  TrendingUp,
  Bell,
  Search,
  Send,
  Star,
  Trash2,
  Droplet
} from 'lucide-react';

// ============================================================================
// 1. PURE JS COLOR MATH, HARMONY GENERATORS & WCAG 2.1 CONTRAST UTILITIES
// ============================================================================

function clamp(val, min, max) {
  return Math.min(max, Math.max(min, val));
}

function normalizeHex(hex) {
  if (!hex || typeof hex !== 'string') return '#6366F1';
  let clean = hex.trim().replace(/^#/, '');
  if (clean.length === 3) {
    clean = clean
      .split('')
      .map((c) => c + c)
      .join('');
  }
  if (!/^[0-9a-fA-F]{6}$/.test(clean)) return '#6366F1';
  return `#${clean.toUpperCase()}`;
}

function hexToRgb(hex) {
  const clean = normalizeHex(hex).slice(1);
  const num = parseInt(clean, 16);
  return {
    r: (num >> 16) & 255,
    g: (num >> 8) & 255,
    b: num & 255,
  };
}

function rgbToHex(r, g, b) {
  const toHex = (n) =>
    clamp(Math.round(n), 0, 255)
      .toString(16)
      .padStart(2, '0')
      .toUpperCase();
  return `#${toHex(r)}${toHex(g)}${toHex(b)}`;
}

function rgbToHsl(r, g, b) {
  const rn = r / 255;
  const gn = g / 255;
  const bn = b / 255;
  const max = Math.max(rn, gn, bn);
  const min = Math.min(rn, gn, bn);
  let h = 0;
  let s = 0;
  const l = (max + min) / 2;

  if (max !== min) {
    const d = max - min;
    s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
    switch (max) {
      case rn:
        h = (gn - bn) / d + (gn < bn ? 6 : 0);
        break;
      case gn:
        h = (bn - rn) / d + 2;
        break;
      default:
        h = (rn - gn) / d + 4;
        break;
    }
    h /= 6;
  }

  return {
    h: Math.round(h * 360) % 360,
    s: Math.round(s * 100),
    l: Math.round(l * 100),
  };
}

function hslToRgb(h, s, l) {
  const hn = (((h % 360) + 360) % 360) / 360;
  const sn = clamp(s, 0, 100) / 100;
  const ln = clamp(l, 0, 100) / 100;

  if (sn === 0) {
    const gray = Math.round(ln * 255);
    return { r: gray, g: gray, b: gray };
  }

  const hue2rgb = (p, q, t) => {
    let tn = t;
    if (tn < 0) tn += 1;
    if (tn > 1) tn -= 1;
    if (tn < 1 / 6) return p + (q - p) * 6 * tn;
    if (tn < 1 / 2) return q;
    if (tn < 2 / 3) return p + (q - p) * (2 / 3 - tn) * 6;
    return p;
  };

  const q = ln < 0.5 ? ln * (1 + sn) : ln + sn - ln * sn;
  const p = 2 * ln - q;

  return {
    r: Math.round(hue2rgb(p, q, hn + 1 / 3) * 255),
    g: Math.round(hue2rgb(p, q, hn) * 255),
    b: Math.round(hue2rgb(p, q, hn - 1 / 3) * 255),
  };
}

function hslToHex(h, s, l) {
  const { r, g, b } = hslToRgb(h, s, l);
  return rgbToHex(r, g, b);
}

function nudgeHexHsl(hex, deltaL = 0, deltaS = 0) {
  const { r, g, b } = hexToRgb(hex);
  const { h, s, l } = rgbToHsl(r, g, b);
  return hslToHex(h, clamp(s + deltaS, 0, 100), clamp(l + deltaL, 3, 98));
}

function getRelativeLuminance(hex) {
  const { r, g, b } = hexToRgb(hex);
  const linearize = (channel) => {
    const c = channel / 255;
    return c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
  };
  return 0.2126 * linearize(r) + 0.7152 * linearize(g) + 0.0722 * linearize(b);
}

function getContrastRatio(hex1, hex2) {
  const l1 = getRelativeLuminance(hex1);
  const l2 = getRelativeLuminance(hex2);
  const lighter = Math.max(l1, l2);
  const darker = Math.min(l1, l2);
  return (lighter + 0.05) / (darker + 0.05);
}

function getReadableTextColor(bgHex) {
  const darkInk = '#161925';
  const lightInk = '#FFFFFF';
  const contrastDark = getContrastRatio(bgHex, darkInk);
  const contrastLight = getContrastRatio(bgHex, lightInk);
  return contrastDark >= contrastLight ? darkInk : lightInk;
}

function randRange(min, max) {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

// Semantic UI Role Metadata for the 5 Swatches
const SWATCH_ROLES = [
  {
    key: 'canvas',
    index: '01',
    label: 'Canvas / Background',
    shortLabel: 'Canvas',
    tokenName: 'canvas',
    hint: 'App backdrop & base page tone',
  },
  {
    key: 'surface',
    index: '02',
    label: 'Surface / Card',
    shortLabel: 'Surface',
    tokenName: 'surface',
    hint: 'Elevated cards, panels & modals',
  },
  {
    key: 'primary',
    index: '03',
    label: 'Primary Accent',
    shortLabel: 'Primary',
    tokenName: 'primary',
    hint: 'Main CTAs, active tabs & focus rings',
  },
  {
    key: 'secondary',
    index: '04',
    label: 'Secondary Highlight',
    shortLabel: 'Secondary',
    tokenName: 'secondary',
    hint: 'Badges, tags & chart highlights',
  },
  {
    key: 'ink',
    index: '05',
    label: 'Ink / Text',
    shortLabel: 'Ink',
    tokenName: 'ink',
    hint: 'High-contrast headlines & body text',
  },
];

const HARMONY_STYLES = [
  { id: 'cozyPastel', name: 'Cozy Pastel', emoji: '🌸' },
  { id: 'matchaEarth', name: 'Matcha & Earth', emoji: '🍵' },
  { id: 'saasModern', name: 'SaaS Modern', emoji: '⚡' },
  { id: 'cyberNeon', name: 'Cyber Neon', emoji: '🌌' },
  { id: 'editorialWarm', name: 'Editorial Warm', emoji: '🗞️' },
];

const ADJECTIVES = [
  'Mochi',
  'Velvet',
  'Cloud',
  'Breeze',
  'Matcha',
  'Sakura',
  'Pebble',
  'Honey',
  'Aura',
  'Pixel',
  'Meadow',
  'Cobalt',
  'Sundrop',
  'Linen',
  'Berry',
];

const NOUNS = [
  'Latte',
  'Bloom',
  'Studio',
  'Mist',
  'Sorbet',
  'Dusk',
  'Glow',
  'Canvas',
  'Pulse',
  'Horizon',
  'Garden',
  'Dream',
  'Sketch',
  'Tonic',
  'Spark',
];

function generateCutePaletteName() {
  const adj = ADJECTIVES[Math.floor(Math.random() * ADJECTIVES.length)];
  const noun = NOUNS[Math.floor(Math.random() * NOUNS.length)];
  return `${adj} ${noun}`;
}

function generateHarmoniousColors(harmonyId) {
  if (harmonyId === 'cozyPastel') {
    const baseHue = randRange(0, 359);
    const secondHue = (baseHue + randRange(38, 75)) % 360;
    return {
      canvas: hslToHex(baseHue, randRange(28, 44), randRange(95, 97)),
      surface: hslToHex(baseHue, randRange(20, 35), 99),
      primary: hslToHex(baseHue, randRange(66, 82), randRange(63, 71)),
      secondary: hslToHex(secondHue, randRange(68, 84), randRange(70, 78)),
      ink: hslToHex((baseHue + 10) % 360, randRange(28, 42), randRange(15, 20)),
    };
  }

  if (harmonyId === 'matchaEarth') {
    const greenHue = randRange(92, 142);
    const earthHue = randRange(22, 42);
    return {
      canvas: hslToHex(earthHue, randRange(26, 38), randRange(93, 96)),
      surface: hslToHex(earthHue, randRange(22, 32), 98),
      primary: hslToHex(greenHue, randRange(36, 52), randRange(42, 52)),
      secondary: hslToHex(randRange(16, 34), randRange(62, 76), randRange(60, 68)),
      ink: hslToHex(greenHue, randRange(26, 38), randRange(14, 19)),
    };
  }

  if (harmonyId === 'saasModern') {
    const primaryHue =
      [215, 232, 248, 265, 195, 162, 340][randRange(0, 6)] + randRange(-8, 8);
    const secondaryHue = (primaryHue + randRange(135, 195)) % 360;
    return {
      canvas: hslToHex(primaryHue, randRange(20, 32), randRange(96, 98)),
      surface: '#FFFFFF',
      primary: hslToHex(primaryHue, randRange(78, 92), randRange(50, 57)),
      secondary: hslToHex(secondaryHue, randRange(74, 88), randRange(54, 62)),
      ink: hslToHex(primaryHue, randRange(34, 48), randRange(11, 16)),
    };
  }

  if (harmonyId === 'cyberNeon') {
    const neonHue = randRange(0, 359);
    const accentHue = (neonHue + randRange(125, 175)) % 360;
    return {
      canvas: hslToHex(neonHue, randRange(28, 42), randRange(8, 11)),
      surface: hslToHex(neonHue, randRange(26, 38), randRange(14, 18)),
      primary: hslToHex(neonHue, randRange(90, 100), randRange(58, 65)),
      secondary: hslToHex(accentHue, randRange(88, 98), randRange(60, 68)),
      ink: hslToHex(neonHue, randRange(20, 35), randRange(94, 97)),
    };
  }

  // Editorial Warm
  const edHue = [8, 18, 218, 152, 345][randRange(0, 4)] + randRange(-6, 6);
  const warmAccent = (edHue + randRange(35, 65)) % 360;
  return {
    canvas: hslToHex(38, randRange(28, 40), randRange(93, 96)),
    surface: hslToHex(40, randRange(24, 34), 98),
    primary: hslToHex(edHue, randRange(64, 78), randRange(44, 52)),
    secondary: hslToHex(warmAccent, randRange(62, 76), randRange(55, 64)),
    ink: hslToHex(28, randRange(22, 32), randRange(13, 18)),
  };
}

const DEFAULT_SWATCHES = [
  { key: 'canvas', hex: '#FBF6F3', locked: false },
  { key: 'surface', hex: '#FFFFFF', locked: false },
  { key: 'primary', hex: '#F07196', locked: false },
  { key: 'secondary', hex: '#6EC6B8', locked: false },
  { key: 'ink', hex: '#231D2B', locked: false },
];

const STARTER_FAVORITES = [
  {
    id: 'fav-starter-1',
    name: 'Strawberry Matcha',
    harmony: 'cozyPastel',
    colors: ['#FBF6F3', '#FFFFFF', '#F07196', '#6EC6B8', '#231D2B'],
  },
  {
    id: 'fav-starter-2',
    name: 'Botanical Oat',
    harmony: 'matchaEarth',
    colors: ['#F4EFE6', '#FCFBF8', '#527956', '#DF8A5D', '#1E2A21'],
  },
  {
    id: 'fav-starter-3',
    name: 'Midnight Nebula',
    harmony: 'cyberNeon',
    colors: ['#111322', '#1B1F36', '#9D6BFF', '#38E8C6', '#F3F5FF'],
  },
];

const PIP_DESIGNER_TIPS = [
  'Press Spacebar anywhere to remix unlocked colors! ✨',
  'Tip: Lock your favorite Primary Accent first, then remix!',
  'High contrast (4.5:1+) keeps body copy effortless to read 👀',
  'Click any color hex code to copy it with a marimba chime 🎵',
  'Try Mesh Gradient Studio to turn your palette into hero art!',
  'Surface cards shine best when slightly brighter than Canvas 💡',
];

// ============================================================================
// 2. NATIVE WEB AUDIO MARIMBA / KALIMBA SYNTHESIZER ENGINE
// ============================================================================
class ChromaMarimbaEngine {
  constructor() {
    this.ctx = null;
    this.masterGain = null;
    this.isMuted = false;
  }

  init() {
    if (this.ctx) {
      if (this.ctx.state === 'suspended') {
        this.ctx.resume();
      }
      return;
    }
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;

    this.ctx = new AudioCtx();
    this.masterGain = this.ctx.createGain();
    this.masterGain.gain.setValueAtTime(
      this.isMuted ? 0 : 0.75,
      this.ctx.currentTime
    );
    this.masterGain.connect(this.ctx.destination);
  }

  setMuted(muted) {
    this.isMuted = muted;
    if (this.ctx && this.masterGain) {
      const now = this.ctx.currentTime;
      this.masterGain.gain.cancelScheduledValues(now);
      this.masterGain.gain.setTargetAtTime(muted ? 0 : 0.75, now, 0.02);
    }
  }

  /**
   * Plays a warm marimba/kalimba wooden bar tone.
   */
  playNote(freq = 523.25, delay = 0, duration = 0.42, volume = 0.22) {
    this.init();
    if (!this.ctx || this.isMuted) return;

    const start = this.ctx.currentTime + delay;

    // Fundamental warm sine body
    const osc = this.ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, start);

    // Classic marimba 4x overtone harmonic for woody resonance
    const overtone = this.ctx.createOscillator();
    overtone.type = 'triangle';
    overtone.frequency.setValueAtTime(freq * 3.98, start);

    const overtoneGain = this.ctx.createGain();
    overtoneGain.gain.setValueAtTime(0.001, start);
    overtoneGain.gain.linearRampToValueAtTime(volume * 0.24, start + 0.006);
    overtoneGain.gain.exponentialRampToValueAtTime(0.0005, start + 0.075);

    const env = this.ctx.createGain();
    env.gain.setValueAtTime(0.0008, start);
    env.gain.linearRampToValueAtTime(volume, start + 0.01);
    env.gain.exponentialRampToValueAtTime(0.0006, start + duration);

    osc.connect(env);
    overtone.connect(overtoneGain);
    overtoneGain.connect(env);
    env.connect(this.masterGain);

    osc.start(start);
    overtone.start(start);
    osc.stop(start + duration + 0.03);
    overtone.stop(start + 0.09);
  }

  // Rising 4-note kalimba cascade when generating a new palette
  playGenerateCascade() {
    const scale = [523.25, 659.25, 783.99, 1046.5]; // C5, E5, G5, C6
    scale.forEach((f, idx) => {
      this.playNote(f, idx * 0.048, 0.44, 0.19);
    });
  }

  // Two-tone marimba confirmation for locking/unlocking a swatch
  playLockToggle(isLocking) {
    if (isLocking) {
      this.playNote(587.33, 0, 0.28, 0.18); // D5
      this.playNote(880.0, 0.055, 0.36, 0.2); // A5
    } else {
      this.playNote(783.99, 0, 0.26, 0.16); // G5
      this.playNote(523.25, 0.055, 0.32, 0.16); // C5
    }
  }

  // Pentatonic note mapped to swatch index (0..4)
  playSwatchTap(index = 0) {
    const notes = [523.25, 587.33, 659.25, 783.99, 880.0]; // C5 D5 E5 G5 A5
    this.playNote(notes[index % notes.length], 0, 0.38, 0.21);
  }

  // Sparkling major-9th arpeggio when clicking Pip the Color Drop
  playPipCheer() {
    const chord = [523.25, 659.25, 783.99, 987.77, 1174.66]; // Cmaj9
    chord.forEach((f, idx) => {
      this.playNote(f, idx * 0.045, 0.52, 0.17);
    });
  }

  dispose() {
    if (this.ctx) {
      this.ctx.close().catch(() => {});
      this.ctx = null;
    }
  }
}

// ============================================================================
// 3. CUSTOM INLINE SVG ARTWORKS (HEADER MASCOT LOGO & "PIP" THE COLOR DROP)
// ============================================================================
function StudioDropletLogo({ primaryHex, secondaryHex }) {
  return (
    <svg viewBox="0 0 44 44" className="w-10 h-10 shrink-0">
      <defs>
        <linearGradient
          id="headerDropGrad"
          x1="0%"
          y1="0%"
          x2="100%"
          y2="100%"
        >
          <stop offset="0%" stopColor={primaryHex} />
          <stop offset="100%" stopColor={secondaryHex} />
        </linearGradient>
      </defs>
      {/* Rounded Studio Tile */}
      <rect
        x="3"
        y="3"
        width="38"
        height="38"
        rx="12"
        fill="#FFFFFF"
        stroke="#1E2230"
        strokeWidth="2.4"
      />
      {/* Plump Color Drop */}
      <path
        d="M 22 9 C 22 9, 32 20.5, 32 27.5 C 32 33, 27.5 36.5, 22 36.5 C 16.5 36.5, 12 33, 12 27.5 C 12 20.5, 22 9, 22 9 Z"
        fill="url(#headerDropGrad)"
        stroke="#1E2230"
        strokeWidth="2.2"
        strokeLinejoin="round"
      />
      {/* Cute Eyes & Shine */}
      <ellipse
        cx="17.5"
        cy="22"
        rx="1.6"
        ry="2.6"
        transform="rotate(-22 17.5 22)"
        fill="#FFFFFF"
        opacity="0.85"
      />
      <circle cx="19" cy="28" r="1.4" fill="#1E2230" />
      <circle cx="25" cy="28" r="1.4" fill="#1E2230" />
      <path
        d="M 20.8 30.2 Q 22 31.6 23.2 30.2"
        fill="none"
        stroke="#1E2230"
        strokeWidth="1.5"
        strokeLinecap="round"
      />
    </svg>
  );
}

function PipColorDropCompanion({ colors, tipText, bounceKey, onClickPip }) {
  const [isBlinking, setIsBlinking] = useState(false);

  useEffect(() => {
    let timeout;
    const scheduleBlink = () => {
      timeout = setTimeout(() => {
        setIsBlinking(true);
        setTimeout(() => setIsBlinking(false), 150);
        scheduleBlink();
      }, 2600 + Math.random() * 2400);
    };
    scheduleBlink();
    return () => clearTimeout(timeout);
  }, []);

  const isCelebrating = bounceKey > 0;

  return (
    <div className="flex items-center gap-3 bg-white/95 border-2 border-slate-900 rounded-2xl px-3.5 py-2 shadow-[0_3px_0_#0f172a] max-w-full">
      {/* Interactive SVG Mascot Button */}
      <button
        type="button"
        onClick={onClickPip}
        className="relative shrink-0 cursor-pointer focus:outline-none group"
        aria-label="Pip the Color Drop mascot. Click for a tip!"
        title="Click Pip for a designer tip!"
      >
        <svg
          key={bounceKey}
          viewBox="0 0 64 64"
          className={`w-12 h-12 overflow-visible ${
            isCelebrating ? 'pip-bounce' : 'pip-float'
          }`}
        >
          <defs>
            <linearGradient
              id="pipBodyGrad"
              x1="15%"
              y1="10%"
              x2="85%"
              y2="95%"
            >
              <stop offset="0%" stopColor={colors.secondary} />
              <stop offset="52%" stopColor={colors.primary} />
              <stop offset="100%" stopColor={colors.ink} />
            </linearGradient>
          </defs>

          {/* Soft Ground Shadow */}
          <ellipse
            cx="32"
            cy="59"
            rx="14"
            ry="3.5"
            fill="rgba(15, 23, 42, 0.16)"
          />

          {/* Plump Teardrop Body */}
          <path
            d="M 32 7 C 32 7, 50 26.5, 50 39.5 C 50 49.5, 42 56, 32 56 C 22 56, 14 49.5, 14 39.5 C 14 26.5, 32 7, 32 7 Z"
            fill="url(#pipBodyGrad)"
            stroke="#0F172A"
            strokeWidth="2.8"
            strokeLinejoin="round"
          />

          {/* Glossy Specular Highlight */}
          <ellipse
            cx="23.5"
            cy="29"
            rx="2.6"
            ry="5.2"
            transform="rotate(-24 23.5 29)"
            fill="#FFFFFF"
            opacity="0.82"
          />

          {/* Translucent Face Pill so Pip's expression is always ultra-legible */}
          <rect
            x="19.5"
            y="34"
            width="25"
            height="15"
            rx="7.5"
            fill="#FFFFFF"
            opacity="0.92"
          />

          {/* Rosy Cheeks */}
          <ellipse cx="23.5" cy="43" rx="2.4" ry="1.5" fill="#FF8FA3" />
          <ellipse cx="40.5" cy="43" rx="2.4" ry="1.5" fill="#FF8FA3" />

          {/* Eyes */}
          {isBlinking ? (
            <g>
              <path
                d="M 24.5 40.5 Q 26.8 38.2 29 40.5"
                fill="none"
                stroke="#0F172A"
                strokeWidth="2"
                strokeLinecap="round"
              />
              <path
                d="M 35 40.5 Q 37.2 38.2 39.5 40.5"
                fill="none"
                stroke="#0F172A"
                strokeWidth="2"
                strokeLinecap="round"
              />
            </g>
          ) : (
            <g>
              <circle cx="26.8" cy="40.2" r="2.2" fill="#0F172A" />
              <circle cx="26.1" cy="39.4" r="0.8" fill="#FFFFFF" />
              <circle cx="37.2" cy="40.2" r="2.2" fill="#0F172A" />
              <circle cx="36.5" cy="39.4" r="0.8" fill="#FFFFFF" />
            </g>
          )}

          {/* Happy Smile */}
          <path
            d="M 29.8 43.2 Q 32 45.6 34.2 43.2"
            fill="none"
            stroke="#0F172A"
            strokeWidth="2"
            strokeLinecap="round"
          />

          {/* Little Sparkle Star Top-Right */}
          <path
            d="M 52 10 L 53.3 13.2 L 56.5 14.5 L 53.3 15.8 L 52 19 L 50.7 15.8 L 47.5 14.5 L 50.7 13.2 Z"
            fill="#FACC15"
            stroke="#0F172A"
            strokeWidth="1.2"
          />
        </svg>
      </button>

      {/* Pip Speech Bubble */}
      <div className="min-w-0">
        <div className="flex items-center gap-1.5">
          <span className="text-[11px] font-black uppercase tracking-wider text-slate-900">
            Pip • Color Drop
          </span>
          <span className="text-[10px] font-bold px-1.5 py-0.2 rounded-full bg-amber-100 text-amber-900 border border-amber-300">
            Tap me!
          </span>
        </div>
        <p
          key={tipText}
          className="pip-tip-fade text-xs font-bold text-slate-700 leading-snug mt-0.5"
        >
          {tipText}
        </p>
      </div>
    </div>
  );
}

// ============================================================================
// 4. MAIN APPLICATION COMPONENT: CHROMAPOP STUDIO
// ============================================================================
export default function App() {
  const audioRef = useRef(null);
  if (!audioRef.current) {
    audioRef.current = new ChromaMarimbaEngine();
  }

  // Persisted Active Swatches (5 semantic UI roles)
  const [swatches, setSwatches] = useState(() => {
    try {
      const saved = localStorage.getItem('chromapop_active_swatches');
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length === 5) {
          return parsed;
        }
      }
    } catch {}
    return DEFAULT_SWATCHES;
  });

  // Persisted Harmony Style
  const [harmonyStyle, setHarmonyStyle] = useState(() => {
    try {
      return localStorage.getItem('chromapop_harmony') || 'cozyPastel';
    } catch {
      return 'cozyPastel';
    }
  });

  // Persisted Saved Palettes
  const [savedPalettes, setSavedPalettes] = useState(() => {
    try {
      const saved = localStorage.getItem('chromapop_favorites');
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) return parsed;
      }
    } catch {}
    return STARTER_FAVORITES;
  });

  // Persisted Sound Toggle
  const [isMuted, setIsMuted] = useState(() => {
    try {
      return localStorage.getItem('chromapop_muted') === 'true';
    } catch {
      return false;
    }
  });

  // Studio Mode: 'palette' | 'mesh' | 'contrast'
  const [studioMode, setStudioMode] = useState('palette');

  // Pip Companion State
  const [tipIndex, setTipIndex] = useState(0);
  const [pipBounceKey, setPipBounceKey] = useState(0);

  // Copy Feedback States
  const [copiedSwatchKey, setCopiedSwatchKey] = useState(null);
  const [justSavedToast, setJustSavedToast] = useState(false);

  // Saved Drawer & Export Modal States
  const [isSavedDrawerOpen, setIsSavedDrawerOpen] = useState(false);
  const [isExportOpen, setIsExportOpen] = useState(false);
  const [exportTab, setExportTab] = useState('css'); // 'css' | 'tailwind' | 'json'
  const [copiedExportCode, setCopiedExportCode] = useState(false);

  // Mode 1: Interactive UI Preview Stage States
  const [previewChartRange, setPreviewChartRange] = useState('7D');
  const [previewSearch, setPreviewSearch] = useState('');
  const [previewFollowing, setPreviewFollowing] = useState(false);
  const [previewCheerCount, setPreviewCheerCount] = useState(42);

  // Mode 2: Mesh Gradient Studio States
  const [meshBlobs, setMeshBlobs] = useState([
    { x: 18, y: 22, size: 62 },
    { x: 82, y: 26, size: 58 },
    { x: 52, y: 78, size: 68 },
    { x: 24, y: 75, size: 52 },
  ]);
  const [meshGrain, setMeshGrain] = useState(true);
  const [meshBlur, setMeshBlur] = useState(56);
  const [meshGlassOverlay, setMeshGlassOverlay] = useState(true);
  const [copiedMeshCss, setCopiedMeshCss] = useState(false);

  // Mode 3: WCAG Contrast Checker States
  const [contrastFg, setContrastFg] = useState(() => swatches[4].hex);
  const [contrastBg, setContrastBg] = useState(() => swatches[0].hex);

  // Derived Token Map for instant access across all modes
  const tokens = {
    canvas: swatches[0].hex,
    surface: swatches[1].hex,
    primary: swatches[2].hex,
    secondary: swatches[3].hex,
    ink: swatches[4].hex,
  };

  // Sync audio mute state
  useEffect(() => {
    audioRef.current.setMuted(isMuted);
  }, [isMuted]);

  // Persist to localStorage
  useEffect(() => {
    try {
      localStorage.setItem(
        'chromapop_active_swatches',
        JSON.stringify(swatches)
      );
      localStorage.setItem('chromapop_harmony', harmonyStyle);
      localStorage.setItem(
        'chromapop_favorites',
        JSON.stringify(savedPalettes)
      );
      localStorage.setItem('chromapop_muted', String(isMuted));
    } catch {}
  }, [swatches, harmonyStyle, savedPalettes, isMuted]);

  // Cleanup Web Audio on unmount
  useEffect(() => {
    return () => {
      if (audioRef.current) {
        audioRef.current.dispose();
      }
    };
  }, []);

  // Generate Harmonious Palette while preserving locked swatches
  const handleGeneratePalette = useCallback(
    (overrideHarmony = null) => {
      const styleToUse = overrideHarmony || harmonyStyle;
      const fresh = generateHarmoniousColors(styleToUse);

      setSwatches((prev) => {
        const next = prev.map((sw) =>
          sw.locked ? sw : { ...sw, hex: fresh[sw.key] }
        );
        setContrastFg(next[4].hex);
        setContrastBg(next[0].hex);
        return next;
      });

      audioRef.current.playGenerateCascade();
    },
    [harmonyStyle]
  );

  // Global Spacebar Shortcut (when not typing in an input/textarea/select)
  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.code !== 'Space') return;
      const tag = document.activeElement?.tagName?.toLowerCase();
      if (
        tag === 'input' ||
        tag === 'textarea' ||
        tag === 'select' ||
        document.activeElement?.isContentEditable
      ) {
        return;
      }
      if (isExportOpen || isSavedDrawerOpen) return;

      e.preventDefault();
      handleGeneratePalette();
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [handleGeneratePalette, isExportOpen, isSavedDrawerOpen]);

  // Toggle Lock on a single swatch
  const handleToggleLock = (index) => {
    setSwatches((prev) =>
      prev.map((sw, idx) => {
        if (idx !== index) return sw;
        const nextLocked = !sw.locked;
        audioRef.current.playLockToggle(nextLocked);
        return { ...sw, locked: nextLocked };
      })
    );
  };

  // Update a single swatch color manually
  const handleUpdateSwatchHex = (index, newHex) => {
    const normalized = normalizeHex(newHex);
    setSwatches((prev) => {
      const next = prev.map((sw, idx) =>
        idx === index ? { ...sw, hex: normalized } : sw
      );
      if (index === 4) setContrastFg(normalized);
      if (index === 0) setContrastBg(normalized);
      return next;
    });
  };

  // Copy a single swatch HEX code
  const handleCopyHex = async (swatch, index) => {
    audioRef.current.playSwatchTap(index);
    try {
      await navigator.clipboard.writeText(swatch.hex);
    } catch {
      const ta = document.createElement('textarea');
      ta.value = swatch.hex;
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      document.body.removeChild(ta);
    }
    setCopiedSwatchKey(swatch.key);
    setTimeout(() => {
      setCopiedSwatchKey((cur) => (cur === swatch.key ? null : cur));
    }, 1400);
  };

  // Save current palette to Favorites
  const handleSavePalette = () => {
    const currentColors = swatches.map((s) => s.hex);
    const alreadyExists = savedPalettes.some(
      (p) => p.colors.join(',') === currentColors.join(',')
    );

    audioRef.current.playPipCheer();

    if (!alreadyExists) {
      const newFav = {
        id: `fav-${Date.now()}`,
        name: generateCutePaletteName(),
        harmony: harmonyStyle,
        colors: currentColors,
      };
      setSavedPalettes((prev) => [newFav, ...prev]);
    }

    setJustSavedToast(true);
    setTimeout(() => setJustSavedToast(false), 1800);
  };

  // Load a saved palette into active studio
  const handleLoadSavedPalette = (fav) => {
    audioRef.current.playGenerateCascade();
    const loaded = SWATCH_ROLES.map((role, idx) => ({
      key: role.key,
      hex: fav.colors[idx] || DEFAULT_SWATCHES[idx].hex,
      locked: false,
    }));
    setSwatches(loaded);
    setContrastFg(loaded[4].hex);
    setContrastBg(loaded[0].hex);
    if (fav.harmony) setHarmonyStyle(fav.harmony);
    setIsSavedDrawerOpen(false);
  };

  // Delete a saved palette
  const handleDeleteSavedPalette = (id) => {
    audioRef.current.playLockToggle(false);
    setSavedPalettes((prev) => prev.filter((p) => p.id !== id));
  };

  // Click Pip Mascot
  const handleClickPip = () => {
    audioRef.current.playPipCheer();
    setPipBounceKey((k) => k + 1);
    setTipIndex((idx) => (idx + 1) % PIP_DESIGNER_TIPS.length);
  };

  // Shuffle Mesh Gradient Blobs
  const handleShuffleMesh = () => {
    audioRef.current.playGenerateCascade();
    setMeshBlobs([
      { x: randRange(10, 42), y: randRange(12, 42), size: randRange(52, 74) },
      { x: randRange(58, 90), y: randRange(14, 46), size: randRange(50, 72) },
      { x: randRange(45, 85), y: randRange(56, 88), size: randRange(55, 78) },
      { x: randRange(12, 46), y: randRange(54, 86), size: randRange(48, 70) },
    ]);
  };

  const applyMeshPreset = (preset) => {
    audioRef.current.playSwatchTap(2);
    if (preset === 'aurora') {
      setMeshBlobs([
        { x: 18, y: 22, size: 62 },
        { x: 82, y: 26, size: 58 },
        { x: 52, y: 78, size: 68 },
        { x: 24, y: 75, size: 52 },
      ]);
    } else if (preset === 'orb') {
      setMeshBlobs([
        { x: 50, y: 48, size: 66 },
        { x: 36, y: 38, size: 54 },
        { x: 64, y: 58, size: 54 },
        { x: 50, y: 74, size: 48 },
      ]);
    } else if (preset === 'diagonal') {
      setMeshBlobs([
        { x: 15, y: 18, size: 65 },
        { x: 42, y: 44, size: 60 },
        { x: 68, y: 68, size: 62 },
        { x: 88, y: 86, size: 58 },
      ]);
    }
  };

  // Generated CSS string for Mesh Gradient
  const generatedMeshCss = `background-color: ${tokens.canvas};
background-image:
  radial-gradient(at ${meshBlobs[0].x}% ${meshBlobs[0].y}%, ${tokens.primary} 0px, transparent ${meshBlobs[0].size}%),
  radial-gradient(at ${meshBlobs[1].x}% ${meshBlobs[1].y}%, ${tokens.secondary} 0px, transparent ${meshBlobs[1].size}%),
  radial-gradient(at ${meshBlobs[2].x}% ${meshBlobs[2].y}%, ${tokens.primary} 0px, transparent ${meshBlobs[2].size}%),
  radial-gradient(at ${meshBlobs[3].x}% ${meshBlobs[3].y}%, ${tokens.surface} 0px, transparent ${meshBlobs[3].size}%);`;

  const handleCopyMeshCss = async () => {
    audioRef.current.playPipCheer();
    try {
      await navigator.clipboard.writeText(generatedMeshCss);
    } catch {
      const ta = document.createElement('textarea');
      ta.value = generatedMeshCss;
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      document.body.removeChild(ta);
    }
    setCopiedMeshCss(true);
    setTimeout(() => setCopiedMeshCss(false), 2000);
  };

  // WCAG 2.1 Contrast Calculations
  const contrastRatio = getContrastRatio(contrastFg, contrastBg);
  const formattedRatio = `${contrastRatio.toFixed(2)} : 1`;

  const normalTextRating =
    contrastRatio >= 7
      ? { label: 'AAA Pass', tone: 'good' }
      : contrastRatio >= 4.5
      ? { label: 'AA Pass', tone: 'good' }
      : { label: 'Low Contrast', tone: 'bad' };

  const largeTextRating =
    contrastRatio >= 4.5
      ? { label: 'AAA Pass', tone: 'good' }
      : contrastRatio >= 3.0
      ? { label: 'AA Pass', tone: 'good' }
      : { label: 'Low Contrast', tone: 'bad' };

  const uiComponentRating =
    contrastRatio >= 3.0
      ? { label: 'AA Pass', tone: 'good' }
      : { label: 'Low Contrast', tone: 'bad' };

  // Export Code Builders
  const getExportCodeString = () => {
    if (exportTab === 'css') {
      return `:root {
  /* ChromaPop Studio — Semantic UI Tokens */
  --color-canvas: ${tokens.canvas};
  --color-surface: ${tokens.surface};
  --color-primary: ${tokens.primary};
  --color-secondary: ${tokens.secondary};
  --color-ink: ${tokens.ink};

  /* Signature Mesh Gradient */
  --gradient-mesh:
    radial-gradient(at ${meshBlobs[0].x}% ${meshBlobs[0].y}%, ${tokens.primary} 0px, transparent ${meshBlobs[0].size}%),
    radial-gradient(at ${meshBlobs[1].x}% ${meshBlobs[1].y}%, ${tokens.secondary} 0px, transparent ${meshBlobs[1].size}%),
    radial-gradient(at ${meshBlobs[2].x}% ${meshBlobs[2].y}%, ${tokens.primary} 0px, transparent ${meshBlobs[2].size}%);
}`;
    }

    if (exportTab === 'tailwind') {
      return `@import "tailwindcss";

@theme {
  --color-canvas: ${tokens.canvas};
  --color-surface: ${tokens.surface};
  --color-primary: ${tokens.primary};
  --color-secondary: ${tokens.secondary};
  --color-ink: ${tokens.ink};
}`;
    }

    // JSON Design Tokens
    const jsonPayload = {
      studio: 'ChromaPop Studio',
      harmony: harmonyStyle,
      tokens: SWATCH_ROLES.reduce((acc, role, idx) => {
        const hex = swatches[idx].hex;
        const rgb = hexToRgb(hex);
        acc[role.tokenName] = {
          role: role.label,
          hex,
          rgb: `rgb(${rgb.r}, ${rgb.g}, ${rgb.b})`,
        };
        return acc;
      }, {}),
    };
    return JSON.stringify(jsonPayload, null, 2);
  };

  const handleCopyExportCode = async () => {
    audioRef.current.playPipCheer();
    const text = getExportCodeString();
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      const ta = document.createElement('textarea');
      ta.value = text;
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      document.body.removeChild(ta);
    }
    setCopiedExportCode(true);
    setTimeout(() => setCopiedExportCode(false), 2000);
  };

  const primaryReadableText = getReadableTextColor(tokens.primary);
  const secondaryReadableText = getReadableTextColor(tokens.secondary);

  const chartBars =
    previewChartRange === '7D'
      ? [46, 68, 54, 88, 74, 96, 82]
      : [62, 50, 79, 66, 92, 84, 98];
  const chartDays = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

  return (
    <div
      className="min-h-screen w-full flex flex-col bg-[#F7F5F2] text-slate-900"
      style={{
        fontFamily:
          "'Plus Jakarta Sans', 'Nunito', ui-sans-serif, system-ui, sans-serif",
      }}
    >
      {/* Embedded Fonts & Micro-Interaction Keyframes */}
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=JetBrains+Mono:wght@600;700;800&family=Plus+Jakarta+Sans:wght@500;600;700;800&display=swap');

        .font-mono-code {
          font-family: 'JetBrains Mono', ui-monospace, SFMono-Regular, monospace;
          font-variant-numeric: tabular-nums;
        }

        @keyframes pipFloat {
          0%, 100% { transform: translateY(0px); }
          50% { transform: translateY(-3px); }
        }

        @keyframes pipBounce {
          0%, 100% { transform: translateY(0px) scale(1, 1); }
          30% { transform: translateY(-10px) scale(0.95, 1.07); }
          60% { transform: translateY(0px) scale(1.08, 0.92); }
          80% { transform: translateY(-4px) scale(0.98, 1.02); }
        }

        @keyframes pipTipFade {
          0% { opacity: 0; transform: translateY(3px); }
          100% { opacity: 1; transform: translateY(0px); }
        }

        @keyframes modalPop {
          0% { opacity: 0; transform: scale(0.95) translateY(8px); }
          100% { opacity: 1; transform: scale(1) translateY(0px); }
        }

        .pip-float {
          animation: pipFloat 3s ease-in-out infinite;
        }
        .pip-bounce {
          animation: pipBounce 0.6s cubic-bezier(0.34, 1.56, 0.64, 1);
        }
        .pip-tip-fade {
          animation: pipTipFade 0.25s ease-out;
        }
        .modal-pop {
          animation: modalPop 0.2s cubic-bezier(0.34, 1.56, 0.64, 1);
        }
      `}</style>

      {/* ====================================================================
          1. TOP STUDIO HEADER
         ==================================================================== */}
      <header className="sticky top-0 z-30 bg-white/95 backdrop-blur-md border-b-2 border-slate-900 px-4 sm:px-6 py-3">
        <div className="max-w-[1400px] mx-auto flex flex-wrap items-center justify-between gap-3">
          {/* Brand Logo + Title + Badge */}
          <div className="flex items-center gap-3">
            <StudioDropletLogo
              primaryHex={tokens.primary}
              secondaryHex={tokens.secondary}
            />
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <h1 className="text-base sm:text-lg font-extrabold tracking-tight text-slate-900 leading-none">
                  ChromaPop Studio
                </h1>
                <span className="text-[11px] font-extrabold px-2.5 py-0.5 rounded-full bg-slate-100 text-slate-800 border border-slate-300">
                  UI Token & Gradient Lab
                </span>
              </div>
              <p className="text-[11px] font-semibold text-slate-500 hidden sm:block mt-0.5">
                Press{' '}
                <kbd className="font-mono-code px-1 py-0.2 bg-slate-100 border border-slate-300 rounded text-[10px]">
                  Space
                </kbd>{' '}
                to remix unlocked tokens
              </p>
            </div>
          </div>

          {/* Center: 3 Studio Mode Switcher Pills */}
          <nav
            className="flex items-center p-1 rounded-2xl bg-slate-100 border-2 border-slate-900 gap-1 overflow-x-auto max-w-full"
            aria-label="Studio Modes"
          >
            <button
              type="button"
              onClick={() => {
                audioRef.current.playSwatchTap(0);
                setStudioMode('palette');
              }}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-extrabold whitespace-nowrap transition-all active:scale-95 cursor-pointer ${
                studioMode === 'palette'
                  ? 'bg-slate-900 text-white shadow-sm'
                  : 'text-slate-700 hover:text-slate-900'
              }`}
            >
              <Palette className="w-3.5 h-3.5" />
              <span>Palette & Live UI Preview</span>
            </button>

            <button
              type="button"
              onClick={() => {
                audioRef.current.playSwatchTap(2);
                setStudioMode('mesh');
              }}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-extrabold whitespace-nowrap transition-all active:scale-95 cursor-pointer ${
                studioMode === 'mesh'
                  ? 'bg-slate-900 text-white shadow-sm'
                  : 'text-slate-700 hover:text-slate-900'
              }`}
            >
              <Layers className="w-3.5 h-3.5" />
              <span>Mesh Gradient Studio</span>
            </button>

            <button
              type="button"
              onClick={() => {
                audioRef.current.playSwatchTap(4);
                setStudioMode('contrast');
              }}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-extrabold whitespace-nowrap transition-all active:scale-95 cursor-pointer ${
                studioMode === 'contrast'
                  ? 'bg-slate-900 text-white shadow-sm'
                  : 'text-slate-700 hover:text-slate-900'
              }`}
            >
              <Eye className="w-3.5 h-3.5" />
              <span>WCAG Contrast Checker</span>
            </button>
          </nav>

          {/* Right: Sound Toggle + Saved Drawer + Export CSS/Tailwind */}
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => {
                const next = !isMuted;
                setIsMuted(next);
                if (!next) {
                  setTimeout(() => audioRef.current.playSwatchTap(2), 20);
                }
              }}
              className="p-2 rounded-2xl bg-slate-100 hover:bg-slate-200 border-2 border-slate-900 transition-transform active:scale-95 cursor-pointer"
              aria-label={
                isMuted ? 'Unmute sound effects' : 'Mute sound effects'
              }
              title={isMuted ? 'Unmute sound effects' : 'Mute sound effects'}
            >
              {isMuted ? (
                <VolumeX className="w-4 h-4 text-rose-500" />
              ) : (
                <Volume2 className="w-4 h-4 text-slate-900" />
              )}
            </button>

            <button
              type="button"
              onClick={() => {
                audioRef.current.playSwatchTap(1);
                setIsSavedDrawerOpen(true);
              }}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-2xl bg-white hover:bg-slate-50 border-2 border-slate-900 shadow-[0_2px_0_#0f172a] text-xs font-extrabold transition-transform active:scale-95 cursor-pointer"
            >
              <Bookmark className="w-3.5 h-3.5 text-rose-500 fill-rose-500" />
              <span>Saved</span>
              <span className="font-mono-code px-1.5 py-0.2 rounded-full bg-slate-900 text-white text-[10px]">
                {savedPalettes.length}
              </span>
            </button>

            <button
              type="button"
              onClick={() => {
                audioRef.current.playPipCheer();
                setIsExportOpen(true);
              }}
              style={{
                backgroundColor: tokens.primary,
                color: primaryReadableText,
              }}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-2xl border-2 border-slate-900 shadow-[0_3px_0_#0f172a] text-xs sm:text-sm font-extrabold transition-all hover:brightness-105 active:scale-95 cursor-pointer"
            >
              <Code className="w-4 h-4" />
              <span>Export CSS / Tailwind</span>
            </button>
          </div>
        </div>
      </header>

      {/* ====================================================================
          2. STUDIO TOOLBAR & CUTE "PIP" COLOR DROP COMPANION
         ==================================================================== */}
      <div className="max-w-[1400px] w-full mx-auto px-4 sm:px-6 pt-5 pb-2">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          {/* Harmony Style Pills + Generate Palette CTA */}
          <div className="flex flex-wrap items-center gap-2">
            <div className="flex flex-wrap items-center gap-1.5 bg-white p-1.5 rounded-2xl border-2 border-slate-900 shadow-[0_3px_0_#0f172a]">
              {HARMONY_STYLES.map((style) => {
                const active = harmonyStyle === style.id;
                return (
                  <button
                    key={style.id}
                    type="button"
                    onClick={() => {
                      setHarmonyStyle(style.id);
                      handleGeneratePalette(style.id);
                    }}
                    className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-extrabold transition-all active:scale-95 cursor-pointer ${
                      active
                        ? 'bg-slate-900 text-white'
                        : 'text-slate-700 hover:bg-slate-100'
                    }`}
                  >
                    <span>{style.emoji}</span>
                    <span>{style.name}</span>
                  </button>
                );
              })}
            </div>

            <button
              type="button"
              onClick={() => handleGeneratePalette()}
              style={{
                backgroundColor: tokens.primary,
                color: primaryReadableText,
              }}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-2xl border-2 border-slate-900 shadow-[0_4px_0_#0f172a] text-xs sm:text-sm font-black transition-all hover:brightness-105 active:translate-y-0.5 active:shadow-[0_2px_0_#0f172a] cursor-pointer"
            >
              <Sparkles className="w-4 h-4" />
              <span>Generate Palette (Space)</span>
            </button>
          </div>

          {/* Cute Animated SVG Companion ("Pip" the Color Drop) */}
          <PipColorDropCompanion
            colors={tokens}
            tipText={PIP_DESIGNER_TIPS[tipIndex]}
            bounceKey={pipBounceKey}
            onClickPip={handleClickPip}
          />
        </div>
      </div>

      {/* ====================================================================
          3. MAIN STUDIO CONTENT BY MODE
         ==================================================================== */}
      <main className="flex-1 max-w-[1400px] w-full mx-auto px-4 sm:px-6 py-4 pb-12">
        {/* ==================================================================
            MODE 1: INTERACTIVE 5-SWATCH PALETTE & LIVE UI TOKEN PREVIEW
           ================================================================== */}
        {studioMode === 'palette' && (
          <div className="flex flex-col gap-7">
            {/* 5 TALL INTERACTIVE SEMANTIC COLOR SWATCH CARDS */}
            <section
              aria-label="5 Semantic UI Color Swatches"
              className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4"
            >
              {SWATCH_ROLES.map((role, idx) => {
                const swatch = swatches[idx];
                const textColor = getReadableTextColor(swatch.hex);
                const rgb = hexToRgb(swatch.hex);
                const isCopied = copiedSwatchKey === swatch.key;

                return (
                  <div
                    key={role.key}
                    style={{
                      backgroundColor: swatch.hex,
                      color: textColor,
                    }}
                    className="rounded-3xl p-4 sm:p-5 border-2 border-slate-900 shadow-[0_5px_0_#0f172a] flex flex-col justify-between min-h-[250px] sm:min-h-[290px] transition-colors duration-200 relative group"
                  >
                    {/* Top Row: Semantic Role Index & Lock Toggle */}
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <span
                          className="font-mono-code text-[11px] font-extrabold px-2 py-0.5 rounded-full inline-block mb-1"
                          style={{
                            backgroundColor:
                              textColor === '#FFFFFF'
                                ? 'rgba(255,255,255,0.18)'
                                : 'rgba(15,23,42,0.1)',
                          }}
                        >
                          {role.index} • {role.shortLabel}
                        </span>
                        <h2 className="text-sm sm:text-base font-black leading-tight">
                          {role.label}
                        </h2>
                        <p className="text-[11px] font-semibold opacity-80 mt-0.5">
                          {role.hint}
                        </p>
                      </div>

                      <button
                        type="button"
                        onClick={() => handleToggleLock(idx)}
                        className="p-2 rounded-xl transition-transform active:scale-90 cursor-pointer shrink-0"
                        style={{
                          backgroundColor: swatch.locked
                            ? textColor
                            : textColor === '#FFFFFF'
                            ? 'rgba(255,255,255,0.18)'
                            : 'rgba(15,23,42,0.1)',
                          color: swatch.locked ? swatch.hex : textColor,
                        }}
                        aria-label={
                          swatch.locked
                            ? `Unlock ${role.label}`
                            : `Lock ${role.label}`
                        }
                        title={
                          swatch.locked
                            ? 'Locked (preserved when remixing)'
                            : 'Click to lock swatch'
                        }
                      >
                        {swatch.locked ? (
                          <Lock className="w-4 h-4 stroke-[2.5]" />
                        ) : (
                          <Unlock className="w-4 h-4" />
                        )}
                      </button>
                    </div>

                    {/* Center Click-to-Copy Hex Readout */}
                    <div className="my-4">
                      <button
                        type="button"
                        onClick={() => handleCopyHex(swatch, idx)}
                        className="text-left group/hex focus:outline-none cursor-pointer"
                        title="Click to copy HEX code"
                      >
                        <div className="flex items-center gap-2">
                          <span className="font-mono-code text-xl sm:text-2xl font-extrabold tracking-tight">
                            {swatch.hex}
                          </span>
                          <Copy className="w-4 h-4 opacity-70 group-hover/hex:opacity-100 transition-opacity" />
                        </div>
                        <div className="font-mono-code text-[11px] font-bold opacity-80 mt-0.5">
                          rgb({rgb.r}, {rgb.g}, {rgb.b})
                        </div>
                      </button>

                      {isCopied && (
                        <div
                          className="modal-pop mt-2 inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-black"
                          style={{
                            backgroundColor: textColor,
                            color: swatch.hex,
                          }}
                        >
                          <Check className="w-3 h-3 stroke-[3]" />
                          <span>Copied!</span>
                        </div>
                      )}
                    </div>

                    {/* Bottom Fine-Tune Controls: Native Color Picker + Lightness/Saturation Nudges */}
                    <div
                      className="pt-3 border-t flex items-center justify-between gap-1.5"
                      style={{
                        borderColor:
                          textColor === '#FFFFFF'
                            ? 'rgba(255,255,255,0.22)'
                            : 'rgba(15,23,42,0.16)',
                      }}
                    >
                      {/* Native Color Picker Trigger */}
                      <label
                        className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl text-[11px] font-extrabold cursor-pointer transition-transform active:scale-95"
                        style={{
                          backgroundColor:
                            textColor === '#FFFFFF'
                              ? 'rgba(255,255,255,0.18)'
                              : 'rgba(15,23,42,0.1)',
                        }}
                        title="Open custom color picker"
                      >
                        <Droplet className="w-3.5 h-3.5" />
                        <span>Pick</span>
                        <input
                          type="color"
                          value={swatch.hex}
                          onChange={(e) =>
                            handleUpdateSwatchHex(idx, e.target.value)
                          }
                          className="sr-only"
                          aria-label={`Custom color picker for ${role.label}`}
                        />
                      </label>

                      {/* Lightness & Saturation Nudge Buttons */}
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => {
                            audioRef.current.playSwatchTap(idx);
                            handleUpdateSwatchHex(
                              idx,
                              nudgeHexHsl(swatch.hex, -6, 0)
                            );
                          }}
                          className="px-2 py-1 rounded-lg text-[10px] font-mono-code font-extrabold transition-transform active:scale-90 cursor-pointer"
                          style={{
                            backgroundColor:
                              textColor === '#FFFFFF'
                                ? 'rgba(255,255,255,0.18)'
                                : 'rgba(15,23,42,0.1)',
                          }}
                          title="Darker (-Lightness)"
                        >
                          -L
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            audioRef.current.playSwatchTap(idx);
                            handleUpdateSwatchHex(
                              idx,
                              nudgeHexHsl(swatch.hex, 6, 0)
                            );
                          }}
                          className="px-2 py-1 rounded-lg text-[10px] font-mono-code font-extrabold transition-transform active:scale-90 cursor-pointer"
                          style={{
                            backgroundColor:
                              textColor === '#FFFFFF'
                                ? 'rgba(255,255,255,0.18)'
                                : 'rgba(15,23,42,0.1)',
                          }}
                          title="Lighter (+Lightness)"
                        >
                          +L
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            audioRef.current.playSwatchTap(idx);
                            handleUpdateSwatchHex(
                              idx,
                              nudgeHexHsl(swatch.hex, 0, -10)
                            );
                          }}
                          className="px-2 py-1 rounded-lg text-[10px] font-mono-code font-extrabold transition-transform active:scale-90 cursor-pointer"
                          style={{
                            backgroundColor:
                              textColor === '#FFFFFF'
                                ? 'rgba(255,255,255,0.18)'
                                : 'rgba(15,23,42,0.1)',
                          }}
                          title="Softer (-Saturation)"
                        >
                          -S
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            audioRef.current.playSwatchTap(idx);
                            handleUpdateSwatchHex(
                              idx,
                              nudgeHexHsl(swatch.hex, 0, 10)
                            );
                          }}
                          className="px-2 py-1 rounded-lg text-[10px] font-mono-code font-extrabold transition-transform active:scale-90 cursor-pointer"
                          style={{
                            backgroundColor:
                              textColor === '#FFFFFF'
                                ? 'rgba(255,255,255,0.18)'
                                : 'rgba(15,23,42,0.1)',
                          }}
                          title="More Vibrant (+Saturation)"
                        >
                          +S
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </section>

            {/* LIVE REAL-TIME UI PREVIEW STAGE */}
            <section
              className="rounded-[32px] p-5 sm:p-8 border-2 border-slate-900 shadow-[0_6px_0_#0f172a] transition-colors duration-300"
              style={{
                backgroundColor: tokens.canvas,
                color: tokens.ink,
              }}
            >
              {/* Preview Stage Header Bar */}
              <div className="flex flex-wrap items-center justify-between gap-3 mb-6">
                <div>
                  <div className="flex items-center gap-2">
                    <span
                      className="text-[11px] font-black uppercase tracking-wider px-2.5 py-0.5 rounded-full"
                      style={{
                        backgroundColor: tokens.secondary,
                        color: secondaryReadableText,
                      }}
                    >
                      Live UI Token Preview
                    </span>
                    <span className="text-xs font-bold opacity-75">
                      Real-time preview rendered with your 5 active tokens
                    </span>
                  </div>
                  <h2 className="text-lg sm:text-xl font-black tracking-tight mt-1">
                    Interactive Component Showcase
                  </h2>
                </div>

                {/* Save Palette Heart Button */}
                <button
                  type="button"
                  onClick={handleSavePalette}
                  style={{
                    backgroundColor: tokens.surface,
                    color: tokens.ink,
                    borderColor: tokens.ink,
                  }}
                  className="inline-flex items-center gap-2 px-4 py-2.5 rounded-2xl border-2 text-xs sm:text-sm font-black shadow-sm transition-transform active:scale-95 cursor-pointer"
                >
                  <Heart
                    className="w-4 h-4 transition-transform"
                    style={{
                      color: tokens.primary,
                      fill: justSavedToast ? tokens.primary : 'none',
                    }}
                  />
                  <span>
                    {justSavedToast ? 'Saved to Favorites!' : 'Save Palette'}
                  </span>
                </button>
              </div>

              {/* TWO SIDE-BY-SIDE LIVE MOCKUPS USING ALL 5 TOKENS */}
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
                {/* 1. LIVE SAAS ANALYTICS MINI-DASHBOARD CARD (7 cols) */}
                <div
                  className="lg:col-span-7 rounded-3xl p-5 sm:p-6 border-2 flex flex-col justify-between gap-5 transition-colors duration-300"
                  style={{
                    backgroundColor: tokens.surface,
                    color: tokens.ink,
                    borderColor: `${tokens.ink}26`,
                  }}
                >
                  {/* Card Top Bar */}
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="flex items-center gap-2.5">
                      <div
                        className="w-9 h-9 rounded-2xl flex items-center justify-center font-black text-sm"
                        style={{
                          backgroundColor: tokens.primary,
                          color: primaryReadableText,
                        }}
                      >
                        <TrendingUp className="w-4 h-4" />
                      </div>
                      <div>
                        <h3 className="text-sm sm:text-base font-black leading-none">
                          Creator Studio Pulse
                        </h3>
                        <p className="text-xs font-semibold opacity-70 mt-0.5">
                          Live SaaS analytics component preview
                        </p>
                      </div>
                    </div>

                    {/* Interactive Range Switcher + Bell */}
                    <div className="flex items-center gap-2">
                      <div
                        className="flex items-center p-1 rounded-xl"
                        style={{ backgroundColor: tokens.canvas }}
                      >
                        {['7D', '30D'].map((range) => {
                          const active = previewChartRange === range;
                          return (
                            <button
                              key={range}
                              type="button"
                              onClick={() => {
                                audioRef.current.playSwatchTap(2);
                                setPreviewChartRange(range);
                              }}
                              style={{
                                backgroundColor: active
                                  ? tokens.primary
                                  : 'transparent',
                                color: active
                                  ? primaryReadableText
                                  : tokens.ink,
                              }}
                              className="px-2.5 py-1 rounded-lg text-xs font-extrabold transition-all cursor-pointer"
                            >
                              {range}
                            </button>
                          );
                        })}
                      </div>

                      <button
                        type="button"
                        onClick={() => audioRef.current.playSwatchTap(3)}
                        style={{
                          backgroundColor: tokens.canvas,
                          color: tokens.ink,
                        }}
                        className="p-2 rounded-xl relative cursor-pointer"
                        aria-label="Preview notifications"
                      >
                        <Bell className="w-4 h-4" />
                        <span
                          className="w-2 h-2 rounded-full absolute top-1.5 right-1.5"
                          style={{ backgroundColor: tokens.secondary }}
                        />
                      </button>
                    </div>
                  </div>

                  {/* KPI Metric Row */}
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <div
                      className="rounded-2xl p-3.5"
                      style={{ backgroundColor: tokens.canvas }}
                    >
                      <div className="text-[11px] font-bold opacity-70">
                        Active Subscribers
                      </div>
                      <div className="flex items-baseline justify-between gap-2 mt-1">
                        <span className="font-mono-code text-xl font-black">
                          {previewChartRange === '7D' ? '14,820' : '58,490'}
                        </span>
                        <span
                          className="text-[10px] font-extrabold px-2 py-0.5 rounded-full"
                          style={{
                            backgroundColor: tokens.secondary,
                            color: secondaryReadableText,
                          }}
                        >
                          +18.4%
                        </span>
                      </div>
                    </div>

                    <div
                      className="rounded-2xl p-3.5"
                      style={{ backgroundColor: tokens.canvas }}
                    >
                      <div className="text-[11px] font-bold opacity-70">
                        Engagement Rate
                      </div>
                      <div className="flex items-baseline justify-between gap-2 mt-1">
                        <span className="font-mono-code text-xl font-black">
                          94.2%
                        </span>
                        <span
                          className="text-[10px] font-extrabold px-2 py-0.5 rounded-full"
                          style={{
                            backgroundColor: tokens.primary,
                            color: primaryReadableText,
                          }}
                        >
                          Top 2%
                        </span>
                      </div>
                    </div>

                    <div
                      className="rounded-2xl p-3.5"
                      style={{ backgroundColor: tokens.canvas }}
                    >
                      <div className="text-[11px] font-bold opacity-70">
                        Theme Packs Sold
                      </div>
                      <div className="flex items-baseline justify-between gap-2 mt-1">
                        <span className="font-mono-code text-xl font-black">
                          {previewChartRange === '7D' ? '1,294' : '4,910'}
                        </span>
                        <span
                          className="text-[10px] font-extrabold px-2 py-0.5 rounded-full"
                          style={{
                            backgroundColor: tokens.secondary,
                            color: secondaryReadableText,
                          }}
                        >
                          +9.1%
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Interactive Bar Chart */}
                  <div
                    className="rounded-2xl p-4"
                    style={{ backgroundColor: tokens.canvas }}
                  >
                    <div className="flex items-center justify-between text-xs font-bold mb-3">
                      <span>Weekly Studio Activity</span>
                      <span className="opacity-70">Tap bars to chime</span>
                    </div>
                    <div className="h-28 flex items-end justify-between gap-2 sm:gap-3 pt-2">
                      {chartBars.map((val, i) => {
                        const isHighlight = i === 3 || i === 5;
                        return (
                          <button
                            key={chartDays[i]}
                            type="button"
                            onClick={() => audioRef.current.playSwatchTap(i)}
                            className="flex-1 h-full flex flex-col items-center justify-end gap-1.5 group cursor-pointer focus:outline-none"
                          >
                            <div
                              style={{
                                height: `${val}%`,
                                backgroundColor: isHighlight
                                  ? tokens.secondary
                                  : tokens.primary,
                              }}
                              className="w-full rounded-t-xl transition-all duration-300 group-hover:opacity-85"
                            />
                            <span className="font-mono-code text-[10px] font-bold opacity-75">
                              {chartDays[i]}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Bottom Interactive Search Input + Primary CTA */}
                  <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5">
                    <div
                      className="flex-1 flex items-center gap-2 px-3.5 py-2 rounded-2xl border"
                      style={{
                        backgroundColor: tokens.canvas,
                        borderColor: `${tokens.ink}26`,
                      }}
                    >
                      <Search className="w-4 h-4 opacity-60 shrink-0" />
                      <input
                        type="text"
                        value={previewSearch}
                        onChange={(e) => setPreviewSearch(e.target.value)}
                        placeholder="Test input placeholder & text legibility..."
                        className="w-full bg-transparent text-xs font-bold outline-none"
                        style={{ color: tokens.ink }}
                      />
                    </div>
                    <button
                      type="button"
                      onClick={() => audioRef.current.playGenerateCascade()}
                      style={{
                        backgroundColor: tokens.primary,
                        color: primaryReadableText,
                      }}
                      className="px-4 py-2.5 rounded-2xl text-xs font-extrabold inline-flex items-center justify-center gap-1.5 transition-transform active:scale-95 cursor-pointer shrink-0"
                    >
                      <Send className="w-3.5 h-3.5" />
                      <span>Publish Report</span>
                    </button>
                  </div>
                </div>

                {/* 2. CUTE MOBILE CREATOR PROFILE CARD (5 cols) */}
                <div
                  className="lg:col-span-5 rounded-3xl overflow-hidden border-2 flex flex-col justify-between transition-colors duration-300"
                  style={{
                    backgroundColor: tokens.surface,
                    color: tokens.ink,
                    borderColor: `${tokens.ink}26`,
                  }}
                >
                  <div>
                    {/* Gradient Cover Banner */}
                    <div
                      className="h-28 relative p-4 flex justify-end items-start"
                      style={{
                        background: `linear-gradient(125deg, ${tokens.primary} 0%, ${tokens.secondary} 100%)`,
                      }}
                    >
                      <span
                        className="text-[11px] font-black px-2.5 py-1 rounded-full"
                        style={{
                          backgroundColor: tokens.surface,
                          color: tokens.ink,
                        }}
                      >
                        ✨ Pro Designer
                      </span>
                    </div>

                    {/* Profile Body */}
                    <div className="px-5 pb-5 -mt-10 relative">
                      {/* Cute Custom SVG Avatar Badge */}
                      <div
                        className="w-20 h-20 rounded-3xl border-4 flex items-center justify-center shadow-sm"
                        style={{
                          backgroundColor: tokens.canvas,
                          borderColor: tokens.surface,
                        }}
                      >
                        <svg viewBox="0 0 60 60" className="w-14 h-14">
                          <circle
                            cx="18"
                            cy="18"
                            r="7"
                            fill={tokens.secondary}
                          />
                          <circle
                            cx="42"
                            cy="18"
                            r="7"
                            fill={tokens.secondary}
                          />
                          <circle cx="30" cy="33" r="18" fill={tokens.primary} />
                          <circle
                            cx="24"
                            cy="31"
                            r="2.2"
                            fill={primaryReadableText}
                          />
                          <circle
                            cx="36"
                            cy="31"
                            r="2.2"
                            fill={primaryReadableText}
                          />
                          <path
                            d="M 26 36 Q 30 40 34 36"
                            fill="none"
                            stroke={primaryReadableText}
                            strokeWidth="2.2"
                            strokeLinecap="round"
                          />
                        </svg>
                      </div>

                      <div className="mt-3">
                        <div className="flex items-center justify-between gap-2">
                          <div>
                            <h3 className="text-base font-black leading-tight">
                              Mina Kurosawa
                            </h3>
                            <p className="font-mono-code text-xs font-bold opacity-70">
                              @mina.ui • Tokyo & Kyoto
                            </p>
                          </div>
                          <div className="flex items-center gap-1 text-xs font-extrabold">
                            <Star
                              className="w-4 h-4"
                              style={{
                                color: tokens.secondary,
                                fill: tokens.secondary,
                              }}
                            />
                            <span>4.9</span>
                          </div>
                        </div>

                        <p className="text-xs font-semibold opacity-80 leading-relaxed mt-2.5">
                          Crafting tactile design systems, cozy
                          micro-interactions, and accessible pastel interfaces.
                        </p>

                        {/* Tag Pills */}
                        <div className="flex flex-wrap gap-1.5 mt-3">
                          {['Design Systems', 'WCAG AAA', 'Illustration'].map(
                            (tag, tIdx) => (
                              <span
                                key={tag}
                                className="text-[11px] font-extrabold px-2.5 py-1 rounded-xl"
                                style={{
                                  backgroundColor:
                                    tIdx === 1
                                      ? tokens.secondary
                                      : tokens.canvas,
                                  color:
                                    tIdx === 1
                                      ? secondaryReadableText
                                      : tokens.ink,
                                }}
                              >
                                {tag}
                              </span>
                            )
                          )}
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Card Footer Action Buttons */}
                  <div
                    className="px-5 py-4 border-t flex items-center gap-2.5"
                    style={{ borderColor: `${tokens.ink}1A` }}
                  >
                    <button
                      type="button"
                      onClick={() => {
                        audioRef.current.playLockToggle(!previewFollowing);
                        setPreviewFollowing((f) => !f);
                      }}
                      style={{
                        backgroundColor: previewFollowing
                          ? tokens.canvas
                          : tokens.primary,
                        color: previewFollowing
                          ? tokens.ink
                          : primaryReadableText,
                      }}
                      className="flex-1 py-2.5 px-4 rounded-2xl text-xs font-black transition-all active:scale-95 cursor-pointer"
                    >
                      {previewFollowing ? 'Following ✓' : 'Follow Creator'}
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        audioRef.current.playPipCheer();
                        setPreviewCheerCount((c) => c + 1);
                      }}
                      style={{
                        backgroundColor: tokens.secondary,
                        color: secondaryReadableText,
                      }}
                      className="py-2.5 px-3.5 rounded-2xl text-xs font-black inline-flex items-center gap-1.5 transition-transform active:scale-95 cursor-pointer"
                    >
                      <Heart className="w-3.5 h-3.5 fill-current" />
                      <span className="font-mono-code">
                        {previewCheerCount}
                      </span>
                    </button>
                  </div>
                </div>
              </div>
            </section>
          </div>
        )}

        {/* ==================================================================
            MODE 2: INTERACTIVE MESH GRADIENT STUDIO
           ================================================================== */}
        {studioMode === 'mesh' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            {/* Left 8 Cols: Live HD Mesh Gradient Canvas */}
            <div className="lg:col-span-8">
              <div className="relative rounded-[32px] border-2 border-slate-900 shadow-[0_6px_0_#0f172a] overflow-hidden min-h-[420px] sm:min-h-[500px] flex items-center justify-center p-6 sm:p-10">
                {/* Base Canvas Layer */}
                <div
                  className="absolute inset-0 transition-colors duration-500"
                  style={{ backgroundColor: tokens.canvas }}
                />

                {/* Multi-Layered Blurred Organic Mesh Blobs */}
                <div
                  className="absolute inset-0 transition-all duration-500"
                  style={{ filter: `blur(${meshBlur}px)` }}
                >
                  <div
                    className="absolute rounded-full transition-all duration-500"
                    style={{
                      left: `${meshBlobs[0].x}%`,
                      top: `${meshBlobs[0].y}%`,
                      width: `${meshBlobs[0].size}%`,
                      height: `${meshBlobs[0].size}%`,
                      transform: 'translate(-50%, -50%)',
                      backgroundColor: tokens.primary,
                      opacity: 0.9,
                    }}
                  />
                  <div
                    className="absolute rounded-full transition-all duration-500"
                    style={{
                      left: `${meshBlobs[1].x}%`,
                      top: `${meshBlobs[1].y}%`,
                      width: `${meshBlobs[1].size}%`,
                      height: `${meshBlobs[1].size}%`,
                      transform: 'translate(-50%, -50%)',
                      backgroundColor: tokens.secondary,
                      opacity: 0.9,
                    }}
                  />
                  <div
                    className="absolute rounded-full transition-all duration-500"
                    style={{
                      left: `${meshBlobs[2].x}%`,
                      top: `${meshBlobs[2].y}%`,
                      width: `${meshBlobs[2].size}%`,
                      height: `${meshBlobs[2].size}%`,
                      transform: 'translate(-50%, -50%)',
                      backgroundColor: tokens.primary,
                      opacity: 0.78,
                    }}
                  />
                  <div
                    className="absolute rounded-full transition-all duration-500"
                    style={{
                      left: `${meshBlobs[3].x}%`,
                      top: `${meshBlobs[3].y}%`,
                      width: `${meshBlobs[3].size}%`,
                      height: `${meshBlobs[3].size}%`,
                      transform: 'translate(-50%, -50%)',
                      backgroundColor: tokens.surface,
                      opacity: 0.85,
                    }}
                  />
                </div>

                {/* Procedural SVG Film Grain / Noise Overlay */}
                {meshGrain && (
                  <svg
                    className="pointer-events-none absolute inset-0 w-full h-full opacity-25 mix-blend-overlay"
                    aria-hidden="true"
                  >
                    <filter id="chromaMeshNoise">
                      <feTurbulence
                        type="fractalNoise"
                        baseFrequency="0.82"
                        numOctaves="3"
                        stitchTiles="stitch"
                      />
                    </filter>
                    <rect
                      width="100%"
                      height="100%"
                      filter="url(#chromaMeshNoise)"
                    />
                  </svg>
                )}

                {/* Optional Glassmorphic Hero Card Overlay */}
                {meshGlassOverlay && (
                  <div className="modal-pop relative z-10 max-w-md w-full rounded-3xl p-6 sm:p-7 bg-white/75 backdrop-blur-xl border-2 border-white/90 shadow-xl text-slate-900 text-center">
                    <span
                      className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-black mb-3"
                      style={{
                        backgroundColor: tokens.primary,
                        color: primaryReadableText,
                      }}
                    >
                      <Sparkles className="w-3.5 h-3.5" />
                      <span>Mesh Hero Preview</span>
                    </span>
                    <h2 className="text-xl sm:text-2xl font-black tracking-tight">
                      Dreamy Glassmorphic Surfaces
                    </h2>
                    <p className="text-xs sm:text-sm font-semibold text-slate-700 mt-2 leading-relaxed">
                      Layered radial gradients synthesized directly from your
                      active palette tokens.
                    </p>
                    <div className="mt-5 flex items-center justify-center gap-2.5">
                      <button
                        type="button"
                        onClick={handleShuffleMesh}
                        style={{
                          backgroundColor: tokens.primary,
                          color: primaryReadableText,
                        }}
                        className="px-4 py-2 rounded-2xl text-xs font-black border-2 border-slate-900 shadow-[0_2px_0_#0f172a] transition-transform active:scale-95 cursor-pointer"
                      >
                        Shuffle Mesh
                      </button>
                      <button
                        type="button"
                        onClick={handleCopyMeshCss}
                        className="px-4 py-2 rounded-2xl text-xs font-black bg-white border-2 border-slate-900 shadow-[0_2px_0_#0f172a] transition-transform active:scale-95 cursor-pointer"
                      >
                        {copiedMeshCss ? 'Copied CSS!' : 'Copy CSS'}
                      </button>
                    </div>
                  </div>
                )}
              </div>
            </div>

            {/* Right 4 Cols: Mesh Gradient Controls */}
            <div className="lg:col-span-4 bg-white rounded-3xl p-5 sm:p-6 border-2 border-slate-900 shadow-[0_5px_0_#0f172a] flex flex-col gap-5">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Sliders className="w-4 h-4 text-slate-900" />
                  <h2 className="text-base font-black">Mesh Controls</h2>
                </div>
                <button
                  type="button"
                  onClick={handleShuffleMesh}
                  style={{
                    backgroundColor: tokens.primary,
                    color: primaryReadableText,
                  }}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border-2 border-slate-900 text-xs font-extrabold transition-transform active:scale-95 cursor-pointer"
                >
                  <Shuffle className="w-3.5 h-3.5" />
                  <span>Shuffle Mesh</span>
                </button>
              </div>

              {/* Blob Composition Presets */}
              <div>
                <label className="block text-xs font-extrabold text-slate-700 mb-2">
                  Composition Layout
                </label>
                <div className="grid grid-cols-3 gap-2">
                  {[
                    { id: 'aurora', label: 'Aurora' },
                    { id: 'orb', label: 'Center Orb' },
                    { id: 'diagonal', label: 'Diagonal' },
                  ].map((p) => (
                    <button
                      key={p.id}
                      type="button"
                      onClick={() => applyMeshPreset(p.id)}
                      className="py-2 px-2 rounded-xl text-xs font-extrabold bg-slate-100 hover:bg-slate-200 border-2 border-slate-900 transition-transform active:scale-95 cursor-pointer"
                    >
                      {p.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Blur Softness Slider */}
              <div>
                <div className="flex items-center justify-between text-xs font-extrabold mb-1.5">
                  <span>Blur Softness</span>
                  <span className="font-mono-code">{meshBlur}px</span>
                </div>
                <input
                  type="range"
                  min="20"
                  max="110"
                  value={meshBlur}
                  onChange={(e) => setMeshBlur(Number(e.target.value))}
                  className="w-full accent-slate-900 cursor-pointer"
                />
              </div>

              {/* Toggles: Grain Texture & Glass Overlay */}
              <div className="space-y-2.5">
                <button
                  type="button"
                  onClick={() => {
                    audioRef.current.playSwatchTap(1);
                    setMeshGrain((g) => !g);
                  }}
                  className="w-full flex items-center justify-between px-3.5 py-2.5 rounded-2xl bg-slate-50 border-2 border-slate-900 text-xs font-extrabold cursor-pointer"
                >
                  <span>Subtle Film Grain Texture</span>
                  <span
                    className={`px-2 py-0.5 rounded-full text-[10px] font-black ${
                      meshGrain
                        ? 'bg-emerald-500 text-white'
                        : 'bg-slate-200 text-slate-600'
                    }`}
                  >
                    {meshGrain ? 'ON' : 'OFF'}
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    audioRef.current.playSwatchTap(2);
                    setMeshGlassOverlay((v) => !v);
                  }}
                  className="w-full flex items-center justify-between px-3.5 py-2.5 rounded-2xl bg-slate-50 border-2 border-slate-900 text-xs font-extrabold cursor-pointer"
                >
                  <span>Glassmorphic Hero Card</span>
                  <span
                    className={`px-2 py-0.5 rounded-full text-[10px] font-black ${
                      meshGlassOverlay
                        ? 'bg-emerald-500 text-white'
                        : 'bg-slate-200 text-slate-600'
                    }`}
                  >
                    {meshGlassOverlay ? 'ON' : 'OFF'}
                  </span>
                </button>
              </div>

              {/* Copy CSS Background Button */}
              <button
                type="button"
                onClick={handleCopyMeshCss}
                style={{
                  backgroundColor: copiedMeshCss ? '#10B981' : tokens.primary,
                  color: copiedMeshCss ? '#FFFFFF' : primaryReadableText,
                }}
                className="w-full py-3 px-4 rounded-2xl border-2 border-slate-900 shadow-[0_3px_0_#0f172a] text-xs sm:text-sm font-black inline-flex items-center justify-center gap-2 transition-all active:scale-95 cursor-pointer"
              >
                {copiedMeshCss ? (
                  <>
                    <Check className="w-4 h-4 stroke-[2.8]" />
                    <span>Copied CSS Background!</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-4 h-4" />
                    <span>Copy CSS Background</span>
                  </>
                )}
              </button>
            </div>
          </div>
        )}

        {/* ==================================================================
            MODE 3: LIVE WCAG READABILITY & CONTRAST CHECKER
           ================================================================== */}
        {studioMode === 'contrast' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
            {/* Left 5 Cols: Foreground & Background Pickers + Ratio Score */}
            <div className="lg:col-span-5 bg-white rounded-3xl p-5 sm:p-6 border-2 border-slate-900 shadow-[0_5px_0_#0f172a] flex flex-col justify-between gap-5">
              <div>
                <div className="flex items-center justify-between gap-2 mb-4">
                  <div className="flex items-center gap-2">
                    <Eye className="w-4 h-4 text-slate-900" />
                    <h2 className="text-base font-black">
                      WCAG 2.1 Contrast Lab
                    </h2>
                  </div>

                  <button
                    type="button"
                    onClick={() => {
                      audioRef.current.playSwatchTap(3);
                      const prevFg = contrastFg;
                      setContrastFg(contrastBg);
                      setContrastBg(prevFg);
                    }}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 border-2 border-slate-900 text-xs font-extrabold transition-transform active:scale-95 cursor-pointer"
                  >
                    <ArrowLeftRight className="w-3.5 h-3.5" />
                    <span>Swap</span>
                  </button>
                </div>

                {/* Quick Palette Pair Presets */}
                <div className="mb-4">
                  <div className="text-[11px] font-extrabold text-slate-500 uppercase tracking-wider mb-2">
                    Quick Test From Active Palette
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {[
                      {
                        label: 'Ink on Canvas',
                        fg: tokens.ink,
                        bg: tokens.canvas,
                      },
                      {
                        label: 'Ink on Surface',
                        fg: tokens.ink,
                        bg: tokens.surface,
                      },
                      {
                        label: 'White on Primary',
                        fg: '#FFFFFF',
                        bg: tokens.primary,
                      },
                      {
                        label: 'Ink on Secondary',
                        fg: tokens.ink,
                        bg: tokens.secondary,
                      },
                    ].map((pair) => (
                      <button
                        key={pair.label}
                        type="button"
                        onClick={() => {
                          audioRef.current.playSwatchTap(1);
                          setContrastFg(pair.fg);
                          setContrastBg(pair.bg);
                        }}
                        className="px-2.5 py-1 rounded-xl text-[11px] font-extrabold bg-slate-100 hover:bg-slate-200 border border-slate-300 transition-transform active:scale-95 cursor-pointer"
                      >
                        {pair.label}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Foreground & Background Color Inputs */}
                <div className="grid grid-cols-2 gap-3">
                  <div className="p-3 rounded-2xl bg-slate-50 border-2 border-slate-900">
                    <label className="block text-[11px] font-extrabold text-slate-600 mb-1.5">
                      Foreground (Text)
                    </label>
                    <div className="flex items-center gap-2">
                      <input
                        type="color"
                        value={contrastFg}
                        onChange={(e) =>
                          setContrastFg(normalizeHex(e.target.value))
                        }
                        className="w-8 h-8 rounded-lg border border-slate-900 cursor-pointer shrink-0"
                        aria-label="Foreground color picker"
                      />
                      <span className="font-mono-code text-xs font-black">
                        {contrastFg}
                      </span>
                    </div>
                  </div>

                  <div className="p-3 rounded-2xl bg-slate-50 border-2 border-slate-900">
                    <label className="block text-[11px] font-extrabold text-slate-600 mb-1.5">
                      Background
                    </label>
                    <div className="flex items-center gap-2">
                      <input
                        type="color"
                        value={contrastBg}
                        onChange={(e) =>
                          setContrastBg(normalizeHex(e.target.value))
                        }
                        className="w-8 h-8 rounded-lg border border-slate-900 cursor-pointer shrink-0"
                        aria-label="Background color picker"
                      />
                      <span className="font-mono-code text-xs font-black">
                        {contrastBg}
                      </span>
                    </div>
                  </div>
                </div>
              </div>

              {/* Contrast Ratio Big Numeric Badge */}
              <div className="rounded-2xl p-4 bg-slate-900 text-white flex items-center justify-between">
                <div>
                  <div className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">
                    WCAG 2.1 Contrast Ratio
                  </div>
                  <div className="font-mono-code text-3xl sm:text-4xl font-black mt-0.5">
                    {formattedRatio}
                  </div>
                </div>

                <div
                  className={`px-3 py-1.5 rounded-xl text-xs font-black flex items-center gap-1.5 ${
                    contrastRatio >= 4.5
                      ? 'bg-emerald-500 text-slate-950'
                      : contrastRatio >= 3.0
                      ? 'bg-amber-400 text-slate-950'
                      : 'bg-rose-500 text-white'
                  }`}
                >
                  {contrastRatio >= 4.5 ? (
                    <CheckCircle2 className="w-4 h-4" />
                  ) : (
                    <AlertTriangle className="w-4 h-4" />
                  )}
                  <span>
                    {contrastRatio >= 7
                      ? 'AAA Super Crisp'
                      : contrastRatio >= 4.5
                      ? 'AA Accessible'
                      : contrastRatio >= 3.0
                      ? 'Large Text Only'
                      : 'Low Contrast'}
                  </span>
                </div>
              </div>

              {/* 3 Granular WCAG Rating Pills */}
              <div className="grid grid-cols-3 gap-2">
                {[
                  {
                    title: 'Normal Text',
                    sub: '≥ 4.5:1',
                    rating: normalTextRating,
                  },
                  {
                    title: 'Large Text',
                    sub: '≥ 3.0:1',
                    rating: largeTextRating,
                  },
                  {
                    title: 'UI Icons',
                    sub: '≥ 3.0:1',
                    rating: uiComponentRating,
                  },
                ].map((item) => (
                  <div
                    key={item.title}
                    className="p-3 rounded-2xl border-2 border-slate-900 bg-slate-50 text-center"
                  >
                    <div className="text-xs font-black">{item.title}</div>
                    <div className="font-mono-code text-[10px] font-bold text-slate-500 mb-1.5">
                      {item.sub}
                    </div>
                    <span
                      className={`inline-block px-2 py-0.5 rounded-full text-[10px] font-black ${
                        item.rating.tone === 'good'
                          ? 'bg-emerald-100 text-emerald-900 border border-emerald-400'
                          : 'bg-rose-100 text-rose-900 border border-rose-400'
                      }`}
                    >
                      {item.rating.label}
                    </span>
                  </div>
                ))}
              </div>
            </div>

            {/* Right 7 Cols: Live Typography & UI Specimen Card */}
            <div
              className="lg:col-span-7 rounded-3xl p-6 sm:p-8 border-2 border-slate-900 shadow-[0_5px_0_#0f172a] flex flex-col justify-between gap-6 transition-colors duration-200"
              style={{
                backgroundColor: contrastBg,
                color: contrastFg,
              }}
            >
              <div>
                <div className="flex items-center justify-between gap-2 mb-4">
                  <span
                    className="text-[11px] font-black uppercase tracking-wider px-3 py-1 rounded-full border"
                    style={{ borderColor: `${contrastFg}44` }}
                  >
                    Live Readability Specimen
                  </span>
                  <span className="font-mono-code text-xs font-extrabold">
                    {contrastFg} on {contrastBg}
                  </span>
                </div>

                <h3 className="text-2xl sm:text-3xl font-black tracking-tight leading-tight">
                  Accessible color harmony makes every interface joyful to read.
                </h3>

                <p className="text-sm sm:text-base font-semibold leading-relaxed mt-3 opacity-90">
                  Good typography relies on sufficient luminance contrast
                  between foreground ink and surface backgrounds. Aim for at
                  least <strong>4.5 : 1</strong> for body paragraphs and{' '}
                  <strong>7.0 : 1</strong> for effortless long-form reading.
                </p>
              </div>

              {/* Sample UI Elements in Tested Pair */}
              <div
                className="pt-5 border-t flex flex-wrap items-center justify-between gap-3"
                style={{ borderColor: `${contrastFg}26` }}
              >
                <div className="flex items-center gap-2.5">
                  <span
                    className="px-4 py-2 rounded-2xl text-xs font-black"
                    style={{
                      backgroundColor: contrastFg,
                      color: contrastBg,
                    }}
                  >
                    Primary Button
                  </span>
                  <span
                    className="px-4 py-2 rounded-2xl text-xs font-black border-2"
                    style={{
                      borderColor: contrastFg,
                      color: contrastFg,
                    }}
                  >
                    Outline Action
                  </span>
                </div>

                <span className="font-mono-code text-xs font-bold opacity-80">
                  16px Body • 28px Display
                </span>
              </div>
            </div>
          </div>
        )}
      </main>

      {/* ====================================================================
          4. SAVED PALETTES SLIDE-OVER DRAWER
         ==================================================================== */}
      {isSavedDrawerOpen && (
        <div
          className="fixed inset-0 z-50 flex justify-end bg-slate-950/45 backdrop-blur-xs"
          onClick={() => setIsSavedDrawerOpen(false)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md h-full bg-white border-l-2 border-slate-900 p-5 sm:p-6 flex flex-col justify-between overflow-y-auto"
          >
            <div>
              <div className="flex items-center justify-between gap-3 pb-4 border-b-2 border-slate-900">
                <div className="flex items-center gap-2">
                  <Bookmark className="w-5 h-5 text-rose-500 fill-rose-500" />
                  <h2 className="text-lg font-black">
                    Saved Palettes ({savedPalettes.length})
                  </h2>
                </div>

                <button
                  type="button"
                  onClick={() => setIsSavedDrawerOpen(false)}
                  className="p-2 rounded-xl bg-slate-100 hover:bg-slate-200 border-2 border-slate-900 cursor-pointer"
                  aria-label="Close saved drawer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {savedPalettes.length === 0 ? (
                <div className="py-12 text-center">
                  <p className="text-sm font-bold text-slate-600">
                    No saved palettes yet! Click &ldquo;Save Palette&rdquo; in
                    the preview stage to bookmark your favorites.
                  </p>
                </div>
              ) : (
                <div className="mt-4 space-y-3">
                  {savedPalettes.map((fav) => (
                    <div
                      key={fav.id}
                      className="rounded-2xl p-3.5 bg-slate-50 border-2 border-slate-900 shadow-[0_3px_0_#0f172a]"
                    >
                      <div className="flex items-center justify-between gap-2 mb-2.5">
                        <div>
                          <div className="text-sm font-black text-slate-900">
                            {fav.name}
                          </div>
                          <div className="font-mono-code text-[10px] font-bold text-slate-500">
                            {fav.colors.join(' • ')}
                          </div>
                        </div>

                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => handleLoadSavedPalette(fav)}
                            className="px-3 py-1.5 rounded-xl bg-slate-900 text-white text-xs font-extrabold transition-transform active:scale-95 cursor-pointer"
                          >
                            Apply
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDeleteSavedPalette(fav.id)}
                            className="p-1.5 rounded-xl bg-white hover:bg-rose-50 text-rose-600 border border-slate-300 cursor-pointer"
                            aria-label={`Delete ${fav.name}`}
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>

                      {/* 5-Color Strip */}
                      <div className="h-8 rounded-xl overflow-hidden flex border border-slate-900">
                        {fav.colors.map((hex, i) => (
                          <div
                            key={`${fav.id}-${i}`}
                            className="flex-1 h-full"
                            style={{ backgroundColor: hex }}
                            title={hex}
                          />
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <button
              type="button"
              onClick={handleSavePalette}
              style={{
                backgroundColor: tokens.primary,
                color: primaryReadableText,
              }}
              className="mt-5 w-full py-3 rounded-2xl border-2 border-slate-900 shadow-[0_3px_0_#0f172a] text-xs font-black inline-flex items-center justify-center gap-2 cursor-pointer"
            >
              <Heart className="w-4 h-4 fill-current" />
              <span>Save Current Active Palette</span>
            </button>
          </div>
        </div>
      )}

      {/* ====================================================================
          5. EXPORT CSS / TAILWIND / JSON TOKENS MODAL
         ==================================================================== */}
      {isExportOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/55 backdrop-blur-xs"
          onClick={() => setIsExportOpen(false)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="modal-pop w-full max-w-xl bg-white rounded-3xl p-6 sm:p-7 border-2 border-slate-900 shadow-[0_6px_0_#0f172a]"
          >
            <div className="flex items-start justify-between gap-3 mb-4">
              <div className="flex items-center gap-3">
                <StudioDropletLogo
                  primaryHex={tokens.primary}
                  secondaryHex={tokens.secondary}
                />
                <div>
                  <h2 className="text-lg sm:text-xl font-black tracking-tight">
                    Export Design Tokens
                  </h2>
                  <p className="text-xs font-semibold text-slate-500">
                    Production-ready tokens from your active 5-swatch palette
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setIsExportOpen(false)}
                className="p-2 rounded-2xl bg-slate-100 hover:bg-slate-200 border-2 border-slate-900 cursor-pointer"
                aria-label="Close export modal"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Format Tabs */}
            <div className="flex flex-wrap items-center gap-1.5 p-1 rounded-2xl bg-slate-100 border-2 border-slate-900 mb-4">
              {[
                { id: 'css', label: 'CSS Custom Properties (:root)' },
                { id: 'tailwind', label: 'Tailwind v4 @theme Tokens' },
                { id: 'json', label: 'JSON Design Tokens' },
              ].map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => {
                    audioRef.current.playSwatchTap(1);
                    setExportTab(tab.id);
                    setCopiedExportCode(false);
                  }}
                  className={`flex-1 py-1.5 px-2.5 rounded-xl text-[11px] sm:text-xs font-extrabold transition-all cursor-pointer ${
                    exportTab === tab.id
                      ? 'bg-slate-900 text-white'
                      : 'text-slate-700 hover:text-slate-900'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            {/* Formatted Code Block */}
            <pre className="font-mono-code text-xs leading-relaxed p-4 rounded-2xl bg-slate-950 text-emerald-300 border-2 border-slate-900 overflow-x-auto max-h-64">
              <code>{getExportCodeString()}</code>
            </pre>

            {/* Copy Code CTA */}
            <button
              type="button"
              onClick={handleCopyExportCode}
              style={{
                backgroundColor: copiedExportCode ? '#10B981' : tokens.primary,
                color: copiedExportCode ? '#FFFFFF' : primaryReadableText,
              }}
              className="mt-4 w-full py-3 px-5 rounded-2xl border-2 border-slate-900 shadow-[0_3px_0_#0f172a] text-sm font-black inline-flex items-center justify-center gap-2 transition-all active:scale-95 cursor-pointer"
            >
              {copiedExportCode ? (
                <>
                  <Check className="w-4 h-4 stroke-[2.8]" />
                  <span>Copied Code!</span>
                </>
              ) : (
                <>
                  <Copy className="w-4 h-4" />
                  <span>Copy Code</span>
                </>
              )}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}