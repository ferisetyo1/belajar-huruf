const ABC = "ABCDEFGHIJKLMNOPQRSTUVWXYZ";
const WORDS = ["Apel", "Bola", "Cangkir", "Daun", "Ember", "Flamingo", "Gajah", "Harimau", "Ikan", "Jagung",
  "Kelinci", "Lampu", "Mobil", "Nanas", "Obor", "Pisang", "Quran", "Rumah", "Semangka", "Topi",
  "Ular", "Vas", "Wortel", "Xilofon", "Yo-yo", "Zebra"];
const ITEMS = ["🍎", "⚽", "🥛", "🍃", "🪣", "🦩", "🐘", "🐯", "🐟", "🌽",
  "🐰", "💡", "🚗", "🍍", "🔦", "🍌", "📖", "🏠", "🍉", "🧢",
  "🐍", "🏺", "🥕", "🎹", "🪀", "🦓"];

const $ = (id) => document.getElementById(id);
const reduce = matchMedia("(prefers-reduced-motion: reduce)");
const store = "taman-huruf-v1";

let person = "";
let idx = 0;
let learned = new Set();
let stars = 0;
let mode = "";
let target = 0;
let won = false;

try {
  const save = JSON.parse(localStorage.getItem(store) || "null");
  if (save) {
    learned = new Set(save.letters || []);
    stars = save.stars || 0;
    if (save.friend) person = save.friend;
  }
} catch {}

function save() {
  $("starCount").textContent = stars;
  try {
    localStorage.setItem(store, JSON.stringify({ letters: [...learned], stars, friend: person }));
  } catch {}
}

/* ---------------- sound ---------------- */

let ctx;
let mix;
let musicOn = true;
let beat = 0;
let nextBeat = 0;
let loop;
const spoken = [];
const cache = new Map();
let audioBroken = false;

function startSound() {
  if (!ctx) {
    ctx = new (window.AudioContext || window.webkitAudioContext)();
    mix = ctx.createGain();
    mix.gain.value = musicOn ? 0.9 : 0;
    mix.connect(ctx.destination);
  }
  if (ctx.state === "suspended") ctx.resume().catch(() => {});
  if (!loop) {
    nextBeat = ctx.currentTime + 0.1;
    loop = setInterval(schedule, 90);
  }
}

function note(freq, at, dur, vol, bus = mix, type = "sine") {
  const o = ctx.createOscillator();
  const g = ctx.createGain();
  o.type = type;
  o.frequency.value = freq;
  g.gain.setValueAtTime(0.0001, at);
  g.gain.exponentialRampToValueAtTime(vol, at + 0.014);
  g.gain.exponentialRampToValueAtTime(0.0001, at + dur);
  o.connect(g).connect(bus);
  o.start(at);
  o.stop(at + dur + 0.03);
}

const CHORDS = [[261.6, 329.6, 392.0], [196.0, 246.9, 293.7], [220.0, 261.6, 329.6], [174.6, 220.0, 261.6]];
const ARP = [0, 1, 2, 1, 2, 0, 1, 2];

function schedule() {
  if (!ctx || !musicOn || document.hidden || ctx.state !== "running") return;
  if (nextBeat < ctx.currentTime) nextBeat = ctx.currentTime + 0.03;
  while (nextBeat < ctx.currentTime + 0.25) {
    const bar = Math.floor(beat / 8) % 4;
    const chord = CHORDS[bar];
    const at = nextBeat;
    if (beat % 8 === 0) note(chord[0] / 2, at, 1.1, 0.1);
    note(chord[ARP[beat % 8]], at, 0.5, 0.045, mix, "triangle");
    nextBeat += 0.34;
    beat++;
  }
}

function duck(talking) {
  if (!ctx) return;
  mix.gain.setTargetAtTime(musicOn ? (talking ? 0.45 : 0.9) : 0, ctx.currentTime, 0.09);
}

