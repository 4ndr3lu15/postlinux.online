// Post Linux OS — Monolito Shell live web controller (2026-12-16)
// Drives Shell's WebGL waves.glsl & walls.glsl engine, Stitch greeter, ambient clock,
// unified chromeless dock, workspaces, Control Center, Shell Settings, Theme Studio,
// Command Palette, Sound & Media mixer, right-click dock menus, and themed pointers.

import { createWaveCanvas, STUDIO_PRESETS } from "./waves.js?v=d6a4069e7e";

const root = document.documentElement;
const THEMES = {
  guava:           { label: "Guava",         family: "waves",    familyLabel: "Waves",      light: true,  twin: "iris",          fonts: ["Red Hat Display", "Commissioner", "Reddit Mono"],   shader: "waves.glsl" },
  porcelain:       { label: "Porcelain",     family: "waves",    familyLabel: "Waves",      light: true,  twin: "obsidian",      fonts: ["Red Hat Display", "Commissioner", "Reddit Mono"],   shader: "waves.glsl" },
  iris:            { label: "Electric Iris", family: "waves",    familyLabel: "Waves",      light: false, twin: "guava",         fonts: ["Red Hat Display", "Commissioner", "Reddit Mono"],   shader: "waves.glsl" },
  obsidian:        { label: "Obsidian",      family: "waves",    familyLabel: "Waves",      light: false, twin: "porcelain",     fonts: ["Red Hat Display", "Commissioner", "Reddit Mono"],   shader: "waves.glsl" },
  "solar-spray":   { label: "Solar Spray",   family: "graffiti", familyLabel: "Graffiti",   light: true,  twin: "neon-concrete", fonts: ["Syne", "Space Grotesk", "JetBrains Mono"],          shader: "walls.glsl" },
  "neon-concrete": { label: "Neon Concrete", family: "graffiti", familyLabel: "Graffiti",   light: false, twin: "solar-spray",   fonts: ["Syne", "Space Grotesk", "JetBrains Mono"],          shader: "walls.glsl" },
  "vellum-cream":  { label: "Vellum Cream",  family: "paper",    familyLabel: "Math Paper", light: true,  twin: "slate-chalk",   fonts: ["Newsreader", "Commissioner", "IBM Plex Mono"],      shader: "walls.glsl" },
  "slate-chalk":   { label: "Slate Chalk",   family: "paper",    familyLabel: "Math Paper", light: false, twin: "vellum-cream",  fonts: ["Newsreader", "Commissioner", "IBM Plex Mono"],      shader: "walls.glsl" },
};
const VALID_PAPERS = Object.keys(THEMES);
const VALID_MOTION = ["fluid", "reduced", "still"];
const VALID_INPUTS = ["pointer", "keyboard", "gamepad"];
const VALID_CURSORS = ["contour", "pebble", "needle", "halo", "system"];

// Optional query overrides (?stage=desktop&paper=neon-concrete) for direct links & checks
const params = new URLSearchParams(location.search);
if (params.get("paper") && VALID_PAPERS.includes(params.get("paper"))) {
  root.dataset.paper = params.get("paper");
}

// ------------------------------------------------------------------ GPU renderer
const canvas = document.querySelector("[data-waves-canvas]");
let waves = null;
if (canvas) {
  waves = createWaveCanvas(canvas, root.dataset.paper || "obsidian", root.dataset.motion || "fluid");
  if (waves) root.classList.add("webgl-ready");
}

// ------------------------------------------------------------------ System OSD + Control Center Feed
const osdEl = document.querySelector("[data-osd]");
let osdTimer = 0;
function osd(msg) {
  if (!osdEl) return;
  osdEl.textContent = msg;
  osdEl.hidden = false;
  clearTimeout(osdTimer);
  osdTimer = setTimeout(() => { osdEl.hidden = true; }, 2100);
}

const feedList = document.querySelector("[data-feed-list]");
const events = [];
function logEvent(title, detail) {
  const now = new Date();
  const at = `${String(now.getHours()).padStart(2, "0")}:${String(now.getMinutes()).padStart(2, "0")}`;
  events.unshift({ title, detail, at });
  if (events.length > 6) events.pop();
  if (!feedList) return;
  feedList.innerHTML = events.map((ev) => `<div class="feed-item"><b>${ev.title}</b><small>${ev.detail} · ${ev.at}</small></div>`).join("");
}

// ------------------------------------------------------------------ MINITRON Living Balloon
const balloonEl = document.querySelector("[data-balloon]");
const balloonText = document.querySelector("[data-balloon-text]");
let balloonsEnabled = true;
let balloonTimer = 0;

function sayBalloon(text, duration = 5600) {
  if (!balloonsEnabled || !balloonEl || !balloonText) return;
  if (root.dataset.stage !== "desktop" || activePane) return;
  balloonText.textContent = text;
  balloonEl.hidden = false;
  clearTimeout(balloonTimer);
  balloonTimer = setTimeout(() => { balloonEl.hidden = true; }, duration);
}
balloonEl?.addEventListener("click", () => {
  balloonEl.hidden = true;
  togglePane("control");
});

// ------------------------------------------------------------------ Custom Shell Pointer Styles
let currentCursor = "contour";
function applyCursor(styleName) {
  currentCursor = VALID_CURSORS.includes(styleName) ? styleName : "contour";
  for (const b of document.querySelectorAll("[data-pick-cursor]")) {
    b.setAttribute("aria-checked", String(b.dataset.pickCursor === currentCursor));
  }
  if (currentCursor === "system") {
    root.style.cursor = "";
    return;
  }
  const cs = getComputedStyle(root);
  const ink = cs.getPropertyValue("--ink").trim() || "#f2f4ff";
  const accent = cs.getPropertyValue("--accent").trim() || "#bdc5eb";
  const bg = cs.getPropertyValue("--bg").trim() || "#0b0d15";
  let svg = "";
  if (currentCursor === "contour") {
    svg = `<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24"><path d="M4 3 L19 11.5 L12.2 13.4 L9.8 20 Z" fill="${bg}" stroke="${ink}" stroke-width="1.6" stroke-linejoin="round"/><circle cx="11.6" cy="12.2" r="1.7" fill="${accent}"/></svg>`;
  } else if (currentCursor === "pebble") {
    svg = `<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24"><circle cx="10" cy="10" r="6.5" fill="${bg}" fill-opacity="0.88" stroke="${accent}" stroke-width="1.8"/><circle cx="10" cy="10" r="2.2" fill="${ink}"/></svg>`;
  } else if (currentCursor === "needle") {
    svg = `<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24"><path d="M3 3 L17 9.5 L10.5 11 L8.5 17.5 Z" fill="${accent}" stroke="${ink}" stroke-width="1.2" stroke-linejoin="round"/></svg>`;
  } else {
    svg = `<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24"><circle cx="12" cy="12" r="8" fill="${accent}" fill-opacity="0.18" stroke="${accent}" stroke-width="1.4"/><circle cx="12" cy="12" r="2.3" fill="${ink}"/></svg>`;
  }
  const hot = currentCursor === "halo" ? "12 12" : currentCursor === "pebble" ? "10 10" : "3 3";
  root.style.cursor = `url("data:image/svg+xml,${encodeURIComponent(svg)}") ${hot}, auto`;
}

