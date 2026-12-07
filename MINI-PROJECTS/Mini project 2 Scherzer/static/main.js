/* PLEASE DON'T LIE (v2) - front end
   From Mini-Project One: form submit (fetch POST), collective charts (fetch GET), scatter canvas.
   NEW in v2: typing surveillance + live polygraph, behavioural analysis on the receipt,
   the department bulletin (living threshold), and the searchable Archive (fetch GET with conditions).
   AI assistance: Claude (Anthropic) helped write and debug parts of this file. */
const $ = id => document.getElementById(id);
const form = $("intake"), canvas = $("field");
let state = null, mineId = null;

$("moodOut").textContent = form.mood.value;
form.mood.addEventListener("input", () => $("moodOut").textContent = form.mood.value);

form.addEventListener("submit", async e => {
  e.preventDefault();
  $("error").textContent = "";
  try {
    const res = await fetch("/api/submit", {            // FETCH #1: send the user's data
      method: "POST", headers: { "Content-Type": "application/json" },
      // NEW: the answers AND how they were typed
      body: JSON.stringify({ ...Object.fromEntries(new FormData(form)), typing: typingSummary(), replay })
    });
    const out = await res.json();
    if (!res.ok) { $("error").textContent = out.error; return; }
    mineId = out.id;
    showReceipt(out);
    form.reset(); $("moodOut").textContent = form.mood.value;
    resetTracking();
    loadCollective();
  } catch { $("error").textContent = "The server could not file your form. Try again."; }
});

function showReceipt(o) {
  $("receipt").hidden = false;
  $("stamp").textContent = o.status === "cleansed" ? "CLEANSED" : "ACCEPTED";
  $("label").textContent = o.label; $("conf").textContent = o.confidence;
  $("dirt").textContent = o.dirt; $("verdict").textContent = o.verdict;
  $("note").textContent = o.status === "cleansed"
    ? `Flagged: ${o.reasons.join(", ")}. Your data was removed from the model. We kept a copy anyway.`
    : "Your data now helps define what a normal person looks like.";
  // NEW: behavioural analysis
  $("hes").textContent = o.hesitation; $("thr").textContent = o.threshold;
  $("hesBar").style.width = "0%";
  requestAnimationFrame(() => requestAnimationFrame(() => $("hesBar").style.width = o.hesitation + "%"));
  $("hesBar").classList.toggle("over", o.hesitation > o.threshold);
  $("thrMark").style.left = o.threshold + "%";
  const ul = $("accuse"); ul.innerHTML = "";
  o.accusations.forEach((t, i) => {
    const li = document.createElement("li"); li.textContent = t;
    li.style.animationDelay = (0.6 + i * 0.5) + "s"; ul.append(li);
  });
  $("receipt").scrollIntoView({ behavior: "smooth", block: "center" });
}

async function loadCollective() {
  try {
    const res = await fetch("/api/data");                // FETCH #2: retrieve everyone's stored data
    if (!res.ok) throw new Error(res.status);
    state = await res.json();
  } catch { $("summary").textContent = "The file cabinet could not be opened. Is the server running?"; return; }
  // NEW: the bulletin changes with whoever filled out the form recently
  showBulletin(state);
  const c = state.composite;
  $("summary").textContent = state.total === 0
    ? "The file cabinet is empty. Be the first to submit."
    : `Below only use the ${c.n} accepted entries. The ${state.cleansed} cleansed entries of ${state.total} are kept on file but not counted.`
    + (state.mine.length ? ` You have submitted ${state.mine.length} time(s) this session.` : "");

  $("stats").innerHTML = "";
  [["Average age", c.age], ["Average sleep (hours)", c.sleep], ["Average mood (1 to 10)", c.mood]].forEach(([k, v]) => {
    const d = document.createElement("div"), s = document.createElement("span"), b = document.createElement("strong");
    d.className = "stat"; s.textContent = k; b.textContent = v ?? "n/a"; d.append(s, b); $("stats").append(d);
  });
  bars("occBars", c.occupations); bars("cityBars", c.cities); bars("moodBars", c.moods);

  const ul = $("discard"); ul.innerHTML = "";
  const cleansed = state.points.filter(p => p.status === "cleansed").slice(-8).reverse();
  if (!cleansed.length) ul.append(Object.assign(document.createElement("li"), { textContent: "Nobody has been cleansed yet." }));
  cleansed.forEach(p => {
    const li = document.createElement("li"), s = document.createElement("span"), w = document.createElement("span");
    s.textContent = `age ${p.age}, slept ${p.sleep} h`; s.className = "struck";
    w.textContent = p.reasons.length ? "  " + p.reasons.join(", ") : ""; w.className = "why";
    li.append(s, w); ul.append(li);
  });
  const st = $("statements"); st.innerHTML = "";
  (state.statements.length ? state.statements : ["No statements on file."]).forEach(t => {
    const li = document.createElement("li"); li.textContent = t; st.append(li);
  });
  draw();
}