function bell() {
  if (!ctx) return;
  const t = ctx.currentTime;
  [523.3, 659.3, 784.0, 1046.5].forEach((f, i) => note(f, t + i * 0.1, 0.45, 0.07, ctx.destination));
}

async function clip(key) {
  const id = `${person}:${key}`;
  if (cache.has(id)) return cache.get(id);
  const res = await fetch(`assets/audio/${person}/${key}.mp3`);
  if (!res.ok) throw new Error(`audio ${key} ${res.status}`);
  const buf = await ctx.decodeAudioData(await res.arrayBuffer());
  cache.set(id, buf);
  return buf;
}

function quiet() {
  for (const src of spoken) {
    src.onended = null;
    try { src.stop(); } catch {}
  }
  spoken.length = 0;
  document.body.classList.remove("is-talking");
  duck(false);
}

async function say(...keys) {
  startSound();
  quiet();
  duck(true);
  document.body.classList.add("is-talking");
  try {
    const list = await Promise.all(keys.map(clip));
    let at = ctx.currentTime + 0.03;
    list.forEach((buffer, i) => {
      const src = ctx.createBufferSource();
      src.buffer = buffer;
      src.connect(ctx.destination);
      src.start(at);
      spoken.push(src);
      const pause = /^l\d+$/.test(keys[i]) ? 0.45 : /^s\d+$/.test(keys[i]) ? 0.6 : 0.3;
      at += buffer.duration + pause;
      if (i === list.length - 1) src.onended = quiet;
    });
  } catch (err) {
    if (!audioBroken) {
      audioBroken = true;
      console.warn("Audio tidak bisa dimuat. Jalankan lewat server lokal, mis. `npx serve .`", err);
    }
    document.body.classList.remove("is-talking");
    duck(false);
  }
}

/* ---------------- view ---------------- */

function pop(el, kind = "hop") {
  if (reduce.matches || !el) return;
  const seq = kind === "hop"
    ? ["none", "translateY(-6%) rotate(-3deg)", "translateY(-1%) rotate(2deg)", "none"]
    : ["none", "translateX(-5%)", "translateX(5%)", "none"];
  el.getAnimations().filter((a) => a.id === "pop").forEach((a) => a.cancel());
  el.animate(seq.map((transform) => ({ transform })), { duration: 480, easing: "ease-out", id: "pop" });
}

function crossfade(el) {
  if (reduce.matches || !el) return;
  el.animate(
    [{ opacity: 0, transform: "translateY(10px)" }, { opacity: 1, transform: "none" }],
    { duration: 240, easing: "cubic-bezier(.2, .8, .3, 1)", id: "fade" }
  );
}

function flyStar(from) {
  if (reduce.matches || !from) return;
  const a = from.getBoundingClientRect();
  const b = $("starCount").getBoundingClientRect();
  const x = a.left + a.width / 2;
  const y = a.top + a.height / 2;
  const dx = b.left + b.width / 2 - x;
  const dy = b.top + b.height / 2 - y;
  const star = document.createElement("span");
  star.className = "fly";
  star.textContent = "★";
  star.style.left = `${x}px`;
  star.style.top = `${y}px`;
  document.body.append(star);
  const anim = star.animate([
    { transform: "translate(-50%, -50%) scale(.5)", opacity: 0 },
    { transform: "translate(-50%, -50%) scale(1.4)", opacity: 1, offset: .18 },
    { transform: `translate(calc(-50% + ${dx * .55}px), calc(-50% + ${dy * .5 - 70}px)) scale(1.1)`, opacity: 1, offset: .6 },
    { transform: `translate(calc(-50% + ${dx}px), calc(-50% + ${dy}px)) scale(.35)`, opacity: 0 },
  ], { duration: 760, easing: "cubic-bezier(.35, .6, .4, 1)" });
  anim.onfinish = () => star.remove();
}