// ------------------------------------------------------------------ Themes, Theme Studio & Motion
let activeStudio = null;

function clearStudioOverrides() {
  root.style.removeProperty("--accent");
  root.style.removeProperty("--on-accent");
  root.style.removeProperty("--bg");
  root.style.removeProperty("--ink");
  activeStudio = null;
  for (const el of document.querySelectorAll("[data-pick-studio]")) {
    el.setAttribute("aria-checked", "false");
  }
}

function syncThemeMeta(paperKey, studioPreset = null) {
  const meta = THEMES[paperKey] || THEMES.obsidian;
  const twinMeta = THEMES[meta.twin];
  root.dataset.family = studioPreset ? studioPreset.family : meta.family;
  const displayLabel = studioPreset ? studioPreset.name : meta.label;
  const famLabel = studioPreset
    ? (studioPreset.family === "waves" ? "Waves" : studioPreset.family === "graffiti" ? "Graffiti" : "Math Paper")
    : meta.familyLabel;

  for (const el of document.querySelectorAll("[data-theme-upper]")) el.textContent = displayLabel.toUpperCase();
  for (const el of document.querySelectorAll("[data-family-label]")) el.textContent = famLabel.toUpperCase();
  const twinLabelEl = document.querySelector("[data-twin-label]");
  const twinTargetEl = document.querySelector("[data-twin-target]");
  if (twinLabelEl) twinLabelEl.textContent = meta.light ? "Dark" : "Light";
  if (twinTargetEl && twinMeta) twinTargetEl.textContent = `To ${twinMeta.label}`;

  const fDisp = document.querySelector("[data-font-display]");
  const fSans = document.querySelector("[data-font-sans]");
  const fMono = document.querySelector("[data-font-mono]");
  if (fDisp) fDisp.textContent = meta.fonts[0];
  if (fSans) fSans.textContent = meta.fonts[1];
  if (fMono) fMono.textContent = meta.fonts[2];

  const stShader = document.querySelector("[data-stat-shader]");
  const stFamily = document.querySelector("[data-stat-family]");
  if (stShader) stShader.textContent = (studioPreset ? studioPreset.family : meta.family) === "waves" ? "waves.glsl" : "walls.glsl";
  if (stFamily) stFamily.textContent = famLabel;

  requestAnimationFrame(() => applyCursor(currentCursor));
}

function setPaper(paper, quiet = false) {
  if (!VALID_PAPERS.includes(paper)) return;
  clearStudioOverrides();
  root.dataset.paper = paper;
  try { localStorage.setItem("postlinux-paper", paper); } catch {}
  waves?.setPaper(paper);
  for (const el of document.querySelectorAll("[data-pick-paper]")) {
    el.setAttribute("aria-checked", String(el.dataset.pickPaper === paper));
  }
  syncThemeMeta(paper, null);
  if (!quiet) {
    osd(`Theme · ${THEMES[paper].label}`);
    logEvent(`Theme: ${THEMES[paper].label}`, `${THEMES[paper].familyLabel} · ${THEMES[paper].shader}`);
  }
}

function setStudio(key, quiet = false) {
  const preset = STUDIO_PRESETS[key];
  if (!preset) return;
  activeStudio = key;
  root.dataset.paper = preset.base;
  root.style.setProperty("--accent", preset.primary);
  root.style.setProperty("--on-accent", preset.dark ? "#0d1117" : "#ffffff");
  root.style.setProperty("--bg", preset.surface);
  root.style.setProperty("--ink", preset.ink);
  waves?.setPaper(key);
  for (const el of document.querySelectorAll("[data-pick-paper]")) el.setAttribute("aria-checked", "false");
  for (const el of document.querySelectorAll("[data-pick-studio]")) {
    el.setAttribute("aria-checked", String(el.dataset.pickStudio === key));
  }
  syncThemeMeta(preset.base, preset);
  if (!quiet) {
    osd(`Theme Studio · ${preset.name}`);
    logEvent(`Theme Studio: ${preset.name}`, `Base ${THEMES[preset.base].label}`);
  }
}

function setMotion(motion, quiet = false) {
  if (!VALID_MOTION.includes(motion)) return;
  root.dataset.motion = motion;
  try { localStorage.setItem("postlinux-motion", motion); } catch {}
  waves?.setMotion(motion);
  for (const el of document.querySelectorAll("[data-pick-motion]")) {
    el.setAttribute("aria-checked", String(el.dataset.pickMotion === motion));
  }
  const mState = document.querySelector("[data-motion-state]");
  const label = motion[0].toUpperCase() + motion.slice(1);
  if (mState) mState.textContent = label;
  if (!quiet) {
    osd(`Motion · ${label}`);
    logEvent("Motion", label);
  }
}

// ------------------------------------------------------------------ Input Mode Nexus
let currentInput = "pointer";
function setInputMode(mode, quiet = false) {
  if (!VALID_INPUTS.includes(mode)) return;
  currentInput = mode;
  root.dataset.input = mode;
  for (const el of document.querySelectorAll("[data-pick-input]")) {
    el.setAttribute("aria-checked", String(el.dataset.pickInput === mode));
  }
  for (const icon of document.querySelectorAll("[data-mode-icon]")) {
    icon.hidden = icon.dataset.modeIcon !== mode;
  }
  const palMode = document.querySelector("[data-palette-mode]");
  if (palMode) palMode.textContent = mode.toUpperCase();
  if (!quiet) {
    const cap = mode[0].toUpperCase() + mode.slice(1);
    osd(`Input mode · ${cap}`);
    logEvent(`Input mode: ${cap}`, "System Nexus");
  }
}

setPaper(root.dataset.paper || "obsidian", true);
setMotion(root.dataset.motion || "fluid", true);
setInputMode("pointer", true);

document.addEventListener("click", (e) => {
  const p = e.target.closest("[data-pick-paper]");
  if (p) { setPaper(p.dataset.pickPaper); return; }
  const s = e.target.closest("[data-pick-studio]");
  if (s) { setStudio(s.dataset.pickStudio); return; }
  const m = e.target.closest("[data-pick-motion]");
  if (m) { setMotion(m.dataset.pickMotion); return; }
  const inp = e.target.closest("[data-pick-input]");
  if (inp) { setInputMode(inp.dataset.pickInput); return; }
  const cur = e.target.closest("[data-pick-cursor]");
  if (cur) {
    applyCursor(cur.dataset.pickCursor);
    osd(`Pointer · ${cur.dataset.pickCursor[0].toUpperCase() + cur.dataset.pickCursor.slice(1)}`);
  }
});

document.querySelector("[data-cycle-input]")?.addEventListener("click", () => {
  const idx = VALID_INPUTS.indexOf(currentInput);
  setInputMode(VALID_INPUTS[(idx + 1) % VALID_INPUTS.length]);
});

