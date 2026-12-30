import {
  createElement,
  useRef,
  useLayoutEffect,
  useSyncExternalStore,
} from "react";
import {
  THEMES_AREA,
  atom,
  useValue,
  ListRow,
  ToggleRow,
  SegmentedControl,
  CHAT_OVERLAY_AREA,
  CHAT_EMPTY_AREA,
  useChatOverlay,
  useTheme,
} from "@hermes/plugin-sdk";
const id = "logos-operator";
const colors = {
  background: "#020705",
  foreground: "#e4eee8",
  card: "#08110e",
  cardForeground: "#e4eee8",
  muted: "#13201c",
  mutedForeground: "#afc0b6",
  popover: "#0b1511",
  popoverForeground: "#e4eee8",
  primary: "#78ab91",
  primaryForeground: "#03140a",
  secondary: "#15241d",
  secondaryForeground: "#dcf3e5",
  accent: "#17372d",
  accentForeground: "#d0f9df",
  border: "#263b31",
  input: "#263b31",
  ring: "#699d84",
  midground: "#78ab91",
  composerRing: "#568f73",
  destructive: "#fc8984",
  destructiveForeground: "#230704",
  sidebarBackground: "#050d09",
  sidebarBorder: "#182820",
  userBubble: "#111e18",
  userBubbleBorder: "#2e3a31",
};
const theme = {
  name: id,
  label: "Logos Operator",
  description:
    "Ink, green digital rain and a white rabbit. Dark appearance recommended.",
  colors,
  darkColors: colors,
  customCSS: `:root[data-shell="portal"][data-hermes-theme="logos-operator"]:not([data-portal-accent]) {
    --portal-raw-accent: #28674f;
    --portal-raw-accent-on: #f3faf6;
    --portal-raw-accent-ink-dark: #89bca2;
    --portal-raw-accent-ink-light: #225b45;
  }`,
};
const defaults = {
  mode: "perched",
  rain: true,
  highlights: 0,
  intro: true,
  text: true,
  speech: true,
};
const preferences = atom(defaults),
  missingPet = atom(false);
let context,
  lastSpeech = -Infinity,
  visits = 0;
function save(key, value) {
  const next = { ...preferences.get(), [key]: value };
  context.storage.set("scene", next);
  preferences.set(next);
  if (key === "mode" || (key !== "highlights" && !value))
    context.pet?.clear("logos");
}
function Settings() {
  const p = useValue(preferences),
    visible = useValue(context.pet?.visible ?? missingPet);
  const toggle = (key, label, description) =>
    createElement(ToggleRow, {
      label,
      description,
      checked: p[key],
      onChange: (value) => save(key, value),
    });
  return createElement(
    "section",
    null,
    createElement(ListRow, {
      title: "Chat rabbit",
      description:
        p.mode === "companion"
          ? visible
            ? "Your visible Hermes Pet takes over after the opening."
            : "Choose Logos Rabbit in Pet settings. Until then the rabbit stays perched."
          : "Perched rests on the prompt. Off hides the chat rabbit, not your independent Hermes Pet.",
      action: createElement(SegmentedControl, {
        options: ["Perched", "Companion", "Off"].map((label) => ({
          id: label.toLowerCase(),
          label,
        })),
        value: p.mode,
        onChange: (value) => save("mode", value),
      }),
    }),
    toggle(
      "rain",
      "Living rain",
      "Hold or drag to light falling code. The rabbit keeps its own halo.",
    ),
    createElement(ListRow, {
      title: "Ambient highlights",
      description:
        "Bright tips in untouched rain. Zero leaves only your brush.",
      action: createElement(
        "label",
        { style: { display: "flex", alignItems: "center", gap: 10 } },
        createElement("input", {
          type: "range",
          min: 0,
          max: 3,
          step: 1,
          value: p.highlights,
          disabled: !p.rain,
          "aria-label": "Ambient highlights",
          style: { width: 120, accentColor: colors.primary },
          onChange: (e) => save("highlights", e.currentTarget.valueAsNumber),
        }),
        createElement(
          "span",
          {
            style: {
              minWidth: "2ch",
              textAlign: "right",
              fontVariantNumeric: "tabular-nums",
            },
          },
          p.highlights,
        ),
      ),
    }),
    toggle(
      "intro",
      "Cinematic opening",
      "Play on welcome and empty chats. Click or type to skip.",
    ),
    toggle(
      "text",
      "Decoded greetings",
      "Short lines in the opening, never in the transcript.",
    ),
    toggle(
      "speech",
      "Pet messages",
      "In Companion mode, let the visible Pet speak occasionally, whichever Pet you selected.",
    ),
  );
}
function speak(line) {
  if (!context.pet?.visible.get() || performance.now() - lastSpeech < 90000)
    return;
  lastSpeech = performance.now();
  context.pet.say(line, { id: "logos", ttlMs: 3500 });
}
export default {
  id,
  name: "Logos Operator",
  version: "0.2.5",
  defaultEnabled: false,
  register(ctx) {
    context = ctx;
    preferences.set({ ...defaults, ...ctx.storage.get("scene", {}) });
    ctx.registerSettingsPage({
      id: "scene",
      title: "Logos Operator",
      icon: "sparkle",
      render: Settings,
    });
    ctx.register({ id: "operator", area: THEMES_AREA, data: theme });
    ctx.register({
      id: "empty",
      area: CHAT_EMPTY_AREA,
      data: { render: Empty },
    });
    ctx.register({ id: "rabbit", area: CHAT_OVERLAY_AREA, render: Gate });
  },
};
// Observe the host's empty slot without claiming or replacing its content.
const emptySessions = new Map(),
  listeners = new Set();