function render() {
  const upper = ABC[idx];
  $("pair").textContent = upper + upper.toLowerCase();
  $("pair").setAttribute("aria-label", `Huruf ${upper} besar dan ${upper.toLowerCase()} kecil`);
  $("word").innerHTML = `<b>${WORDS[idx][0]}</b>${WORDS[idx].slice(1)}`;
  $("item").textContent = ITEMS[idx];
  $("item").setAttribute("aria-label", `${WORDS[idx]}. Ketuk untuk mendengar dua kali.`);
  $("buddy").querySelector("use").setAttribute("href", `#friend-${person || "bimo"}`);
  $("switchFriend").querySelector("use").setAttribute("href", `#friend-${person || "bimo"}`);
  $("pos").textContent = `${idx + 1} / 26`;
  crossfade($("pair"));
  crossfade($("word"));
  crossfade($("item"));
  save();
}

function preloadNeighbours() {
  if (!ctx) return;
  setTimeout(() => {
    if (!ctx) return;
    for (const d of [-1, 1]) {
      const j = (idx + d + 26) % 26;
      for (const k of [`l${j}`, `s${j}`, `w${j}`]) clip(k).catch(() => {});
    }
  }, 900);
}

function showLetter(i, greeting = false) {
  idx = (i + 26) % 26;
  render();
  let suffix = "";
  if (!learned.has(idx)) {
    learned.add(idx);
    if (learned.size % 5 === 0 || learned.size === 26) {
      stars++;
      suffix = learned.size === 26 ? "done" : "star";
      bell();
      flyStar($("pair"));
      pop($("starCount"), "shake");
    }
    save();
  }
  say(...(greeting ? [person] : []), `l${idx}`, `s${idx}`, ...(suffix ? [suffix] : []));
  preloadNeighbours();
}

function pickFriend(force = false) {
  quiet();
  if (!person || force) {
    document.querySelectorAll(".friend").forEach((b) => {
      b.setAttribute("aria-pressed", String(b.dataset.person === person));
    });
    $("pick").hidden = false;
    document.querySelector(".app").inert = true;
  }
}

function start(name) {
  person = name;
  $("pick").hidden = true;
  document.querySelector(".app").inert = false;
  render();
  showLetter(idx, true);
  pop($("buddy"), "shake");
}

/* ---------------- letter sheet ---------------- */

function buildGrid() {
  const grid = $("letterGrid");
  grid.replaceChildren();
  [...ABC].forEach((c, i) => {
    const b = document.createElement("button");
    b.textContent = c;
    b.className = learned.has(i) ? "learned" : "";
    b.setAttribute("aria-current", i === idx ? "true" : "false");
    b.setAttribute("aria-label", `${c}${learned.has(i) ? ", sudah dipelajari" : ""}`);
    b.onclick = () => { $("letters").close(); showLetter(i); };
    grid.append(b);
  });
}

/* ---------------- activities ---------------- */

const TITLES = { guess: "Tebak huruf", match: "Gambar mana?", trace: "Tebalkan huruf" };

function startActivity(m) {
  if (!person) return pickFriend(true);
  mode = m;
  won = false;
  target = idx;
  $("activityTitle").textContent = TITLES[m];
  $("activity").hidden = false;
  $("feedback").textContent = "";
  $("more").hidden = true;
  $("pad").hidden = m !== "trace";
  $("choices").hidden = m === "trace";
  round();
}

function round() {
  won = false;
  $("more").hidden = true;
  $("feedback").textContent = "";
  $("choices").replaceChildren();

  if (mode === "trace") {
    drawLetter();
    ask();
    return;
  }

  const opts = [target];
  while (opts.length < 3) {
    const p = Math.floor(Math.random() * 26);
    if (!opts.includes(p)) opts.push(p);
  }
  for (let j = opts.length - 1; j > 0; j--) {
    const k = Math.floor(Math.random() * (j + 1));
    [opts[j], opts[k]] = [opts[k], opts[j]];
  }

  for (const i of opts) {
    const b = document.createElement("button");
    if (mode === "match") {
      b.textContent = ITEMS[i];
      b.setAttribute("aria-label", WORDS[i]);
    } else {
      b.textContent = ABC[i];
      b.setAttribute("aria-label", `Huruf ${ABC[i]}`);
    }
    b.onclick = () => {
      if (won || b.classList.contains("wrong")) return;
      if (i === target) {
        b.classList.add("correct");
        pop(b);
        win(b);
      } else {
        b.classList.add("wrong");
        pop(b, "shake");
        $("feedback").textContent = "Coba lagi, yuk!";
        say("again", mode === "match" ? "match" : "ask", `l${target}`);
      }
    };
    $("choices").append(b);
  }
  ask();
}