// ------------------------------------------------------------------ Clocks & Dates
const dateFmt = new Intl.DateTimeFormat("en-US", { weekday: "long", month: "long", day: "numeric" });
function updateClocks() {
  const now = new Date();
  const hh = String(now.getHours()).padStart(2, "0");
  const mm = String(now.getMinutes()).padStart(2, "0");
  const dStr = dateFmt.format(now);
  for (const el of document.querySelectorAll("[data-clock]")) el.textContent = `${hh}:${mm}`;
  for (const el of document.querySelectorAll("[data-date]")) el.textContent = dStr;
}
updateClocks();
setInterval(updateClocks, 15000);

// Live GPU FPS telemetry for Vitals
setInterval(() => {
  if (!waves) return;
  const { fps, frameMs } = waves.stats();
  const f1 = document.querySelector("[data-stat-fps]");
  const f2 = document.querySelector("[data-stat-ms]");
  const hf = document.querySelector("[data-hover-fps]");
  if (f1) f1.textContent = `${fps} fps`;
  if (f2) f2.textContent = `${frameMs.toFixed(1)} ms / frame`;
  if (hf) hf.textContent = `${fps} fps · ${frameMs.toFixed(1)} ms`;
}, 900);

// ------------------------------------------------------------------ Stage: Sign-in <-> Desktop
let firstSignIn = true;
function enterDesktop() {
  root.dataset.stage = "desktop";
  closeSigninPopovers();
  waves?.riseAgain();
  if (firstSignIn) {
    firstSignIn = false;
    setTimeout(() => sayBalloon("Welcome to Monolito Shell · try all 8 themes in Control center", 6500), 900);
  }
}

function lockToSignIn() {
  closePane();
  closeContext();
  root.dataset.stage = "signin";
  const pw = document.querySelector("[data-pw-input]");
  if (pw) { pw.value = ""; setTimeout(() => pw.focus(), 220); }
}

if (params.get("stage") === "desktop") {
  firstSignIn = false;
  root.dataset.stage = "desktop";
}
const initPane = params.get("pane");
if (initPane && ["apps", "search", "control", "settings", "audio", "vitals", "calendar", "power"].includes(initPane)) {
  setTimeout(() => togglePane(initPane), 80);
}

// ------------------------------------------------------------------ Sign-in Screen Controls
const signinForm = document.querySelector("[data-signin-form]");
const pwInput = document.querySelector("[data-pw-input]");
const pwEye = document.querySelector("[data-pw-eye]");
const signinBox = document.querySelector("[data-signin-box]");
const signinHint = document.querySelector("[data-signin-hint]");
const signinSub = document.querySelector("[data-signin-sub]");
const signinPopovers = [...document.querySelectorAll("[data-signin-popover]")];

function closeSigninPopovers() {
  for (const p of signinPopovers) p.hidden = true;
}
function toggleSigninPopover(name) {
  for (const p of signinPopovers) {
    p.hidden = p.dataset.signinPopover === name ? !p.hidden : true;
  }
}

pwEye?.addEventListener("click", () => {
  if (!pwInput) return;
  const show = pwInput.type === "password";
  pwInput.type = show ? "text" : "password";
  pwEye.setAttribute("aria-label", show ? "Hide password" : "Show password");
});

signinForm?.addEventListener("submit", (e) => {
  e.preventDefault();
  const val = (pwInput?.value || "").trim();
  if (!val || val.toLowerCase() === "guest") {
    if (pwInput) pwInput.value = "";
    if (signinSub) signinSub.textContent = "Sign in to Shell";
    if (signinHint) signinHint.textContent = "Press Enter or click Sign in · password: guest";
    enterDesktop();
  } else {
    if (signinSub) signinSub.textContent = "Wrong password — try \"guest\" or leave blank";
    if (signinBox) {
      signinBox.classList.remove("shake");
      void signinBox.offsetWidth;
      signinBox.classList.add("shake");
    }
  }
});

document.querySelector("[data-access-btn]")?.addEventListener("click", () => {
  const idx = VALID_MOTION.indexOf(root.dataset.motion || "fluid");
  setMotion(VALID_MOTION[(idx + 1) % VALID_MOTION.length]);
});

document.querySelector("[data-signin-theme-btn]")?.addEventListener("click", (e) => {
  e.stopPropagation();
  toggleSigninPopover("themes");
});
document.querySelector("[data-session-btn]")?.addEventListener("click", (e) => {
  e.stopPropagation();
  toggleSigninPopover("sessions");
});

for (const row of document.querySelectorAll("[data-pick-session]")) {
  row.addEventListener("click", () => {
    const val = row.dataset.pickSession;
    for (const r of document.querySelectorAll("[data-pick-session]")) r.setAttribute("aria-selected", String(r === row));
    const lbl = document.querySelector("[data-session-label]");
    if (lbl) lbl.textContent = val.replace(" (SABOR)", "");
    closeSigninPopovers();
    osd(`Session · ${val}`);
  });
}

document.addEventListener("click", (e) => {
  if (!e.target.closest(".signin-popover, [data-signin-theme-btn], [data-session-btn]")) {
    closeSigninPopovers();
  }
});

// ------------------------------------------------------------------ Workspaces, Windows & Frosted Panes
const panes = [...document.querySelectorAll(".shell-pane[data-pane]")];
const windows = [...document.querySelectorAll(".shell-window[data-window]")];
const dockBtns = [...document.querySelectorAll(".dock-btn, .dock-clock")];
const ambientEl = document.querySelector("[data-ambient-clock]");
const wsContainer = document.querySelector("[data-workspaces]");
const wsAddBtn = document.querySelector("[data-ws-add]");

let activePane = null;
let zTop = 25;
let focusedWin = null;
let activeWs = 1;
let wsCount = 1;
const openSet = new Set();

function wsSigilSvg(wsNum) {
  const winsOnWs = windows.filter((w) => openSet.has(w.dataset.window) && Number(w.dataset.ws) === wsNum);
  if (winsOnWs.length === 0) {
    return `<svg class="ws-sigil" viewBox="0 0 24 24" fill="none"><circle cx="12" cy="12" r="7" stroke="currentColor" stroke-width="1.5" stroke-dasharray="5 3"/><circle cx="12" cy="12" r="2" fill="currentColor" opacity=".75"/></svg>`;
  }
  if (winsOnWs.length === 1) {
    return `<svg class="ws-sigil" viewBox="0 0 24 24" fill="none"><rect x="6" y="6" width="12" height="12" rx="3" stroke="currentColor" stroke-width="1.6"/><circle cx="12" cy="12" r="2.2" fill="currentColor"/></svg>`;
  }
  return `<svg class="ws-sigil" viewBox="0 0 24 24" fill="none"><polygon points="12,4 20,12 12,20 4,12" stroke="currentColor" stroke-width="1.55" stroke-linejoin="round"/><circle cx="12" cy="12" r="2.5" fill="currentColor"/></svg>`;
}

