// Assam Districts Drill. Three modes; best scores stay on this device.
(() => {
"use strict";
const { w, h, districts: D } = window.MAP, $ = id => document.getElementById(id);
const NS = "http://www.w3.org/2000/svg", KEY = "axr-districts-best";
const shuffle = a => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = Math.random() * (i + 1) | 0; [a[i], a[j]] = [a[j], a[i]]; } return a; };
const store = { get() { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch { return {}; } }, set(v) { try { localStorage.setItem(KEY, JSON.stringify(v)); } catch {} } };
const fmt = s => `${s / 60 | 0}:${String(s % 60 | 0).padStart(2, "0")}`;
function draw(svg, onTap) {
  svg.setAttribute("viewBox", `0 0 ${w} ${h}`);
  return D.map((d, i) => { const p = document.createElementNS(NS, "path"); p.setAttribute("d", d.d); p.setAttribute("tabindex", "0");
    const t = document.createElementNS(NS, "title"); t.textContent = onTap.label ? d.name : "District"; p.append(t);
    p.addEventListener("click", () => onTap(i)); p.addEventListener("keydown", e => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); onTap(i); } });
    svg.append(p); return p; });
}
let mode = "find", qs = [], qi = 0, score = 0, tries = 0, missed = [], t0 = 0, tick = null, lock = false;
document.querySelectorAll(".mode").forEach(b => b.onclick = () => { mode = b.dataset.mode; document.querySelectorAll(".mode").forEach(x => { x.classList.toggle("on", x === b); x.setAttribute("aria-pressed", x === b); }); showBest(); });
const showBest = () => { const b = store.get()[mode]; $("best").textContent = b ? `Your best in this mode: ${b.score} points (${b.of} questions, ${fmt(b.time)})` : ""; };
const paths = draw($("map"), i => answer(i));
function start() {
  qs = shuffle(D.map((_, i) => i)).slice(0, +$("len").value); qi = score = 0; missed = [];
  $("intro").hidden = $("done").hidden = true; $("game").hidden = false; t0 = Date.now();
  clearInterval(tick); tick = setInterval(() => $("clock").textContent = fmt((Date.now() - t0) / 1000), 500);
  ask(); $("game").scrollIntoView({ block: "start" });
}
function ask() {
  lock = false; tries = 0; const d = D[qs[qi]];
  paths.forEach((p, i) => p.setAttribute("class", qs.slice(0, qi).includes(i) ? "done" : ""));
  $("prog").textContent = `${qi + 1} / ${qs.length}`; $("score").textContent = `${score} points`; $("fb").textContent = ""; $("choices").innerHTML = "";
  if (mode === "find") { $("prompt").textContent = `Tap ${d.name}`; return; }
  paths[qs[qi]].setAttribute("class", "hl");
  $("prompt").textContent = mode === "name" ? "Which district is this?" : `What is the headquarters of ${d.name}?`;
  const key = mode === "name" ? "name" : "hq", right = d[key];
  const wrong = shuffle([...new Set(D.map(x => x[key]).filter(v => v !== right))]).slice(0, 3);
  shuffle([right, ...wrong]).forEach(v => { const b = document.createElement("button"); b.textContent = v; b.onclick = () => choose(b, v === right, right); $("choices").append(b); });
}
function answer(i) {
  if (mode !== "find" || lock || $("game").hidden) return;
  const want = qs[qi];
  if (i === want) { score += [3, 2, 1][tries] ?? 0; paths[i].setAttribute("class", "ok"); $("fb").textContent = tries ? `Yes, that's ${D[i].name}.` : `Right! ${D[i].name}, HQ ${D[i].hq}.`; next(900); return; }
  tries++; paths[i].setAttribute("class", "bad"); setTimeout(() => paths[i].getAttribute("class") === "bad" && paths[i].setAttribute("class", ""), 700);
  if (tries >= 3) { paths[want].setAttribute("class", "show"); $("fb").textContent = `That was ${D[i].name}. ${D[want].name} is shown in gold.`; missed.push(want); next(1800); }
  else $("fb").textContent = `No, that's ${D[i].name}. ${3 - tries} ${3 - tries === 1 ? "try" : "tries"} left.`;
}
function choose(btn, ok, right) {
  if (lock) return;
  [...$("choices").children].forEach(b => { if (b.textContent === right) b.className = "ok"; });
  if (ok) { score += 3; $("fb").textContent = "Right!"; } else { btn.className = "bad"; missed.push(qs[qi]); $("fb").textContent = `It's ${right}.`; }
  const n = D[qs[qi]].note; if (n) $("fb").textContent += " " + n;
  next(ok ? 800 : 1600);
}
function next(ms) { lock = true; setTimeout(() => { qi++; qi < qs.length ? ask() : finish(); }, ms); }
function finish() {
  clearInterval(tick); const time = Math.round((Date.now() - t0) / 1000), max = qs.length * 3;
  const best = store.get(), prev = best[mode], better = !prev || prev.of !== qs.length || score > prev.score || (score === prev.score && time < prev.time);
  if (better && (!prev || prev.of <= qs.length)) { best[mode] = { score, of: qs.length, time }; store.set(best); }
  $("game").hidden = true; $("done").hidden = false;
  $("res").textContent = `${score} of ${max} points`;
  $("resd").textContent = `${qs.length - missed.length} of ${qs.length} right in ${fmt(time)}.` + (prev && prev.of === qs.length ? (score > prev.score ? " A new best!" : ` Your best is ${prev.score}.`) : "");
  $("missed").innerHTML = missed.length ? missed.map(i => `<li><strong>${D[i].name}</strong>, headquarters ${D[i].hq}</li>`).join("") : "<li>None. Well done!</li>";
  $("done").scrollIntoView({ block: "start" });
}
$("zoom").onclick = () => { const on = $("map").parentNode.classList.toggle("big"); $("zoom").setAttribute("aria-pressed", on); $("zoom").textContent = on ? "Fit map" : "Zoom map"; };
$("start").onclick = start; $("again").onclick = () => { $("done").hidden = true; $("intro").hidden = false; $("intro").scrollIntoView(); };
$("quit").onclick = () => { clearInterval(tick); $("game").hidden = true; $("intro").hidden = false; };
// study map and table
const lp = draw($("learnmap"), Object.assign(i => { lp.forEach((p, j) => p.setAttribute("class", i === j ? "hl" : "")); $("pick").textContent = `${D[i].name} · HQ ${D[i].hq}${D[i].note ? " · " + D[i].note : ""}`; }, { label: true }));
$("list").tBodies[0].innerHTML = D.map(d => `<tr><td>${d.name}</td><td>${d.hq}</td></tr>`).join("");
showBest();
})();