// NEW: the department bulletin: how strict the machine is today (learned from recent visitors)
function showBulletin(s) {
  $("bulletinDate").textContent = new Date().toLocaleDateString("en-CA", { year: "numeric", month: "long", day: "numeric" });
  const mood = $("machineMood");
  mood.textContent = s.machine;
  mood.className = "machine-mood " + s.machine.toLowerCase();
  $("limitNum").textContent = s.threshold;
  $("limitMark").style.left = s.threshold + "%";
  $("watchedNum").textContent = s.watched;  // how many recent visitors the threshold was learned from (max 30)
}

// Horizontal bar chart: pairs = [[name, count], ...]
function bars(id, pairs) {
  const box = $(id); box.innerHTML = "";
  if (!pairs.length) { box.textContent = "No accepted entries yet."; return; }
  const max = Math.max(...pairs.map(p => p[1]));
  pairs.forEach(([name, n]) => {
    const row = document.createElement("div"), b = document.createElement("b"), t = document.createElement("div"),
      i = document.createElement("i"), e = document.createElement("em");
    row.className = "bar"; b.textContent = name; b.title = name; e.textContent = n;
    i.style.width = (n / max * 100) + "%"; t.append(i); row.append(b, t, e); box.append(row);
  });
}

// Scatter: x = age (0-120), y = hours slept (0-24). Axes have ticks and gridlines; no text sits on the data.
function draw() {
  if (!state) return;
  const dpr = window.devicePixelRatio || 1, w = canvas.clientWidth, h = canvas.clientHeight;
  const L = 50, R = 16, T = 12, B = 46;
  canvas.width = w * dpr; canvas.height = h * dpr;
  const g = canvas.getContext("2d"); g.scale(dpr, dpr);
  const X = a => L + a / 120 * (w - L - R), Y = s => h - B - s / 24 * (h - T - B);
  const css = n => getComputedStyle(document.documentElement).getPropertyValue(n);
  g.font = "12px Archivo, sans-serif"; g.lineWidth = 1;
  for (let a = 0; a <= 120; a += 20) {
    g.strokeStyle = "rgba(125,139,128,.3)"; g.beginPath(); g.moveTo(X(a), Y(0)); g.lineTo(X(a), Y(24)); g.stroke();
    g.fillStyle = css("--rule"); g.textAlign = "center"; g.fillText(a, X(a), h - B + 16);
  }
  for (let s = 0; s <= 24; s += 4) {
    g.strokeStyle = "rgba(125,139,128,.3)"; g.beginPath(); g.moveTo(X(0), Y(s)); g.lineTo(X(120), Y(s)); g.stroke();
    g.fillStyle = css("--rule"); g.textAlign = "right"; g.fillText(s, L - 8, Y(s) + 4);
  }
  g.fillStyle = css("--print"); g.textAlign = "center";
  g.fillText("Age (years)", (L + w - R) / 2, h - 10);
  g.save(); g.translate(14, (T + h - B) / 2); g.rotate(-Math.PI / 2); g.fillText("Hours slept", 0, 0); g.restore();

  state.points.forEach(p => {
    g.globalAlpha = .7; g.fillStyle = css(p.status === "cleansed" ? "--stamp" : "--ink");
    const r = 3 + p.mood * 0.7; // dot size = mood the ring marks every entry from this session
    g.beginPath(); g.arc(X(p.age), Y(p.sleep), r, 0, 7); g.fill();
    if (state.mine.includes(p.id)) { g.globalAlpha = 1; g.strokeStyle = css("--print"); g.lineWidth = 2; g.beginPath(); g.arc(X(p.age), Y(p.sleep), r + 5, 0, 7); g.stroke(); }
  });
  const c = state.composite;
  if (c.age !== null) {                                  // + = the Average Person explained in the legend
    g.globalAlpha = 1; g.strokeStyle = css("--print"); g.lineWidth = 2; g.beginPath();
    g.moveTo(X(c.age) - 9, Y(c.sleep)); g.lineTo(X(c.age) + 9, Y(c.sleep));
    g.moveTo(X(c.age), Y(c.sleep) - 9); g.lineTo(X(c.age), Y(c.sleep) + 9); g.stroke();
  }
}
window.addEventListener("resize", draw);
loadCollective();