function renderWorkspaces() {
  if (!wsContainer || !wsAddBtn) return;
  for (const old of wsContainer.querySelectorAll(".ws-btn")) old.remove();
  for (let i = 1; i <= wsCount; i++) {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "dock-btn ws-btn";
    btn.dataset.wsPick = String(i);
    btn.dataset.active = String(i === activeWs);
    const hasOpen = windows.some((w) => openSet.has(w.dataset.window) && Number(w.dataset.ws) === i);
    btn.dataset.open = String(hasOpen && i !== activeWs);
    btn.setAttribute("aria-label", `Workspace ${i}`);
    btn.innerHTML = `<span class="dock-tip">Workspace ${i}</span>${wsSigilSvg(i)}`;
    btn.addEventListener("click", () => switchWorkspace(i));
    wsContainer.insertBefore(btn, wsAddBtn);
  }
  wsAddBtn.hidden = wsCount >= 4;
}

function syncAmbient() {
  if (!ambientEl) return;
  const anyVisible = windows.some((w) => !w.hidden) || Boolean(activePane);
  ambientEl.classList.toggle("dimmed", anyVisible);
}

function syncDock() {
  root.classList.toggle("pane-open", Boolean(activePane));
  for (const b of dockBtns) {
    const p = b.dataset.openPane;
    const w = b.dataset.openWindow;
    if (p) {
      b.dataset.active = String(activePane === p);
      b.dataset.open = String(activePane === p);
    } else if (w) {
      const isOpen = openSet.has(w);
      const el = windows.find((x) => x.dataset.window === w);
      const onThisWs = el ? Number(el.dataset.ws) === activeWs : false;
      b.dataset.open = String(isOpen);
      b.dataset.active = String(isOpen && onThisWs && focusedWin === w);
    }
  }
  for (const win of windows) {
    win.dataset.focused = String(!win.hidden && focusedWin === win.dataset.window);
  }
  renderWorkspaces();
  syncAmbient();
}

function switchWorkspace(n) {
  if (n < 1 || n > wsCount) return;
  activeWs = n;
  closePane();
  for (const win of windows) {
    win.hidden = !(openSet.has(win.dataset.window) && Number(win.dataset.ws) === activeWs);
  }
  const visible = windows.filter((w) => !w.hidden).sort((a, b) => (+b.style.zIndex || 0) - (+a.style.zIndex || 0));
  focusedWin = visible[0]?.dataset.window || null;
  syncDock();
  osd(`Workspace ${n}`);
}

wsAddBtn?.addEventListener("click", () => {
  if (wsCount < 4) {
    wsCount += 1;
    switchWorkspace(wsCount);
  }
});

function closePane() {
  activePane = null;
  for (const p of panes) p.hidden = true;
  syncDock();
}

function togglePane(name) {
  closeContext();
  if (balloonEl) balloonEl.hidden = true;
  const next = activePane === name ? null : name;
  activePane = next;
  for (const p of panes) p.hidden = p.dataset.pane !== next;
  syncDock();
  if (next === "search") {
    const input = document.querySelector(".pane-search-input");
    if (input) { input.value = ""; renderSearch(""); setTimeout(() => input.focus(), 40); }
  }
  if (next === "apps") {
    const f = document.querySelector("[data-apps-filter]");
    if (f) { f.value = ""; renderAppsGrid(); }
  }
}

function placeWindow(el, index) {
  if (el.dataset.placed) return;
  el.dataset.placed = "1";
  const w = Math.min(620, innerWidth - 32);
  const left = Math.max(16, Math.round((innerWidth - w) / 2 + (index % 3 - 1) * 32));
  const top = Math.max(24, Math.round(Math.min(innerHeight * 0.11, 78) + (index % 3) * 24));
  el.style.left = `${left}px`;
  el.style.top = `${top}px`;
}

function focusWindow(name) {
  const el = windows.find((x) => x.dataset.window === name);
  if (!el || el.hidden) return;
  zTop += 1;
  el.style.zIndex = String(zTop);
  focusedWin = name;
  syncDock();
}

function openWindow(name) {
  const el = windows.find((x) => x.dataset.window === name);
  if (!el) return;
  closePane();
  closeContext();
  if (balloonEl) balloonEl.hidden = true;
  el.dataset.ws = String(activeWs);
  openSet.add(name);
  placeWindow(el, windows.indexOf(el));
  el.hidden = false;
  focusWindow(name);
  if (name === "cli") setTimeout(() => document.querySelector("[data-term-input]")?.focus(), 40);
}

function closeWindow(name) {
  const el = windows.find((x) => x.dataset.window === name);
  if (!el) return;
  openSet.delete(name);
  el.hidden = true;
  if (focusedWin === name) {
    const remaining = windows.filter((x) => !x.hidden).sort((a, b) => (+b.style.zIndex || 0) - (+a.style.zIndex || 0));
    focusedWin = remaining[0]?.dataset.window || null;
  }
  syncDock();
}

for (const b of dockBtns) {
  if (b.dataset.openPane) b.addEventListener("click", () => togglePane(b.dataset.openPane));
  if (b.dataset.openWindow) {
    b.addEventListener("click", () => {
      const w = b.dataset.openWindow;
      const el = windows.find((x) => x.dataset.window === w);
      if (el && !el.hidden && focusedWin === w) closeWindow(w);
      else openWindow(w);
    });
  }
}

for (const c of document.querySelectorAll(".pane-close")) c.addEventListener("click", closePane);
for (const c of document.querySelectorAll(".win-close")) {
  c.addEventListener("click", () => closeWindow(c.closest(".shell-window").dataset.window));
}
for (const btn of document.querySelectorAll("[data-launch-win]")) {
  btn.addEventListener("click", () => openWindow(btn.dataset.launchWin));
}
for (const btn of document.querySelectorAll("[data-launch-pane]")) {
  btn.addEventListener("click", () => togglePane(btn.dataset.launchPane));
}
document.querySelector("[data-lock-btn]")?.addEventListener("click", lockToSignIn);

// Draggable windows
for (const win of windows) {
  win.addEventListener("pointerdown", () => focusWindow(win.dataset.window));
  const bar = win.querySelector(".win-bar");
  if (!bar) continue;
  bar.addEventListener("pointerdown", (e) => {
    if (e.target.closest("button") || innerWidth <= 820) return;
    const rect = win.getBoundingClientRect();
    const ox = e.clientX - rect.left;
    const oy = e.clientY - rect.top;
    bar.setPointerCapture(e.pointerId);
    const onMove = (ev) => {
      const nx = Math.min(Math.max(8, ev.clientX - ox), innerWidth - rect.width - 8);
      const ny = Math.min(Math.max(8, ev.clientY - oy), innerHeight - 115);
      win.style.left = `${nx}px`;
      win.style.top = `${ny}px`;
    };
    const onUp = () => {
      bar.removeEventListener("pointermove", onMove);
      bar.removeEventListener("pointerup", onUp);
      bar.removeEventListener("pointercancel", onUp);
    };
    bar.addEventListener("pointermove", onMove);
    bar.addEventListener("pointerup", onUp);
    bar.addEventListener("pointercancel", onUp);
  });
}

// ------------------------------------------------------------------ Right-Click Dock Context Menu ("The dock's hands")
const ctxMenu = document.querySelector("[data-dock-context]");
function closeContext() {
  if (ctxMenu) ctxMenu.hidden = true;
}