function ask() {
  if (mode === "trace") say("trace", `l${target}`);
  else say(mode === "match" ? "match" : "ask", `l${target}`);
  $("questionText").textContent = mode === "trace"
    ? `Dengarkan huruf ${lower ? ABC[target].toLowerCase() : ABC[target]}`
    : mode === "match" ? `Mana gambar untuk ${ABC[target]}?` : "Dengarkan";
}

function win(from) {
  won = true;
  stars++;
  save();
  bell();
  flyStar(from || $("feedback"));
  pop($("starCount"), "shake");
  say("good", `s${target}`);
  $("feedback").textContent = `${ABC[target]} untuk ${WORDS[target]}!`;
  $("more").hidden = false;
  pop($("more"));
}

/* ---------------- tracing ---------------- */

const canvas = $("trace");
const pen = canvas.getContext("2d", { willReadFrequently: true });
let maskData;
let maskTotal = 0;
let pointer = null;
let prev = null;
let lower = false;

function drawLetter() {
  pointer = null;
  prev = null;
  const c = lower ? ABC[target].toLowerCase() : ABC[target];
  pen.clearRect(0, 0, 600, 480);
  pen.save();
  pen.font = "700 360px 'Comic Sans MS', 'Segoe UI', sans-serif";
  let m = pen.measureText(c);
  const scale = Math.min(520 / m.width, 380 / (m.actualBoundingBoxAscent + m.actualBoundingBoxDescent));
  pen.font = `700 ${Math.round(360 * scale)}px 'Comic Sans MS', 'Segoe UI', sans-serif`;
  m = pen.measureText(c);
  pen.fillStyle = "#CDE3FF";
  pen.textBaseline = "alphabetic";
  pen.fillText(c, 300 - m.width / 2, 240 + (m.actualBoundingBoxAscent - m.actualBoundingBoxDescent) / 2);
  pen.restore();

  maskData = pen.getImageData(0, 0, 600, 480).data;
  maskTotal = 0;
  for (let i = 3; i < maskData.length; i += 4) if (maskData[i] > 120) maskTotal++;
  $("feedback").textContent = `Ikuti warna biru muda, lalu angkat jarimu.`;
}

function paint(e) {
  const box = canvas.getBoundingClientRect();
  const x = ((e.clientX - box.left) * 600) / box.width;
  const y = ((e.clientY - box.top) * 480) / box.height;
  pen.save();
  pen.globalCompositeOperation = "source-atop";
  pen.strokeStyle = "#124AD2";
  pen.lineCap = "round";
  pen.lineJoin = "round";
  pen.lineWidth = 70;
  pen.beginPath();
  pen.moveTo(prev ? prev.x : x + 0.01, prev ? prev.y : y);
  pen.lineTo(x, y);
  pen.stroke();
  pen.restore();
  prev = { x, y };
}

canvas.addEventListener("pointerdown", (e) => {
  if (pointer !== null) return;
  pointer = e.pointerId;
  canvas.setPointerCapture(e.pointerId);
  prev = null;
  paint(e);
});
canvas.addEventListener("pointermove", (e) => { if (e.pointerId === pointer) paint(e); });
canvas.addEventListener("lostpointercapture", (e) => {
  if (e.pointerId !== pointer) return;
  pointer = null;
  prev = null;
  if (won) return;
  const px = pen.getImageData(0, 0, 600, 480).data;
  let drawn = 0;
  for (let i = 0; i < px.length; i += 4) if (maskData[i + 3] > 120 && px[i] < 95) drawn++;
  if (drawn > maskTotal * 0.7) win();
  else $("feedback").textContent = drawn ? "Teruskan, yuk!" : "Ikuti warna biru muda";
});