/* =====================================================================
   NEW: TYPING SURVEILLANCE
   For every watched field: total time focused, longest pause between keys
   (including the pause before the first key), keystrokes, deletions, pasting.
   For the statement we also keep the full rhythm so the Archive can replay it.
   ===================================================================== */
const WATCHED = ["name", "occupation", "city", "age", "sleep", "statement"];
let track = {}, replay = [];
let poly = { level: 0, lastKey: 0, focused: false, trace: [] };

function resetTracking() { track = {}; replay = []; }

WATCHED.forEach(name => {
  const input = form.elements[name];
  input.addEventListener("focus", () => {
    const now = performance.now();
    track[name] = track[name] || { ms: 0, longest: 0, keys: 0, back: 0, pasted: false };
    track[name].focusAt = now; track[name].last = now;
    poly.focused = true; poly.lastKey = now;
  });
  input.addEventListener("blur", () => {
    const t = track[name]; if (!t) return;
    t.ms += performance.now() - t.focusAt;
    poly.focused = false;
  });
  input.addEventListener("keydown", ev => {
    const t = track[name]; if (!t) return;
    const now = performance.now(), gap = now - t.last;
    t.longest = Math.max(t.longest, gap); t.last = now; t.keys++;
    const deleting = ev.key === "Backspace" || ev.key === "Delete";
    if (deleting) t.back++;
    if (name === "statement" && (ev.key.length === 1 || deleting)) {
      replay.push([Math.round(Math.min(gap, 5000)), deleting ? "⌫" : ev.key]);
    }
    // the polygraph needle: normal keys twitch, deletions jolt, a long pause before a key spikes
    poly.level += deleting ? 1 : 0.35 + Math.min(gap / 4000, 1);
    poly.lastKey = now;
  });
  input.addEventListener("paste", ev => {
    const t = track[name]; if (!t) return;
    t.pasted = true; poly.level += 1.5;
    if (name === "statement") replay.push([Math.round(performance.now() - t.last), ev.clipboardData.getData("text").slice(0, 140)]);
  });
});

function typingSummary() {
  const out = {};
  WATCHED.forEach(n => {
    const t = track[n]; if (!t) return;
    out[n] = { ms: Math.round(t.ms), longest: Math.round(t.longest), keys: t.keys, back: t.back, pasted: t.pasted };
  });
  return out;
}

/* ---------- the live polygraph (bottom corner) ---------- */
const pc = $("poly");
function drawPolygraph() {
  const dpr = window.devicePixelRatio || 1, w = pc.clientWidth, h = pc.clientHeight;
  if (pc.width !== w * dpr) { pc.width = w * dpr; pc.height = h * dpr; }
  const g = pc.getContext("2d"); g.setTransform(dpr, 0, 0, dpr, 0, 0);
  const idle = performance.now() - poly.lastKey;
  // sitting in a field without typing makes the needle tremble more and more
  const tremor = poly.focused ? Math.min(idle / 3000, 1) * 0.6 : 0.05;
  const value = (Math.random() - 0.5) * (0.15 + tremor) + (Math.random() < 0.5 ? -1 : 1) * poly.level * 0.5;
  poly.level *= 0.86;
  poly.trace.push(Math.max(-1, Math.min(1, value)));
  if (poly.trace.length > w / 2) poly.trace.shift();

  g.clearRect(0, 0, w, h);
  g.strokeStyle = "rgba(125,139,128,.35)"; g.lineWidth = 1;
  for (let y = h / 4; y < h; y += h / 4) { g.beginPath(); g.moveTo(0, y); g.lineTo(w, y); g.stroke(); }
  const level = Math.abs(value) + tremor;
  g.strokeStyle = level > 0.7 ? "#B8232F" : "#26359B"; g.lineWidth = 1.6; g.beginPath();
  poly.trace.forEach((v, i) => { const x = i * 2, y = h / 2 - v * (h / 2 - 4); i ? g.lineTo(x, y) : g.moveTo(x, y); });
  g.stroke();
  $("polyState").textContent = !poly.focused ? "idle" : level > 0.7 ? "suspicious" : level > 0.35 ? "elevated" : "calm";
  requestAnimationFrame(drawPolygraph);
}
requestAnimationFrame(drawPolygraph);