const CTX_ITEMS = {
  apps: [
    { label: "All apps", detail: "Vitrine", run: () => togglePane("apps") },
    { label: "Control center", detail: "Quick tiles", run: () => togglePane("control") },
    { label: "Shell Settings", detail: "Alt + ,", run: () => togglePane("settings") },
    { label: "Leave", detail: "Lock / Sign in", run: () => togglePane("power") },
  ],
  search: [
    { label: "Command Palette", detail: "/", run: () => togglePane("search") },
    { label: "Open CLI", detail: "Alt + Enter", run: () => openWindow("cli") },
  ],
  board: [
    { label: "Arrows universe", detail: "Morphisms", run: () => { selectBoardScene("arrows"); openWindow("board"); } },
    { label: "SABOR Form", detail: "Desktop law", run: () => { selectBoardScene("sabor"); openWindow("board"); } },
    { label: "λ Reduce", detail: "Sugar Syntax", run: () => { selectBoardScene("lambda"); openWindow("board"); } },
  ],
  cli: [
    { label: "Open CLI", detail: "Shell prompt", run: () => openWindow("cli") },
    { label: "Run neofetch", detail: "System info", run: () => { openWindow("cli"); runCommand("neofetch"); } },
  ],
  money: [
    { label: "Open Money", detail: "Demo ledger", run: () => openWindow("money") },
    { label: "Close window", detail: "", run: () => closeWindow("money") },
  ],
  notes: [
    { label: "Post Linux Soul", detail: "SOUL.md", run: () => { selectNote("soul"); openWindow("notes"); } },
    { label: "Themes & SABOR", detail: "8 themes", run: () => { selectNote("themes"); openWindow("notes"); } },
    { label: "Scratchpad", detail: "Local note", run: () => { selectNote("scratch"); openWindow("notes"); } },
  ],
};

for (const btn of document.querySelectorAll("[data-ctx]")) {
  btn.addEventListener("contextmenu", (e) => {
    e.preventDefault();
    if (!ctxMenu) return;
    closePane();
    const list = CTX_ITEMS[btn.dataset.ctx] || [];
    ctxMenu.innerHTML = "";
    for (const item of list) {
      const el = document.createElement("button");
      el.type = "button";
      el.className = "pop-row";
      el.innerHTML = `<span>${item.label}</span><small>${item.detail}</small>`;
      el.addEventListener("click", () => { closeContext(); item.run(); });
      ctxMenu.append(el);
    }
    const r = btn.getBoundingClientRect();
    ctxMenu.style.left = `${Math.min(Math.max(12, r.left - 60), innerWidth - 224)}px`;
    ctxMenu.hidden = false;
  });
}

// Click bare wallpaper closes panes & context menu
document.addEventListener("pointerdown", (e) => {
  if (root.dataset.stage !== "desktop") return;
  if (ctxMenu && !ctxMenu.hidden && !e.target.closest(".dock-context")) closeContext();
  if (activePane && !e.target.closest(".shell-pane, .dock-btn, .dock-clock, .dock-balloon")) closePane();
});

// Keyboard shortcuts
addEventListener("keydown", (e) => {
  if (e.key === "Escape") {
    if (ctxMenu && !ctxMenu.hidden) { closeContext(); return; }
    if (activePane) { closePane(); return; }
    if (focusedWin) { closeWindow(focusedWin); return; }
  }
  if (root.dataset.stage !== "desktop") return;
  if (e.key === "/" && !e.target.closest("input, textarea")) {
    e.preventDefault();
    togglePane("search");
  }
  if (e.altKey && e.key === ",") {
    e.preventDefault();
    togglePane("settings");
  }
  if (e.altKey && e.key === "Enter") {
    e.preventDefault();
    openWindow("cli");
  }
  if (e.altKey && ["1", "2", "3", "4"].includes(e.key)) {
    const n = Number(e.key);
    if (n <= wsCount) { e.preventDefault(); switchWorkspace(n); }
  }
});

// ------------------------------------------------------------------ Apps (Vitrine) Pane
const VITRINE_APPS = [
  { name: "Notes", suite: "Mind", icon: `<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><path d="M14 2v6h6M8 13h8M8 17h6"/>`, win: "notes" },
  { name: "CLI", suite: "Workshop", icon: `<path d="m7 11 2-2-2-2M11 13h4"/><rect width="18" height="18" x="3" y="3" rx="2"/>`, win: "cli" },
  { name: "Board", suite: "Workshop", icon: `<path d="M6.5 4.2C8.8 4.2 9.9 5.6 11.4 9.2L16.3 19.2C16.9 20.3 17.7 20.5 18.8 20.0M11.6 10.6L6.0 20.0"/>`, win: "board" },
  { name: "Money", suite: "Desk", icon: `<path d="M19 7V4a1 1 0 0 0-1-1H5a2 2 0 0 0 0 4h15a1 1 0 0 1 1 1v4h-3a2 2 0 0 0 0 4h3a1 1 0 0 0 1-1v-2a1 1 0 0 0-1-1"/><path d="M3 5v14a2 2 0 0 0 2 2h15a1 1 0 0 0 1-1v-4"/>`, win: "money" },
  { name: "Objects", suite: "System", icon: `<path d="M4 20h16a2 2 0 0 0 2-2V8a2 2 0 0 0-2-2h-7.93a2 2 0 0 1-1.66-.9l-.82-1.2A2 2 0 0 0 7.93 3H4a2 2 0 0 0-2 2v13c0 1.1.9 2 2 2Z"/>`, win: "files" },
  { name: "Web", suite: "System", icon: `<circle cx="12" cy="12" r="9"/><path d="m16 8-2 6-6 2 2-6 6-2Z"/>`, win: "web" },
  { name: "Settings", suite: "System", icon: `<path d="M4 21v-7M4 10V3M12 21v-9M12 8V3M20 21v-5M20 12V3M2 14h4M10 8h4M18 16h4"/>`, pane: "settings" },
  { name: "Control", suite: "System", icon: `<rect x="3" y="4" width="18" height="7" rx="3"/><rect x="3" y="13" width="18" height="7" rx="3"/>`, pane: "control" },
  { name: "Audio", suite: "Media", icon: `<path d="M3 10v4M7 7v10M12 4v16M17 7v10M21 10v4"/>`, pane: "audio" },
  { name: "Vitals", suite: "Workshop", icon: `<path d="M22 12h-2.48a2 2 0 0 0-1.93 1.46l-2.35 8.36a.25.25 0 0 1-.48 0L9.24 2.18a.25.25 0 0 0-.48 0l-2.35 8.36A2 2 0 0 1 4.49 12H2"/>`, pane: "vitals" },
  { name: "Calendar", suite: "Desk", icon: `<rect x="3" y="4" width="18" height="18" rx="2"/><path d="M16 2v4M8 2v4M3 10h18"/>`, pane: "calendar" },
  { name: "postlinux.org", suite: "Workshop", icon: `<path d="M7 17 17 7M7 7h10v10"/>`, href: "https://postlinux.org" },
];

const appsGrid = document.querySelector("[data-apps-grid]");
const appsFilter = document.querySelector("[data-apps-filter]");
let appsTab = "all";