function subscribe(fn) {
  listeners.add(fn);
  return () => listeners.delete(fn);
}
function Empty({ sessionId }) {
  useLayoutEffect(() => {
    function change(delta) {
      const count = (emptySessions.get(sessionId) || 0) + delta;
      if (count) emptySessions.set(sessionId, count);
      else emptySessions.delete(sessionId);
      for (const notify of listeners) notify();
    }
    change(1);
    return () => change(-1);
  }, [sessionId]);
  return null;
}
function Gate() {
  const { themeName, renderedMode } = useTheme();
  return themeName === id && renderedMode === "dark"
    ? createElement(Scene)
    : null;
}
function Scene() {
  const prefs = useValue(preferences),
    petVisible = useValue(context.pet?.visible ?? missingPet),
    companion = prefs.mode === "companion" && petVisible,
    chat = useChatOverlay(prefs.mode === "off" || companion ? 0 : 100),
    empty = useSyncExternalStore(subscribe, () =>
      emptySessions.has(chat.sessionId),
    ),
    node = useRef(null),
    engine = useRef(null);
  useLayoutEffect(() => {
    const drawing = mount(node.current);
    engine.current = drawing;
    return () => {
      drawing.stop();
      engine.current = null;
    };
  }, []);
  useLayoutEffect(() => {
    engine.current.update({
      ...chat,
      prefs,
      companion,
      fresh: chat.landing || (empty && !chat.busy),
    });
  }, [chat, empty, prefs, companion]);
  return createElement("canvas", {
    ref: node,
    "aria-hidden": true,
    style: {
      position: "relative",
      zIndex: 1,
      display: "block",
      width: "100%",
      height: "100%",
      pointerEvents: "none",
    },
  });
}
const clamp = (x) => Math.min(1, Math.max(0, x)),
  ease = (x) => clamp(x) ** 2 * (3 - 2 * clamp(x)),
  mix = (a, b, t) => a + (b - a) * t;