/* =====================================================================
   NEW: THE ARCHIVE
   The visitor's conditions go to /api/archive as a query string; Flask turns
   them into a MongoDB find() with $regex / $gte / $gt and a sort.
   ===================================================================== */
const search = $("search");
$("dirtOut").textContent = search.min_dirt.value;
search.min_dirt.addEventListener("input", () => $("dirtOut").textContent = search.min_dirt.value);
search.addEventListener("submit", ev => { ev.preventDefault(); pullFiles(); });

async function pullFiles() {
  const params = new URLSearchParams(new FormData(search));
  let out;
  try {
    const res = await fetch("/api/archive?" + params.toString());
    if (!res.ok) throw new Error(res.status);
    out = await res.json();
  } catch { $("found").textContent = "The archive is locked. Is the server running?"; return; }
  $("found").textContent = out.count === 0 ? "No files match those conditions."
    : `${out.count} file(s) match. ${out.count > out.files.length ? `Showing the first ${out.files.length}.` : ""}`;
  const box = $("files"); box.innerHTML = "";
  out.files.forEach((f, i) => box.append(fileCard(f, out.now, i)));
}

function fileCard(f, now, i) {
  const card = document.createElement("article");
  card.className = "file " + f.status;
  // LIVING PART: files yellow with age (fully aged after 10 days); slight random tilt per file
  const days = (now - f.time) / 86400;
  card.style.setProperty("--age", Math.min(days / 10, 1).toFixed(2));
  card.style.setProperty("--tilt", ((parseInt(f.id.slice(0, 4), 16) % 7) - 3) * 0.4 + "deg");
  card.style.animationDelay = i * 0.04 + "s";

  const head = document.createElement("header");
  head.innerHTML = `<span class="redacted">████████ ███████</span><span class="mini-stamp"></span>`;
  head.querySelector(".mini-stamp").textContent = f.status === "cleansed" ? "CLEANSED" : "ACCEPTED";

  const meta = document.createElement("p"); meta.className = "meta";
  meta.textContent = `${f.occupation}, ${f.city}. Age ${f.age}, slept ${f.sleep} h, mood ${f.mood}.`;
  const label = document.createElement("p"); label.className = "label";
  label.textContent = `${f.label} (${f.confidence}%)`;

  const meters = document.createElement("div"); meters.className = "meters";
  meters.append(meterRow("dirt", f.dirt));
  meters.append(f.hesitation === undefined
    ? Object.assign(document.createElement("p"), { className: "unwatched", textContent: "filed before surveillance began" })
    : meterRow("hesitation", f.hesitation));

  const st = document.createElement("p"); st.className = "statement";
  const text = document.createElement("span"); text.textContent = f.statement ? `“${f.statement}”` : "(no statement)";
  st.append(text);
  if (f.replay && f.replay.length) {
    const btn = document.createElement("button"); btn.type = "button"; btn.className = "replay";
    btn.textContent = "▶ replay how it was typed";
    btn.addEventListener("click", () => replayTyping(f.replay, text, btn));
    st.append(btn);
  }
  if (f.reasons && f.reasons.length) {
    const why = document.createElement("p"); why.className = "why"; why.textContent = f.reasons.join(", ");
    card.append(head, label, meta, meters, st, why);
  } else card.append(head, label, meta, meters, st);

  const when = document.createElement("p"); when.className = "when";
  when.textContent = days < 1 ? "filed today" : `filed ${Math.floor(days)} day(s) ago`;
  card.append(when);
  return card;
}

function meterRow(name, value) {
  const row = document.createElement("div"); row.className = "meter-row";
  row.innerHTML = `<span>${name}</span><div class="meter small"><i></i></div><em>${value}</em>`;
  row.querySelector("i").style.width = value + "%";
  return row;
}

/* Replays the statement with the visitor's real rhythm: pauses, deletions and all. */
function replayTyping(log, target, btn) {
  btn.disabled = true; target.textContent = ""; target.classList.add("typing");
  let text = "", i = 0;
  const step = () => {
    if (i >= log.length) { target.classList.remove("typing", "paused"); btn.disabled = false; return; }
    const [delay, key] = log[i++];
    target.classList.toggle("paused", delay > 1200);       // the cursor turns red during long hesitations
    setTimeout(() => {
      text = key === "⌫" ? text.slice(0, -1) : text + key;
      target.textContent = text; step();
    }, Math.min(delay, 2500));
  };
  step();
}

pullFiles();