function renderAppsGrid() {
  if (!appsGrid) return;
  const q = (appsFilter?.value || "").trim().toLowerCase();
  const list = VITRINE_APPS.filter((a) => {
    if (appsTab === "workshop" && a.suite !== "Workshop") return false;
    return !q || `${a.name} ${a.suite}`.toLowerCase().includes(q);
  });
  appsGrid.innerHTML = "";
  for (const a of list) {
    const el = document.createElement(a.href ? "a" : "button");
    el.className = "app-tile";
    if (a.href) { el.href = a.href; el.target = "_blank"; el.rel = "noopener noreferrer"; }
    else el.type = "button";
    el.innerHTML = `<span class="app-tile-icon"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round">${a.icon}</svg></span><span>${a.name}</span>`;
    if (a.win) el.addEventListener("click", () => openWindow(a.win));
    if (a.pane) el.addEventListener("click", () => togglePane(a.pane));
    appsGrid.append(el);
  }
}
renderAppsGrid();
appsFilter?.addEventListener("input", renderAppsGrid);
for (const tab of document.querySelectorAll("[data-apps-tab]")) {
  tab.addEventListener("click", () => {
    appsTab = tab.dataset.appsTab;
    for (const t of document.querySelectorAll("[data-apps-tab]")) t.setAttribute("aria-selected", String(t === tab));
    renderAppsGrid();
  });
}

// ------------------------------------------------------------------ Command Palette (Search)
const searchInput = document.querySelector(".pane-search-input");
const searchResults = document.querySelector("[data-search-results]");
const shortcutsGrid = document.querySelector("[data-palette-shortcuts]");
const paletteLabel = document.querySelector("[data-palette-label]");

function buildCommands() {
  const cur = root.dataset.paper || "obsidian";
  const twin = THEMES[cur]?.twin || "guava";
  return [
    { name: "Switch to keyboard mode", tag: "Input", run: () => { setInputMode("keyboard"); closePane(); } },
    { name: "Switch to gamepad mode", tag: "Input", run: () => { setInputMode("gamepad"); closePane(); } },
    { name: "Switch to pointer mode", tag: "Input", run: () => { setInputMode("pointer"); closePane(); } },
    { name: `Theme: ${THEMES[twin].label}`, tag: THEMES[twin].familyLabel, run: () => { setPaper(twin); closePane(); } },
    ...VALID_PAPERS.map((k) => ({ name: `Theme: ${THEMES[k].label}`, tag: THEMES[k].familyLabel, run: () => { setPaper(k); closePane(); } })),
    ...Object.entries(STUDIO_PRESETS).map(([k, v]) => ({ name: `Studio: ${v.name}`, tag: "Theme Studio", run: () => { setStudio(k); closePane(); } })),
    { name: "Open Control center", tag: "Shell", run: () => togglePane("control") },
    { name: "Open Shell Settings", tag: "Shell", run: () => togglePane("settings") },
    { name: "Open CLI", tag: "Terminal", run: () => openWindow("cli") },
    { name: "Open Board (λ)", tag: "Sugar Syntax", run: () => openWindow("board") },
    { name: "Open Money", tag: "Ledger", run: () => openWindow("money") },
    { name: "Open Notes", tag: "Post Linux", run: () => openWindow("notes") },
    { name: "postlinux.org", tag: "Web ↗", href: "https://postlinux.org" },
    { name: "postlinux.com", tag: "Web ↗", href: "https://postlinux.com" },
    { name: "monolito.dev", tag: "Web ↗", href: "https://monolito.dev" },
  ];
}

function renderSearch(q = "") {
  if (!searchResults) return;
  const term = q.trim().toLowerCase();
  const all = buildCommands();
  if (shortcutsGrid) shortcutsGrid.hidden = Boolean(term);
  if (paletteLabel) paletteLabel.textContent = term ? "RESULTS" : "COMMANDS";
  const list = term
    ? all.filter((c) => `${c.name} ${c.tag}`.toLowerCase().includes(term)).slice(0, 7)
    : [
        all.find((c) => c.name.includes(currentInput === "keyboard" ? "pointer" : "keyboard")),
        all.find((c) => c.name.includes("gamepad")),
        all[3],
        all.find((c) => c.name === "Theme: Neon Concrete"),
        all.find((c) => c.name === "Theme: Vellum Cream"),
      ].filter(Boolean);

  searchResults.innerHTML = "";
  if (!list.length) {
    searchResults.innerHTML = `<div class="pane-search-row"><span>No matching command or app.</span><small>0</small></div>`;
    return;
  }
  for (const item of list) {
    const el = document.createElement(item.href ? "a" : "button");
    el.className = "pane-search-row";
    if (item.href) { el.href = item.href; el.target = "_blank"; el.rel = "noopener noreferrer"; }
    else el.type = "button";
    el.innerHTML = `<span>${item.name}</span><small>${item.tag}</small>`;
    if (item.run) el.addEventListener("click", item.run);
    searchResults.append(el);
  }
}
renderSearch();
searchInput?.addEventListener("input", (e) => renderSearch(e.target.value));

// ------------------------------------------------------------------ Control Center Quick Tiles & Settings Rail
let wifiOn = true;
let muted = false;
let volume = 64;

function syncAudioUi() {
  const pct = muted ? 0 : volume;
  const sState = document.querySelector("[data-sound-state]");
  const vPct = document.querySelector("[data-vol-pct]");
  const vSlider = document.querySelector("[data-vol-slider]");
  if (sState) sState.textContent = muted ? "Muted" : `${pct}%`;
  if (vPct) vPct.textContent = `${pct}%`;
  if (vSlider) vSlider.value = String(pct);
  const qt = document.querySelector('[data-qtile="sound"]');
  if (qt) qt.classList.toggle("active", !muted && pct > 0);
}

document.querySelector('[data-qtile="wifi"]')?.addEventListener("click", (e) => {
  wifiOn = !wifiOn;
  e.currentTarget.classList.toggle("active", wifiOn);
  const el = document.querySelector("[data-wifi-state]");
  if (el) el.textContent = wifiOn ? "Connected" : "Offline";
  osd(`Wi-Fi · ${wifiOn ? "Connected" : "Off"}`);
});
document.querySelector('[data-qtile="sound"]')?.addEventListener("click", () => {
  muted = !muted;
  syncAudioUi();
  osd(muted ? "Sound · Muted" : `Volume · ${volume}%`);
});
document.querySelector('[data-qtile="motion"]')?.addEventListener("click", () => {
  const idx = VALID_MOTION.indexOf(root.dataset.motion || "fluid");
  setMotion(VALID_MOTION[(idx + 1) % VALID_MOTION.length]);
});
document.querySelector('[data-qtile="twin"]')?.addEventListener("click", () => {
  const cur = root.dataset.paper || "obsidian";
  setPaper(THEMES[cur]?.twin || "porcelain");
});

