// Typing test: word-by-word marking, works with any keyboard or input method.
(() => {
"use strict";
const $ = id => document.getElementById(id), P = window.PASSAGES, KEY = "axr-typing-best";
const norm = s => s.normalize("NFC");
const store = { get() { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch { return {}; } }, set(v) { try { localStorage.setItem(KEY, JSON.stringify(v)); } catch {} } };
const esc = s => s.replace(/[&<>]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;" }[c]));
let lang = "en", min = 2, words = [], spans = [], t0 = 0, tick = null, done = false;
function chips(attr, set) { document.querySelectorAll(`[data-${attr}]`).forEach(b => b.onclick = () => { document.querySelectorAll(`[data-${attr}]`).forEach(x => x.setAttribute("aria-pressed", x === b)); set(b.dataset[attr]); }); }
const fillPassages = () => { $("psg").innerHTML = P[lang].map(([t], i) => `<option value="${i}">${esc(t)}</option>`).join(""); $("psg").lang = lang; $("asnote").hidden = lang !== "as"; showBest(); };
const showBest = () => { const b = store.get()[`${lang}-${min}`]; $("best").textContent = b ? `Your best for ${min} min in ${lang === "as" ? "Assamese" : "English"}: ${b.net} net WPM at ${b.acc}% accuracy.` : ""; };
chips("lang", v => { lang = v; fillPassages(); }); chips("min", v => { min = +v; showBest(); });
function start() {
  const i = +$("psg").value, list = P[lang];
  const text = [list[i], ...list.filter((_, j) => j !== i)].map(p => p[1]).join(" ");
  words = norm(text).split(/\s+/); done = false; t0 = 0;
  $("passage").lang = lang; $("passage").innerHTML = words.map((w, k) => `<span data-k="${k}">${esc(w)}</span>`).join(" ");
  spans = [...$("passage").children];
  $("setup").hidden = $("result").hidden = true; $("test").hidden = false;
  $("input").value = ""; $("input").lang = lang; $("clock").textContent = `${min}:00`; $("live").textContent = "0 WPM";
  mark(); $("input").focus();
}
const typed = () => norm($("input").value).split(/\s+/).filter(Boolean);
function mark() {
  const t = typed(), endsSpace = /\s$/.test($("input").value), cur = endsSpace ? t.length : Math.max(0, t.length - 1);
  spans.forEach((s, k) => s.className = k < cur ? (t[k] === words[k] ? "ok" : "bad") : k === cur ? "cur" : "");
  spans[cur]?.scrollIntoView({ block: "nearest" });
  if (cur >= words.length) finish();
}
$("input").addEventListener("input", () => {
  if (done) return;
  if (!t0 && $("input").value.trim()) { t0 = Date.now(); tick = setInterval(clock, 250); }
  mark();
});
$("input").addEventListener("paste", e => e.preventDefault());
function clock() {
  const left = min * 60 - (Date.now() - t0) / 1000;
  const sec = Math.max(0, Math.ceil(left)); $("clock").textContent = `${sec / 60 | 0}:${String(sec % 60).padStart(2, "0")}`;
  const st = stats(); $("live").textContent = `${st.net} WPM`;
  if (left <= 0) finish();
}
function stats() {
  const t = typed(), mins = Math.max((Date.now() - (t0 || Date.now())) / 60000, 1 / 60), n = Math.min(t.length, words.length);
  let right = 0; const wrong = [];
  for (let k = 0; k < n; k++) t[k] === words[k] ? right++ : wrong.push([t[k], words[k]]);
  return { n, right, wrong, mins, gross: Math.round(n / mins), net: Math.round(right / mins), acc: n ? Math.round(100 * right / n) : 0 };
}
function finish() {
  if (done) return; done = true; clearInterval(tick);
  if (!t0) { $("test").hidden = true; $("setup").hidden = false; return; }
  const s = stats(), k = `${lang}-${min}`, best = store.get();
  if (!best[k] || s.net > best[k].net) { best[k] = { net: s.net, acc: s.acc }; store.set(best); }
  $("test").hidden = true; $("result").hidden = false;
  $("net").textContent = s.net; $("gross").textContent = s.gross; $("acc").textContent = s.acc + "%"; $("errs").textContent = s.wrong.length;
  $("verdict").textContent = s.n < 5 ? "Type a little longer to get a fair score." : s.acc < 90 ? "Slow down a little: accuracy matters more than speed in most skill tests." : s.net >= 30 ? "Good speed and accuracy. Try a longer test." : "Accurate. Now build speed with daily 5-minute tests.";
  $("mist").lang = lang;
  $("mist").innerHTML = s.wrong.length ? s.wrong.slice(0, 60).map(([a, b]) => `<li><del>${esc(a)}</del> → <ins>${esc(b)}</ins></li>`).join("") : "<li>No mistakes.</li>";
  showBest(); $("result").scrollIntoView({ block: "start" });
}
$("go").onclick = start; $("stop").onclick = finish; $("again").onclick = start;
$("other").onclick = () => { $("result").hidden = true; $("setup").hidden = false; $("setup").scrollIntoView(); };
fillPassages();
})();
