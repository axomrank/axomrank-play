// Leitner flashcards for repeated PYQs: wrong -> box 0 (seen again soon), right -> next box (seen later).
(() => {
"use strict";
const R = window.REPEATS, $ = id => document.getElementById(id), KEY = "axr-repeats", L = "ABCD";
const GAP = [0, 1, 3, 7, 21];  // days before a card in box i is due again
const store = { get() { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch { return {}; } }, set(v) { try { localStorage.setItem(KEY, JSON.stringify(v)); } catch {} } };
const esc = s => String(s).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
const id = r => r.q.slice(0, 60) + "|" + r.o[r.a];
const today = () => Math.floor(Date.now() / 864e5);
let S = store.get(), deck = [], i = 0, right = 0;
const subs = Object.entries(R.reduce((m, r) => (m[r.s] = (m[r.s] || 0) + 1, m), {})).sort((a, b) => b[1] - a[1]);
$("sub").innerHTML = `<option value="">All subjects (${R.length})</option>` + subs.map(([s, n]) => `<option value="${esc(s)}">${esc(s)} (${n})</option>`).join("");
$("intro").textContent = `${R.length} questions that Assam's recruitment boards have set in two or more different exams. If a board asked it twice, it may ask it again. Cards you get wrong come back sooner.`;
function stats() {
  const seen = R.filter(r => S[id(r)]), mastered = seen.filter(r => S[id(r)].b >= 3).length, due = R.filter(r => S[id(r)] && S[id(r)].due <= today()).length;
  $("stats").innerHTML = `<span><b>${seen.length}</b> seen</span><span><b>${mastered}</b> mastered</span><span><b>${due}</b> due again today</span>`;
}
function start() {
  const sub = $("sub").value, pool = R.filter(r => !sub || r.s === sub), t = today();
  const due = pool.filter(r => S[id(r)] && S[id(r)].due <= t).sort((a, b) => S[id(a)].b - S[id(b)].b);
  const fresh = pool.filter(r => !S[id(r)]).sort(() => Math.random() - .5);
  deck = [...due, ...fresh].slice(0, 20);
  if (deck.length < 20) deck.push(...pool.filter(r => !deck.includes(r)).sort((a, b) => S[id(a)].due - S[id(b)].due).slice(0, 20 - deck.length));
  i = right = 0; $("end").hidden = true; $("card").hidden = false; ask(); $("card").scrollIntoView({ block: "start" });
}
function ask() {
  const r = deck[i];
  $("pos").textContent = `Card ${i + 1} of ${deck.length}`; $("tag").textContent = r.s; $("q").textContent = r.q;
  $("fb").textContent = ""; $("where").textContent = ""; $("next").hidden = true;
  $("opts").innerHTML = r.o.map((o, k) => `<li><button data-k="${k}">${L[k]}. ${esc(o)}</button></li>`).join("");
  $("opts").querySelectorAll("button").forEach(b => b.onclick = () => answer(+b.dataset.k));
}
function answer(k) {
  const r = deck[i], ok = k === r.a, c = S[id(r)] || { b: 0 };
  $("opts").querySelectorAll("button").forEach(b => { b.disabled = true; if (+b.dataset.k === r.a) b.className = "ok"; else if (+b.dataset.k === k) b.className = "bad"; });
  c.b = ok ? Math.min(4, c.b + 1) : 0; c.due = today() + GAP[c.b]; S[id(r)] = c; store.set(S); right += ok;
  $("fb").textContent = ok ? "Right!" : `The answer is ${L[r.a]}. ${r.o[r.a]}`;
  $("where").textContent = `Asked in ${r.where.join(", ")}`;
  $("next").hidden = false; $("next").textContent = i < deck.length - 1 ? "Next" : "See result"; $("next").focus();
}
$("next").onclick = () => { if (++i < deck.length) ask(); else { $("card").hidden = true; $("end").hidden = false; $("endh").textContent = `${right} of ${deck.length} right`; $("endp").textContent = right === deck.length ? "Perfect. These move further back in the queue." : "The ones you missed will come back first next time."; stats(); } };
$("go").onclick = start; $("again").onclick = start; $("stop").onclick = () => { $("card").hidden = true; stats(); };
stats();
})();