// Sound & Media mixer
let mediaPlaying = false;
const mediaBtn = document.querySelector("[data-media-toggle]");
const mediaState = document.querySelector("[data-media-state]");
function toggleMedia() {
  mediaPlaying = !mediaPlaying;
  if (mediaBtn) mediaBtn.textContent = mediaPlaying ? "Pause" : "Play";
  if (mediaState) mediaState.textContent = mediaPlaying ? "Playing · Vitrola" : "Paused · Vitrola";
  osd(mediaPlaying ? "Playing · Still Waves" : "Paused · Still Waves");
}
mediaBtn?.addEventListener("click", toggleMedia);
document.querySelector('[data-open-pane="audio"]')?.addEventListener("auxclick", (e) => {
  if (e.button === 1) { e.preventDefault(); toggleMedia(); }
});
document.querySelector("[data-mute-btn]")?.addEventListener("click", () => {
  muted = !muted;
  syncAudioUi();
  osd(muted ? "Sound · Muted" : `Volume · ${volume}%`);
});
document.querySelector("[data-vol-slider]")?.addEventListener("input", (e) => {
  volume = Number(e.target.value);
  muted = volume === 0;
  syncAudioUi();
});
for (const sink of document.querySelectorAll("[data-pick-sink]")) {
  sink.addEventListener("click", () => {
    for (const s of document.querySelectorAll("[data-pick-sink]")) s.setAttribute("aria-selected", String(s === sink));
    osd(`Output · ${sink.dataset.pickSink}`);
  });
}

// Settings sidebar navigation & toggles
for (const btn of document.querySelectorAll("[data-settings-page]")) {
  btn.addEventListener("click", () => {
    const target = btn.dataset.settingsPage;
    for (const b of document.querySelectorAll("[data-settings-page]")) {
      if (b === btn) b.setAttribute("aria-current", "page");
      else b.removeAttribute("aria-current");
    }
    for (const pg of document.querySelectorAll("[data-for-settings]")) {
      pg.hidden = pg.dataset.forSettings !== target;
    }
  });
}
document.querySelector("[data-toggle-ambient]")?.addEventListener("click", (e) => {
  const on = e.currentTarget.getAttribute("aria-pressed") !== "true";
  e.currentTarget.setAttribute("aria-pressed", String(on));
  ambientEl?.classList.toggle("hidden-opt", !on);
});
document.querySelector("[data-toggle-balloons]")?.addEventListener("click", (e) => {
  balloonsEnabled = e.currentTarget.getAttribute("aria-pressed") !== "true";
  e.currentTarget.setAttribute("aria-pressed", String(balloonsEnabled));
  if (!balloonsEnabled && balloonEl) balloonEl.hidden = true;
});

// ------------------------------------------------------------------ Board (λ) Interactive Diagrams
const BOARD_SCENES = {
  arrows: {
    caption: "A → B → C : composition of morphisms inside Sugar Syntax.",
    svg: `<g stroke="currentColor" stroke-width="1.6" fill="none">
      <circle cx="95" cy="95" r="30" opacity=".85"/><circle cx="270" cy="95" r="30" opacity=".85"/><circle cx="445" cy="95" r="30" opacity=".85"/>
      <path d="M128 95 H235 M226 88 L236 95 L226 102" stroke="var(--accent)"/>
      <path d="M303 95 H410 M401 88 L411 95 L401 102" stroke="var(--accent)"/>
      <path d="M110 66 Q270 8 430 66" stroke-dasharray="5 4" opacity=".65"/>
    </g>
    <g fill="currentColor" font-family="var(--mono)" font-size="14" text-anchor="middle">
      <text x="95" y="100">A</text><text x="270" y="100">B</text><text x="445" y="100">C</text>
      <text x="182" y="82" font-size="11" fill="var(--accent)">f</text><text x="357" y="82" font-size="11" fill="var(--accent)">g</text><text x="270" y="29" font-size="11">g ∘ f</text>
    </g>`,
  },
  sabor: {
    caption: "SABOR law: read(draw(Form)) == Form across Shell, Hyprland, GNOME & Plasma.",
    svg: `<g stroke="currentColor" stroke-width="1.5" fill="none">
      <rect x="46" y="64" width="130" height="62" rx="14" stroke="var(--accent)"/>
      <rect x="354" y="26" width="140" height="36" rx="10" opacity=".8"/>
      <rect x="354" y="77" width="140" height="36" rx="10" opacity=".8"/>
      <rect x="354" y="128" width="140" height="36" rx="10" opacity=".8"/>
      <path d="M176 95 C245 95 270 44 352 44 M176 95 H352 M176 95 C245 95 270 146 352 146" opacity=".7"/>
    </g>
    <g fill="currentColor" font-family="var(--mono)" font-size="12" text-anchor="middle">
      <text x="111" y="99">Desktop Form</text>
      <text x="424" y="48">Monolito Shell</text><text x="424" y="99">Hyprland</text><text x="424" y="150">GNOME / Plasma</text>
    </g>`,
  },
  lambda: {
    caption: "(λx. λy. x) Wave Graffiti  ↦  Wave  ·  pure reduction in Board.",
    svg: `<g stroke="currentColor" stroke-width="1.6" fill="none">
      <path d="M84 48 C100 48 108 60 118 86 L146 142 M119 95 L80 142" stroke="var(--accent)" stroke-width="2.2" stroke-linecap="round"/>
      <path d="M188 96 H312 M302 88 L314 96 L302 104" opacity=".8"/>
      <rect x="342" y="60" width="152" height="72" rx="16" stroke="var(--accent)"/>
    </g>
    <g fill="currentColor" font-family="var(--mono)" font-size="13" text-anchor="middle">
      <text x="250" y="82" font-size="11" opacity=".8">β-step</text>
      <text x="418" y="100">Normal Form</text>
    </g>`,
  },
};

function selectBoardScene(key) {
  const s = BOARD_SCENES[key] || BOARD_SCENES.arrows;
  const svg = document.querySelector("[data-board-svg]");
  const cap = document.querySelector("[data-board-caption]");
  if (svg) svg.innerHTML = s.svg;
  if (cap) cap.textContent = s.caption;
  for (const t of document.querySelectorAll("[data-board-scene]")) {
    t.setAttribute("aria-selected", String(t.dataset.boardScene === key));
  }
}
selectBoardScene("arrows");
for (const t of document.querySelectorAll("[data-board-scene]")) {
  t.addEventListener("click", () => selectBoardScene(t.dataset.boardScene));
}

// ------------------------------------------------------------------ Notes Tabs & Scratchpad
const noteTabs = [...document.querySelectorAll("[data-note-tab]")];
const noteDocs = [...document.querySelectorAll("[data-note-doc]")];
function selectNote(id) {
  for (const t of noteTabs) t.setAttribute("aria-selected", String(t.dataset.noteTab === id));
  for (const d of noteDocs) d.hidden = d.dataset.noteDoc !== id;
}
for (const t of noteTabs) t.addEventListener("click", () => selectNote(t.dataset.noteTab));

const scratch = document.querySelector("[data-scratch]");
if (scratch) {
  try {
    const saved = localStorage.getItem("postlinux-scratch");
    if (saved !== null) scratch.value = saved;
  } catch {}
  scratch.addEventListener("input", () => {
    try { localStorage.setItem("postlinux-scratch", scratch.value); } catch {}
  });
}