/* ---------------- events ---------------- */

document.querySelectorAll(".friend").forEach((b) => {
  b.onclick = () => { startSound(); start(b.dataset.person); };
});

$("openLetters").onclick = () => { buildGrid(); $("letters").showModal(); };
$("switchFriend").onclick = () => pickFriend(true);

document.querySelectorAll(".creator-btn").forEach((b) => {
  b.onclick = () => $("creator").showModal();
});
$("closeCreator").onclick = () => $("creator").close();
$("creator").onclick = (e) => { if (e.target === $("creator")) $("creator").close(); };
$("closeLetters").onclick = () => { quiet(); $("letters").close(); };
$("letters").oncancel = quiet;
$("letters").onclose = quiet;

$("prev").onclick = () => showLetter(idx - 1);
$("next").onclick = () => showLetter(idx + 1);
$("listen").onclick = () => showLetter(idx);
$("item").onclick = () => { pop($("item"), "shake"); say(`w${idx}`); };
$("pair").onclick = () => { pop($("pair")); say(`l${idx}`); };

$("music").onclick = () => {
  startSound();
  musicOn = !musicOn;
  $("music").setAttribute("aria-pressed", String(musicOn));
  $("music").setAttribute("aria-label", musicOn ? "Matikan musik" : "Nyalakan musik");
  duck(false);
};

document.querySelectorAll("[data-mode]").forEach((b) => {
  b.onclick = () => { startSound(); startActivity(b.dataset.mode); };
});

$("closeActivity").onclick = () => { quiet(); $("activity").hidden = true; };
$("question").onclick = ask;
$("more").onclick = () => {
  target = (target + 1 + Math.floor(Math.random() * 25)) % 26;
  round();
};
$("erase").onclick = () => { won = false; drawLetter(); };
$("toggleCase").onclick = () => {
  lower = !lower;
  won = false;
  drawLetter();
  say(`l${target}`);
};

addEventListener("keydown", (e) => {
  if (e.target.closest("input, textarea") || e.metaKey || e.ctrlKey || e.altKey || e.repeat) return;
  if ($("letters").open || $("creator").open || !$("activity").hidden || !$("pick").hidden) return;
  if (e.key === "ArrowRight") { showLetter(idx + 1); e.preventDefault(); }
  else if (e.key === "ArrowLeft") { showLetter(idx - 1); e.preventDefault(); }
  else if (e.key === "Escape" && !$("activity").hidden) { $("activity").hidden = true; quiet(); }
  else if (/^[a-z]$/i.test(e.key)) showLetter(ABC.indexOf(e.key.toUpperCase()));
});

addEventListener("visibilitychange", () => {
  if (!ctx) return;
  if (document.hidden) { quiet(); ctx.suspend().catch(() => {}); }
  else ctx.resume().catch(() => {});
});

/* ---------------- boot ---------------- */

render();
$("music").setAttribute("aria-pressed", String(musicOn));
pickFriend(true);

const splash = $("splash");
if (splash) {
  let seen = false;
  try { seen = sessionStorage.getItem("taman-huruf-splash") === "1"; } catch {}
  if (seen) {
    splash.remove();
  } else {
    const minShow = new Promise((r) => setTimeout(r, 1250));
    const fontsReady = document.fonts ? document.fonts.ready : Promise.resolve();
    Promise.all([minShow, fontsReady]).then(() => {
      splash.classList.add("is-out");
      setTimeout(() => splash.remove(), 480);
      try { sessionStorage.setItem("taman-huruf-splash", "1"); } catch {}
    });
  }
}