const canvas = () => document.createElement("canvas");
const noise = (i) => Math.abs(Math.sin(i * 747.1) * 43758) % 1;
const letters = "01ﾊﾐﾋｰｳｼﾅﾓﾆｻﾜﾂｵﾘｱﾎﾃﾏｹﾒｴｶｷﾑﾕﾗｾﾈｽﾀﾇﾍ012345789:<>";
const rest = [-13, -21, 10, -31, 21, -50, -25, -6, 4, -3, 19, -3, 0.24, 0];
const poses = [
  [0, -12, -21, 11, -20, 25, -29, -18, -7, 11, -3, 16, -3, 0.77, 0],
  [0.13, -17, -29, 16, -36, 32, -44, -27, -14, -12, -3, 26, -23, 1.12, 0],
  [0.26, -23, -42, 19, -47, 37, -52, -42, -23, -56, -13, 34, -34, 1.36, 0],
  [0.4, -26, -51, 21, -49, 38, -53, -51, -42, -73, -38, 54, -31, 1.46, 0],
  [0.54, -23, -48, 19, -40, 35, -42, -45, -37, -64, -30, 49, -12, 1.51, 0],
  [0.65, -19, -39, 14, -26, 30, -31, -32, -30, -40, -24, 34, -3, 1.43, 0],
  [0.76, -11, -34, 9, -19, 25, -25, -17, -19, -11, -13, 12, -3, 1.25, 0],
  [0.87, -5, -30, 6, -21, 22, -29, 1, -12, 24, -5, -6, -8, 0.98, 0],
  [0.94, -8, -24, 8, -21, 23, -30, -8, -6, 19, -3, 9, -9, 0.79, 0],
  [1, -12, -21, 11, -20, 25, -29, -18, -7, 11, -3, 16, -3, 0.77, 0],
];
function pose(t) {
  let k = 1;
  while (k < poses.length - 1 && poses[k][0] < t) k++;
  let b = poses[k - 1],
    c = poses[k],
    a = poses[Math.max(k - 2, 0)],
    d = poses[Math.min(k + 1, poses.length - 1)],
    u = (t - b[0]) / (c[0] - b[0]);
  return b
    .map(
      (x, i) =>
        x +
        0.5 *
          u *
          (c[i] -
            a[i] +
            u *
              (2 * a[i] -
                5 * x +
                4 * c[i] -
                d[i] +
                u * (3 * x - a[i] - 3 * c[i] + d[i]))),
    )
    .slice(1);
}
function mount(node) {
  const c = node.getContext("2d"),
    atlas = canvas(),
    pen = atlas.getContext("2d"),
    still = matchMedia("(prefers-reduced-motion: reduce)"),
    controller = new AbortController();
  let state,
    w = 0,
    h = 0,
    cols = [],
    clock = 0,
    bunny = null,
    stamp = null,
    wake = 0,
    raf = 0,
    begin = null,
    opening = null,
    brush = null,
    returning = false,
    nextIdle = 0,
    announced = false;
  function skip() {
    begin = null;
    opening = null;
    announced = true;
  }
  const rig = document.createElement("canvas"),
    g = rig.getContext("2d", { willReadFrequently: true });
  rig.width = 200;
  rig.height = 155;
  function anatomy(t, active, beat, lift = 0) {
    let [x, y, s, h, n, m, k, l, f, j, p, q, tilt] = pose(t).map((v, i) =>
      mix(rest[i], v, active),
    );
    n += lift * 1.8;
    m -= lift * 4.3;
    h -= lift * 1.7;
    g.setTransform(1, 0, 0, 1, 100, 147);
    g.clearRect(-100, -147, 200, 155);
    g.lineCap = "round";
    g.lineJoin = "round";
    g.fillStyle = g.strokeStyle = "white";
    function oval(x, y, w, h, r = 0) {
      g.beginPath();
      g.ellipse(x, y, w, h, r, 0, 7);
      g.fill();
    }
    function limb(w, ...pts) {
      g.beginPath();
      g.moveTo(pts[0], pts[1]);
      for (let i = 2; i < pts.length; i += 2) g.lineTo(pts[i], pts[i + 1]);
      g.lineWidth = w;
      g.stroke();
    }
    function ear(x, y, angle, len, w) {
      g.save();
      g.translate(x, y);
      g.rotate(-angle);
      g.beginPath();
      g.moveTo(-2, 0);
      g.bezierCurveTo(-w, -len * 0.45, -w * 0.8, -len * 0.97, 0, -len);
      g.bezierCurveTo(w, -len * 0.92, w * 0.85, -len * 0.55, 2, 0);
      g.fill();
      g.restore();
    }
    let stretch = Math.min(1, Math.max(0, (s - x - 22) / 23)),
      arch = 8 * (1 - stretch);
    oval(x - 19, y + 1, 7, 6, -0.6);
    oval(x, y, 21, 19, -0.26);
    oval(s, h, 15, 15);
    oval(
      (x + s) / 2,
      (y + h) / 2 - arch,
      (s - x) * 0.54 + 10,
      14,
      Math.atan2(h - y, s - x),
    );
    limb(20, x, y, s, h, n - 3, m + 4);
    for (let side of [1, 0]) {
      let off = side * (3 + 6 * active),
        toe = f + off,
        ank = k + off * 0.7,
        fy = Math.min(-3, j - side * 3),
        knee = x + 13 - 20 * stretch;
      limb(12, x, y, knee, y + 10, ank, l);
      limb(6, ank, l, toe, fy);
      oval(toe, fy, 4, 2.7);
      let fx = p + off,
        py = Math.min(-3, q - 2 * side),
        el = s - 5 + stretch * 9;
      limb(7, s, h, el, h + 10, fx - 4, py - 1);
      oval(fx, py, 6, 2.65, 0.1);
    }
    oval(n, m, 14, 13, 0.18);
    oval(n + 9, m + 4, 9, 7, 0.24);
    oval(n + 16, m + 4, 3, 2.4);
    ear(n - 3, m - 7, tilt - 0.19 + beat - 0.33 * stretch, 37, 6);
    ear(n - 8, m - 6, tilt + 0.33 + beat * 0.42 - 0.49 * stretch, 40, 7);
    g.globalCompositeOperation = "destination-out";
    oval(n + 5, m - 2, 2.9, 2.5);
    g.globalCompositeOperation = "source-over";
    return rig;
  }
  function makeOpening() {
    const art = canvas(),
      a = art.getContext("2d"),
      frame = canvas(),
      ctx = frame.getContext("2d");
    function portrait() {
      art.width = 1620;
      art.height = 1200;
      a.scale(2, 2);
      a.fillStyle = "#020906";
      a.fillRect(0, 0, 810, 600);
      const edge = new Path2D(
        "M46 640 C98 480 55 367 128 264 C172 203 215 217 293 190 C374 162 442 146 461 87 Q475 45 461 -30 L677 -30 Q630 134 732 166 L850 214 V630 Z",
      );
      a.save();
      a.clip(edge);
      function light(x, y, r, c) {
        let g = a.createRadialGradient(x, y, 0, x, y, r);
        g.addColorStop(0, c);
        g.addColorStop(1, "transparent");
        a.fillStyle = g;
        a.fillRect(0, 0, 810, 600);
      }
      a.fillStyle = "#091b17";
      a.fillRect(0, 0, 810, 600);
      light(211, 222, 346, "#7ab599");
      light(431, 118, 224, "#397963");
      light(471, 19, 121, "#6eab91");
      light(511, 299, 211, "#02100e");
      light(674, 70, 204, "#244e3e");
      a.strokeStyle = "#b5fada";
      a.shadowColor = "#90f2c5";
      a.shadowBlur = 42;
      a.lineWidth = 3;
      a.stroke(edge);
      a.shadowBlur = 0;
      function sweep(path, x, y, X, Y, c) {
        let g = a.createLinearGradient(x, y, X, Y);
        g.addColorStop(0, c);
        g.addColorStop(1, "transparent");
        a.fillStyle = g;
        a.fill(new Path2D(path));
      }
      sweep(
        "M481 -10 Q536 103 357 203 Q494 163 481 -10",
        490,
        107,
        445,
        78,
        "#04201b99",
      );
      sweep(
        "M203 257 Q271 188 424 215 Q319 217 203 257",
        293,
        199,
        303,
        237,
        "#adf9d431",
      );
      sweep(
        "M138 283 Q213 323 162 522 Q243 323 138 283",
        202,
        377,
        164,
        377,
        "#02110ed4",
      );
      sweep(
        "M389 248 C458 271 469 370 387 441 Q471 396 389 248",
        453,
        346,
        394,
        339,
        "#08231988",
      );
      const fabric = new Path2D(
        "M131 249 Q202 231 208 421 Q375 489 810 391 L810 620 H128 Q194 308 118 259Z",
      );
      a.fillStyle = "#020a09";
      a.fill(fabric);
      a.strokeStyle = "#5a927b";
      a.lineWidth = 1;
      a.stroke(fabric);
      a.restore();
    }
    portrait();
    const pix = a.getImageData(0, 0, 1620, 1200).data;
    return function render(seconds, W, H, startSize) {
      if (frame.width !== W) frame.width = W;
      if (frame.height !== H) frame.height = H;
      ctx.reset();
      const v =
        seconds < 1.65 ? (0.4 * seconds) / 1.65 : 0.4 + (seconds - 1.65) / 9.6;
      const zoom = ease((v - 0.025) / 0.373),
        rain = ease((v - 0.145) / 0.225),
        ink = ease((v - 0.062) / 0.226),
        show = ease((v - 0.4) / 0.12);
      const mid = W / 2,
        scale = mix(
          Math.max(W / 810, H / 625) * 1.39,
          Math.max(W / 810, H / 625) * 2.26,
          zoom,
        ),
        tx = mid - Math.min(W * 0.105, 62 * scale) * (1 - zoom),
        ty = H * (0.52 - 0.02 * zoom);
      const pull = ease((seconds - 1.7) / 1.05),
        size = mix(
          mix(Math.min(W / 385, H / 245), Math.min(W / 221, H / 142), zoom),
          startSize,
          pull,
        ),
        rx = tx,
        ground = ty + size * 49;
      anatomy(0, 0, 0.23 * Math.exp(-(((v - 0.438) * 65) ** 2)));
      const cell = Math.max(4, Math.min(7, W / 114)),
        row = cell * 1.33;
      ctx.fillStyle = colors.background;
      ctx.fillRect(0, 0, W, H);
      ctx.globalAlpha = 1 - ink;
      ctx.drawImage(
        art,
        tx - 315 * scale,
        ty - 310 * scale,
        810 * scale,
        600 * scale,
      );
      ctx.font = `${row}px 'Noto Sans Mono CJK JP',monospace`;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      if (ink > 0)
        for (let i = 0; i < W / cell; i++) {
          const x = (i + 0.5) * cell,
            period = 26 + Math.floor(noise(i + 12) * 55),
            speed = 9 + noise(i + 19) * 16,
            stream = seconds * speed + noise(i + 90) * 270,
            head = Math.floor(stream),
            u = Math.floor(2 * ((x - tx) / scale + 315));
          for (let j = 0; j < H / row; j++) {
            let y = (j + 0.5) * row,
              w = Math.floor(2 * ((y - ty) / scale + 310)),
              skin =
                u >= 0 && u < 1620 && w >= 0 && w < 1200
                  ? pix[(w * 1620 + u) * 4 + 1] / 255
                  : 0;
            let trail = (((head - j) % period) + period) % period,
              n = noise(i * 310 + j),
              r = noise(i * 457 + head - j),
              light = Math.pow(1 - trail / period, 3) * (0.28 + 0.72 * r),
              beam = 0.07 + 0.14 * n + light * 1.22;
            let presence = Math.exp(
              -(
                ((x - rx) / (size * 91)) ** 2 +
                ((y - ground + size * 44) / (size * 78)) ** 2
              ),
            );
            let lum = mix(
              Math.max(0, skin - 0.04) * (0.73 + 1.02 * n + light) +
                presence * 0.12,
              beam * (1 - 0.42 * show) +
                presence * (0.23 + 0.33 * show) +
                light * 0.35,
              rain,
            );
            ctx.globalAlpha =
              ink *
              clamp(lum) *
              clamp((H + 40 - y) / 45) *
              clamp((y - 14) / 45);
            if (ctx.globalAlpha < 0.018) continue;
            ctx.drawImage(
              atlas,
              Math.floor(r * letters.length) * 32,
              trail === 0 ? 108 : trail < 5 ? 72 : 36,
              32,
              36,
              x - cell * 0.66,
              y - row * 0.65,
              cell * 1.32,
              row * 1.3,
            );
          }
        }
      ctx.globalAlpha = 1;
      ctx.globalCompositeOperation = "destination-out";
      ctx.drawImage(
        rig,
        rx - 100 * size,
        ground - 147 * size,
        200 * size,
        155 * size,
      );
      ctx.globalCompositeOperation = "destination-over";
      if (v < 0.37) {
        const erase = clamp((v - 0.16) / 0.21);
        for (
          let x = Math.floor((rx - 50 * size) / cell) * cell;
          x < rx + 50 * size;
          x += cell
        ) {
          const n = noise(Math.round(x / cell) + 19),
            front =
              ground +
              size *
                (-125 +
                  erase * 153 +
                  (n - 0.5) * 36 * Math.sin(Math.PI * erase));
          const wash = ctx.createLinearGradient(
            0,
            front - 9 * size,
            0,
            front + 9 * size,
          );
          wash.addColorStop(0, "#010503");
          wash.addColorStop(0.46, "#224d39");
          wash.addColorStop(1, "#eef9f3");
          ctx.fillStyle = wash;
          ctx.fillRect(x, 0, cell + 0.5, H);
        }
      }
      ctx.fillStyle = "#010503";
      ctx.fillRect(0, 0, W, H);
      ctx.globalCompositeOperation = "destination-in";
      ctx.translate(W / 2, H / 2);
      ctx.scale(W / 2, H / 2);
      const feather = ctx.createRadialGradient(0, 0, 0, 0, 0, 1);
      feather.addColorStop(0.52, "white");
      feather.addColorStop(1, "transparent");
      ctx.fillStyle = feather;
      ctx.fillRect(-1, -1, 2, 2);
      return frame;
    };
  }
  const dx = 10,
    dy = 15,
    tones = ["#239b57", "#37d67a", "#80ffb6", "#d6ffea"];
  atlas.width = letters.length * 32;
  atlas.height = 144;
  pen.textAlign = "center";
  pen.textBaseline = "middle";
  pen.font = "26px monospace";
  tones.forEach((t, k) => {
    pen.fillStyle = t;
    [...letters].forEach((ch, j) => pen.fillText(ch, j * 32 + 16, k * 36 + 18));
  });
  const rows = 36;
  function strip(col) {
    const image = canvas();
    image.width = 12;
    image.height = rows * dy;
    const pen = image.getContext("2d");
    const bright = noise(col.seed + 30) < state.prefs.highlights * 0.02;
    for (let i = 0; i < rows; i++) {
      const trail = (col.seed + rows - i) % rows;
      const idx = (Math.imul(i, 17431) ^ Math.imul(col.seed, 7537)) >>> 0;
      pen.globalAlpha =
        bright && trail < 4
          ? [0.61, 0.32, 0.2, 0.13][trail]
          : 0.014 +
            Math.pow(1 - trail / rows, 3) *
              (0.5 + (0.5 * (idx % 47)) / 47) *
              0.103;
      pen.drawImage(
        atlas,
        (idx % letters.length) * 32,
        bright && trail === 0
          ? 108
          : bright && trail === 1
            ? 72
            : trail < 5
              ? 36
              : 0,
        32,
        36,
        0,
        i * dy,
        12,
        dy,
      );
    }
    return image;
  }
  let visible = true;
  const plane = () => {
    const el = document.createElement("div");
    el.style.cssText =
      "position:absolute;inset:0;overflow:hidden;pointer-events:none";
    el.setAttribute("aria-hidden", "true");
    node.after(el);
    return el;
  };
  const glow = plane(),
    field = plane();
  const streams = new Map();
  function scroll(parent, image, period, speed) {
    image.style.cssText =
      "position:absolute;left:0;top:0;will-change:transform";
    parent.append(image);
    const anim = image.animate(
      [
        { transform: `translate3d(0,-${period}px,0)` },
        { transform: "translate3d(0,0,0)" },
      ],
      {
        duration: (period * 1000) / speed,
        iterations: Infinity,
        easing: `steps(${Math.round((period * 30) / speed)})`,
      },
    );
    anim.currentTime = clock * 1000;
    streams.set(image, anim);
  }
  function motion() {
    for (const [image, anim] of streams) {
      const play =
        w &&
        h &&
        visible &&
        !document.hidden &&
        !still.matches &&
        !image.parentNode.hidden;
      if (play && anim.playState !== "running") anim.play();
      else if (!play && anim.playState !== "paused") anim.pause();
    }
  }
  const speeds = [72, 108, 162];
  function rain() {
    for (const image of [...field.children]) {
      streams.get(image).cancel();
      streams.delete(image);
      image.remove();
    }
    if (!state.prefs.rain) return;
    const period = dy * rows;

    for (const speed of speeds) {
      const image = canvas();
      const height = h + period;
      image.width = Math.ceil(w * 0.6);
      image.height = Math.ceil(height * 0.6);
      const ink = image.getContext("2d");
      ink.scale(image.width / w, image.height / height);
      for (const col of cols) {
        if (col.speed !== speed) continue;
        const ribbon = strip(col);
        for (let y = -dy / 2; y < height; y += period)
          ink.drawImage(ribbon, col.x - 6, Math.round(y));
      }
      scroll(field, image, period, speed);
      image.style.width = `${w}px`;
      image.style.height = `${height}px`;
    }
  }
  function weave(pitch, seed) {
    const sheet = canvas();
    sheet.width = 288;
    sheet.height = 336;
    const ink = sheet.getContext("2d");
    const height = pitch * 1.4;
    for (let i = 0; i * pitch < 300; i++)
      for (let j = 0; j * height < 336; j++) {
        const k = seed + i * 193 + j,
          v = noise(k),
          y = (j * height + noise(i + seed) * 336) % 336;
        ink.globalAlpha = 0.44 + 0.54 * v;
        for (const top of [y, y - 336])
          ink.drawImage(
            atlas,
            Math.floor(v * letters.length) * 32,
            v > 0.78 ? 72 : 36,
            32,
            36,
            i * pitch - pitch * 0.78,
            top,
            pitch * 1.56,
            height * 1.26,
          );
      }
    return sheet;
  }
  function spotlight(x, y, scale, top, bottom, opacity) {
    if (!glow.childElementCount) {
      glow.style.width = "288px";
      glow.style.height = "256px";
      glow.style.transformOrigin = "0 0";
      glow.style.maskImage =
        "radial-gradient(circle,black 12%,#000c 30%,#0003 47%,transparent 64%)";
      const image = canvas();
      image.width = 288;
      image.height = 592;
      const ink = image.getContext("2d");
      ink.drawImage(weave(6, 8), 0, 0);
      ink.drawImage(weave(10, 41), 0, 0);
      ink.drawImage(image, 0, 0, 288, 256, 0, 336, 288, 256);
      scroll(glow, image, 336, 144);
    }
    glow.style.transform = `translate(${x - 144 * scale}px,${y - 175 * scale}px) scale(${scale})`;
    glow.style.opacity = opacity;
    glow.style.clipPath = `inset(${Math.max(0, 175 + (top - y) / scale)}px 0 ${Math.max(0, 81 + (y - bottom) / scale)}px)`;
  }

  function update(chat) {
    // The return-visit panel pushes the landing prompt down and fills the space above it.
    const crowded = chat.landing && chat.composer.top > chat.height * 0.65;
    chat = { ...chat, crowded, fresh: chat.fresh && !crowded };
    if (
      state &&
      w === Math.round(chat.width) &&
      h === Math.round(chat.height) &&
      [
        "fresh",
        "sessionId",
        "landing",
        "companion",
        "scrolledUp",
        "focused",
        "crowded",
        "prefs",
      ].every((k) => chat[k] === state[k]) &&
      ["left", "top", "width"].every(
        (k) => chat.composer[k] === state.composer[k],
      ) &&
      node.width === Math.round(w * Math.min(2, devicePixelRatio || 1))
    )
      return;
    advance();
    if (
      !state ||
      chat.fresh !== state.fresh ||
      chat.sessionId !== state.sessionId
    ) {
      begin =
        chat.fresh &&
        chat.prefs.intro &&
        chat.prefs.mode !== "off" &&
        !still.matches
          ? clock
          : null;
      if (begin !== null) returning = visits++ > 0;
      announced = false;
      nextIdle = clock + 145;
      opening = null;
      brush = null;
    }
    if (!chat.prefs.intro || chat.prefs.mode === "off") skip();
    if (!chat.prefs.rain) {
      end();
      for (const col of cols) col.lit.clear();
    }
    const densityChanged = state?.prefs.highlights !== chat.prefs.highlights;
    state = chat;
    w = Math.round(chat.width);
    h = Math.round(chat.height);
    if (w < 1 || h < 1) {
      motion();
      stamp = null;
      cancel();
      return;
    }
    const d = Math.min(2, devicePixelRatio || 1);
    if (
      !cols.length ||
      node.width !== Math.round(w * d) ||
      node.height !== Math.round(h * d)
    ) {
      node.width = Math.round(w * d);
      node.height = Math.round(h * d);
      c.setTransform(d, 0, 0, d, 0, 0);
      cols = Array.from(
        { length: Math.ceil(w / dx) },
        (_, i) =>
          cols[i] || {
            x: i * dx + 5,
            seed: Math.floor(noise(21 + i) * 650),
            speed: speeds[Math.floor(noise(i + 91) * speeds.length)],

            lit: new Map(),
          },
      );
      rain();
    } else if (
      chat.prefs.rain === field.hidden ||
      (densityChanged && chat.prefs.rain)
    )
      rain();
    field.hidden = !chat.prefs.rain;
    const { left, top, width } = chat.composer;
    const a = chat.fresh ? top : 0,
      b = chat.fresh
        ? top + 62
        : Math.max(0, top - (chat.scrolledUp ? 0 : 100));
    const pad = chat.fresh ? 0 : 14;
    field.style.clipPath =
      (chat.fresh && b >= h) ||
      (!chat.fresh && left <= pad && left + width + pad >= w)
        ? `inset(${chat.fresh ? 0 : b}px 0 ${Math.max(0, h - top)}px)`
        : `polygon(evenodd,0 0,100% 0,100% ${chat.fresh ? h : top}px,0 ${chat.fresh ? h : top}px,0 0,${left - pad}px ${a}px,${left + width + pad}px ${a}px,${left + width + pad}px ${b}px,${left - pad}px ${b}px,${left - pad}px ${a}px,0 0)`;
    motion();
    request();
  }
  function run(seconds, startY, startSize, endX, endY, endSize) {
    const stride = 5 * clamp((seconds - 3.05) / 3.9),
      i = Math.min(4, Math.floor(stride)),
      phase = stride - i;
    const reach = Math.min(w * 0.27, 260),
      rise = Math.max(0, Math.min(startY - 105 * startSize - 36, endY * 0.19));
    const stops = [
      [w / 2, startY, startSize],
      [w / 2 - reach * 0.58, startY - rise * 0.57, startSize * 0.83],
      [w / 2 - reach, startY - rise, startSize * 0.67],
      [
        w / 2 - reach * 0.25,
        mix(startY, endY, state.landing ? 0.04 : 0.32),
        endSize * 1.08,
      ],
      [
        mix(w / 2, endX, 0.62),
        mix(startY, endY, state.landing ? 0.44 : 0.7),
        endSize * 1.19,
      ],
      [endX, endY, endSize],
    ];
    const advance = mix(phase, ease(phase), 0.74),
      [x, y, size] = stops[i].map((v, k) => mix(v, stops[i + 1][k], advance));
    const turn = ease((seconds - 2.84) / 0.36) - ease((stride - 1.78) / 0.44);
    return {
      x,
      y,
      size,
      phase,
      facing: 1 - 2 * turn,
      active:
        ease((seconds - 2.99) / 0.22) * (1 - ease((seconds - 6.91) / 0.4)),
    };
  }
  function paint() {
    if (!state || w < 1 || h < 1) return;
    c.clearRect(0, 0, w, h);
    const rect = state.composer,
      by = rect.top,
      sz = Math.max(
        0.01,
        Math.min(state.fresh ? 1.28 : 0.85, rect.width / 355, by / 115),
      ),
      endX = rect.left + rect.width * 0.88;
    const elapsed = begin === null ? Infinity : clock - begin;
    const handoff = state.companion,
      finish = handoff ? 3.15 : 7.41;
    if (
      state.focused &&
      state.fresh &&
      handoff &&
      state.prefs.speech &&
      !still.matches
    ) {
      if (!announced && elapsed >= finish) {
        announced = true;
        speak("Follow the white rabbit.");
      }
      if (clock > nextIdle) {
        nextIdle = clock + 210;
        speak("Knock, knock, Neo.");
      }
    }
    if (elapsed >= finish || by < 130 || still.matches) {
      opening = null;
      begin = null;
    }
    const W = Math.floor(Math.min(460, rect.width)),
      H = Math.floor(Math.min(205, by - 5));
    const lift = state.landing ? Math.min(105, by - H) : (by - H) / 2;
    const startSize = Math.min(1.24, W / 195, H / 157);
    const transition = ease((elapsed - 2.36) / 0.44);
    const moving = begin !== null && !handoff && transition > 0;
    const flight = moving
      ? run(
          elapsed,
          by - lift - H / 2 + 49 * startSize,
          startSize,
          endX,
          by,
          sz,
        )
      : null;
    const bx = flight?.x ?? endX,
      baseY = flight?.y ?? by,
      scale = flight?.size ?? sz;
    const perched =
      !handoff &&
      state.prefs.mode !== "off" &&
      (begin === null || moving) &&
      by > 65 &&
      !state.scrolledUp &&
      !state.crowded;
    const safeTop = by - (state.fresh ? 162 : 100);
    if (glow.hidden === perched) {
      glow.hidden = !perched;
      motion();
    }
    for (const col of cols) {
      if (!col.lit.size) continue;
      const offset = (Math.floor(clock * 30) * col.speed) / 30;
      for (const [k, light] of col.lit) {
        const y = k * dy + offset;
        if (y > h + dy) {
          col.lit.delete(k);
          continue;
        }
        if (y < -dy) continue;
        let alpha = light.alpha;
        const protectedArea = state.fresh
          ? y >= by &&
            y < by + 62 &&
            Math.abs(col.x - rect.left - rect.width / 2) < rect.width / 2
          : y > by ||
            ((state.scrolledUp || y < safeTop) &&
              Math.abs(col.x - rect.left - rect.width / 2) <
                rect.width / 2 + 14);
        if (protectedArea) alpha *= 0.075;
        if (alpha < 0.012) continue;
        c.globalAlpha = Math.min(1, alpha);
        c.drawImage(
          atlas,
          light.sx,
          light.sy,
          32,
          36,
          col.x - 6,
          y - 7.5,
          12,
          15,
        );
      }
    }
    if (begin !== null) {
      const opacity = handoff
        ? 1 - ease((elapsed - finish + 0.46) / 0.46)
        : 1 - transition;
      if (opacity > 0 && W > 0) {
        opening ??= makeOpening();
        c.globalAlpha = opacity;
        c.drawImage(
          opening(elapsed, W, H, startSize),
          (w - W) / 2,
          by - H - lift,
        );
      } else opening = null;
      if (state.prefs.text && by > 175) {
        const stage = elapsed < 1.5 ? 0 : elapsed < 3.12 ? 1 : 2;
        const line = [
          returning ? "Welcome back, Neo." : "Wake up, Neo...",
          "The Matrix has you...",
          "Follow the white rabbit.",
        ][stage];
        const t = elapsed - [0, 1.5, 3.12][stage],
          span = [1.5, 1.62, 2.65][stage];
        if (t < span) {
          c.save();
          c.globalAlpha = ease(t / 0.14) * ease((span - t) / 0.28);
          c.fillStyle = "#a4f9bf";
          c.font = "500 14px monospace";
          c.textAlign = "center";
          c.shadowBlur = 5;
          c.shadowColor = "#000";
          const decoded = Array.from(line, (ch, i) =>
            i <= t * 52 || ch === " "
              ? ch
              : letters[(i * 7 + Math.floor(t * 24)) % letters.length],
          ).join("");
          c.fillText(
            decoded,
            w / 2,
            Math.max(21, by - H - lift - 12),
            Math.min(330, w - 16),
          );
          c.restore();
        }
      }
      if (!perched) return;
    }
    if (perched) {
      spotlight(bx, baseY, scale, state.fresh ? 0 : safeTop, by, transition);
      if (flight) {
        const { phase, active, facing } = flight;
        anatomy(
          phase,
          active,
          0.19 * Math.sin(phase * 2 * Math.PI - 0.8) * active,
        );
        g.globalCompositeOperation = "source-in";
        g.fillStyle = "#010503";
        g.fillRect(-100, -147, 200, 155);
        g.globalCompositeOperation = "source-over";
        c.save();
        c.globalAlpha = transition;
        c.translate(bx, baseY);
        c.scale(
          scale * (facing < 0 ? -1 : 1) * (0.52 + 0.48 * Math.abs(facing)),
          scale,
        );
        c.drawImage(rig, -100, -147);
        c.restore();
        c.globalAlpha = 1;
        return;
      }
      const t = clock % 13.7,
        pulse = (at, span) => Math.exp(-(((t - at) / span) ** 2)),
        earTurn =
          0.43 * pulse(3.22, 0.14) -
          0.17 * pulse(3.49, 0.11) +
          0.27 * pulse(3.72, 0.115) -
          0.31 * pulse(10.04, 0.28),
        look = pulse(9.82, 0.51);
      const poseKey = Math.round(earTurn * 100) + ":" + Math.round(look * 100);
      if (!bunny || bunny.dataset.pose !== poseKey) {
        if (!bunny) {
          bunny = document.createElement("canvas");
          bunny.width = 200;
          bunny.height = 155;
        }
        bunny.dataset.pose = poseKey;
        anatomy(0, 0, earTurn, look);
        let b = bunny.getContext("2d");
        b.globalCompositeOperation = "copy";
        b.drawImage(rig, 0, 0);
        b.globalCompositeOperation = "source-in";
        b.fillStyle = "#010503";
        b.fillRect(0, 0, 200, 155);
      }
      c.globalAlpha = 1;
      c.drawImage(bunny, bx - 100 * sz, by - 147 * sz, 200 * sz, 155 * sz);
    }
    c.globalAlpha = 1;
  }
  function illuminate(x, y) {
    for (const col of cols) {
      let dist = Math.abs(col.x - x);
      if (dist > 55) continue;
      const center = Math.round((y - clock * col.speed) / dy),
        radius = Math.sqrt(1 - (dist / 56) ** 2),
        tail = Math.round((4 + (col.seed % 6)) * radius);
      for (let j = -tail; j <= Math.floor(2 * radius); j++) {
        let k = center + j,
          strength =
            radius *
            (j === 0 ? 1 : j > 0 ? 0.42 : 0.84 * (1 + j / (tail + 1)) + 0.14);
        if ((col.lit.get(k)?.strength ?? 0) >= strength) continue;
        const row = ((k % rows) + rows) % rows;
        const idx = (Math.imul(row, 17431) ^ Math.imul(col.seed, 7537)) >>> 0;
        col.lit.set(k, {
          strength,
          alpha: strength * (0.76 + (0.24 * (idx % 47)) / 47),
          sx: (idx % letters.length) * 32,
          sy: strength > 0.82 ? 108 : strength > 0.56 ? 72 : 36,
        });
      }
    }
  }
  function end() {
    brush = null;
  }
  function point(e) {
    const r = node.getBoundingClientRect();
    if (!r.width || !r.height) return;
    const x = ((e.clientX - r.left) * w) / r.width,
      y = ((e.clientY - r.top) * h) / r.height;
    if (x >= 0 && y >= 0 && x < w && y < h) return { x, y, id: e.pointerId };
  }
  const options = { capture: true, passive: true, signal: controller.signal };
  function listen(target, name, fn) {
    target.addEventListener(name, fn, options);
  }
  listen(window, "pointerdown", (e) => {
    if (still.matches || !state || e.button !== 0 || !e.isPrimary) return;
    const p = point(e);
    if (!p) return;
    advance();
    skip();
    request();
    if (!state.prefs.rain) return;
    brush = p;
    illuminate(p.x, p.y);
  });
  listen(window, "pointermove", (e) => {
    if (brush?.id !== e.pointerId) return;
    const p = point(e);
    if (!p || !(e.buttons & 1)) return end();
    advance();
    const steps = Math.max(
      1,
      Math.ceil(Math.hypot(p.x - brush.x, p.y - brush.y) / 12),
    );
    for (let i = 1; i <= steps; i++)
      illuminate(mix(brush.x, p.x, i / steps), mix(brush.y, p.y, i / steps));
    brush = p;
  });
  for (const name of ["pointercancel", "pointerup"])
    listen(window, name, (e) => {
      if (brush?.id === e.pointerId) end();
    });
  listen(window, "beforeinput", () => {
    if (state?.focused && begin !== null) {
      skip();
      request();
    }
  });
  listen(window, "blur", (e) => {
    if (e.target === window) end();
  });
  listen(document, "pointerleave", (e) => {
    if (e.target === document) end();
  });
  function advance() {
    const now = performance.now();
    if (stamp !== null) clock += (now - stamp) / 1000;
    stamp = now;
  }
  function cancel() {
    clearTimeout(wake);
    cancelAnimationFrame(raf);
    raf = wake = 0;
  }
  function request() {
    clearTimeout(wake);
    wake = 0;
    if (!raf && visible && !document.hidden && w && h)
      raf = requestAnimationFrame(tick);
  }
  // The moving layers have their own timeline. Wake the canvas only for a changing pose or a gesture.
  function tick() {
    raf = 0;
    advance();
    if (brush) illuminate(brush.x, brush.y);
    paint();
    if (still.matches) return;
    const cycle = clock % 13.7;
    let delay = Infinity;
    if (begin !== null || brush || cols.some((col) => col.lit.size))
      delay = 1 / 30;
    else if (!glow.hidden) {
      if (cycle < 2.84) delay = 2.84 - cycle;
      else if (cycle >= 4.1 && cycle < 8.56) delay = 8.56 - cycle;
      else if (cycle >= 11.05) delay = 13.7 - cycle + 2.84;
      else delay = 1 / 15;
    } else if (
      state.companion &&
      state.focused &&
      state.fresh &&
      state.prefs.speech
    )
      delay = Math.max(0.05, nextIdle - clock);
    if (Number.isFinite(delay))
      wake = setTimeout(request, Math.max(0, delay * 1000 - 11));
  }
  function sync() {
    cancel();
    end();
    stamp = null;
    motion();
    if (still.matches) {
      skip();
      for (const col of cols) col.lit.clear();
    }
    request();
  }
  const observer = new IntersectionObserver(([entry]) => {
    if (visible === entry.isIntersecting) return;
    visible = entry.isIntersecting;
    sync();
  });
  observer.observe(node);
  listen(document, "visibilitychange", sync);
  listen(still, "change", sync);
  return {
    update,
    stop() {
      observer.disconnect();
      for (const anim of streams.values()) anim.cancel();
      field.remove();
      glow.remove();
      controller.abort();
      cancel();
    },
  };
}