for (const row of document.querySelectorAll("[data-open-note]")) {
  row.addEventListener("click", () => {
    selectNote(row.dataset.openNote);
    openWindow("notes");
  });
}

// ------------------------------------------------------------------ Calendar Pane
const calGrid = document.querySelector("[data-cal-grid]");
const calMonth = document.querySelector("[data-cal-month]");
if (calGrid && calMonth) {
  const now = new Date();
  const y = now.getFullYear(), m = now.getMonth(), today = now.getDate();
  calMonth.textContent = new Intl.DateTimeFormat("en", { month: "long", year: "numeric" }).format(now);
  const dows = ["Su", "Mo", "Tu", "We", "Th", "Fr", "Sa"];
  const firstDow = new Date(y, m, 1).getDay();
  const daysInMonth = new Date(y, m + 1, 0).getDate();
  const cells = dows.map((d) => `<span class="dow">${d}</span>`);
  for (let i = 0; i < firstDow; i++) cells.push(`<span></span>`);
  for (let d = 1; d <= daysInMonth; d++) cells.push(`<span class="day${d === today ? " today" : ""}">${d}</span>`);
  calGrid.innerHTML = cells.join("");
}

// ------------------------------------------------------------------ Interactive CLI Window
const termOut = document.querySelector("[data-term-out]");
const termForm = document.querySelector("[data-term-form]");
const termInput = document.querySelector("[data-term-input]");

const VFILES = {
  "SOUL.md":
    "# Post Linux\n\nMonolito as an operating system: a stick you put in a computer,\nand the computer becomes Monolito.\n\n\"The post Linux, the Linux for the era of the end of history,\nof post-truth and postmodernism.\"\n\nStatus: running on Obelisco and Tijolo; public ISO coming soon.",
  "SHELL.md":
    "# Monolito Shell (2026-12-16)\n\nPure-Rust Wayland compositor on Smithay.\n8 living themes across 3 families (Waves, Graffiti, Math Paper) + 6 Theme Studio presets.\nUnified chromeless dock, ambient clock, Control Center, Shell Settings & SABOR Form.",
  "README.md":
    "Welcome to Post Linux OS (browser preview).\nTry: neofetch, theme neon-concrete, theme vellum-cream, studio cyber-sakura, mode keyboard, cursor halo, lock",
};

function printTerm(text) {
  if (!termOut) return;
  termOut.textContent += (termOut.textContent ? "\n" : "") + text;
  termOut.scrollTop = termOut.scrollHeight;
}

function runCommand(raw) {
  const line = raw.trim();
  printTerm(`guest@postlinux:~$ ${line}`);
  if (!line) return;
  const [cmd, ...args] = line.split(/\s+/);
  const arg = args.join(" ").toLowerCase();
  const paper = root.dataset.paper || "obsidian";
  const meta = THEMES[paper] || THEMES.obsidian;
  switch (cmd.toLowerCase()) {
    case "help":
      printTerm([
        "Commands:",
        "  neofetch                      System summary",
        "  theme <key>                   guava | porcelain | iris | obsidian | solar-spray | neon-concrete | vellum-cream | slate-chalk",
        "  studio <preset>               bioluminescent-reef | cyber-sakura | kyoto-ink | solaris-gold | brutalist-vermilion | arctic-glass",
        "  motion <fluid|reduced|still>  Wallpaper motion",
        "  mode <pointer|keyboard|gamepad>  Input mode nexus",
        "  cursor <contour|pebble|needle|halo|system>",
        "  ws <1..4>                     Switch workspace",
        "  ls, cat <file>, lock, clear",
      ].join("\n"));
      break;
    case "neofetch":
      printTerm([
        "  <<  POST LINUX OS · Monolito Shell",
        "  ------------------------------------------",
        "  Base:      NixOS (atomic UEFI stick, soon)",
        "  Shell:     Pure Rust / Smithay (waves.glsl + walls.glsl)",
        `  Theme:     ${activeStudio ? STUDIO_PRESETS[activeStudio].name + " (Studio)" : meta.label} (${meta.familyLabel})`,
        `  Fonts:     ${meta.fonts.join(" · ")}`,
        `  Motion:    ${root.dataset.motion} · Input: ${currentInput} · Pointer: ${currentCursor}`,
        "  Form:      SABOR",
        "  Links:     postlinux.online · postlinux.org · postlinux.com",
      ].join("\n"));
      break;
    case "uname":
      printTerm("PostLinux monolito-shell-rust x86_64/webgl NixOS");
      break;
    case "ls":
      printTerm(Object.keys(VFILES).join("   "));
      break;
    case "cat":
      if (!args[0]) printTerm("usage: cat <file>  (try: cat SOUL.md)");
      else if (VFILES[args[0]]) printTerm(VFILES[args[0]]);
      else printTerm(`cat: ${args[0]}: No such file`);
      break;
    case "theme":
    case "paper":
      if (VALID_PAPERS.includes(arg)) {
        setPaper(arg);
        printTerm(`Theme switched to ${THEMES[arg].label} (${THEMES[arg].familyLabel}).`);
      } else {
        printTerm(`usage: theme <${VALID_PAPERS.join("|")}>`);
      }
      break;
    case "studio":
      if (STUDIO_PRESETS[arg]) {
        setStudio(arg);
        printTerm(`Theme Studio preset applied: ${STUDIO_PRESETS[arg].name}.`);
      } else {
        printTerm(`usage: studio <${Object.keys(STUDIO_PRESETS).join("|")}>`);
      }
      break;
    case "motion":
      if (VALID_MOTION.includes(arg)) {
        setMotion(arg);
        printTerm(`Motion set to ${arg}.`);
      } else {
        printTerm("usage: motion <fluid|reduced|still>");
      }
      break;
    case "mode":
      if (VALID_INPUTS.includes(arg)) {
        setInputMode(arg);
        printTerm(`Input mode set to ${arg}.`);
      } else {
        printTerm("usage: mode <pointer|keyboard|gamepad>");
      }
      break;
    case "cursor":
      if (VALID_CURSORS.includes(arg)) {
        applyCursor(arg);
        osd(`Pointer · ${arg}`);
        printTerm(`Pointer style set to ${arg}.`);
      } else {
        printTerm(`usage: cursor <${VALID_CURSORS.join("|")}>`);
      }
      break;
    case "ws": {
      const n = Number(arg);
      if (n >= 1 && n <= 4) {
        if (n > wsCount) wsCount = n;
        switchWorkspace(n);
        printTerm(`Switched to workspace ${n}.`);
      } else {
        printTerm("usage: ws <1..4>");
      }
      break;
    }
    case "lock":
    case "logout":
      lockToSignIn();
      break;
    case "clear":
      if (termOut) termOut.textContent = "";
      break;
    default:
      printTerm(`${cmd}: command not found (type 'help')`);
  }
}

termForm?.addEventListener("submit", (e) => {
  e.preventDefault();
  if (!termInput) return;
  const cmd = termInput.value;
  termInput.value = "";
  runCommand(cmd);
});

syncDock();
syncAudioUi();
