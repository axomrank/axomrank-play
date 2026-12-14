// Map Master: find or name rivers, parks, temples and refineries on one Assam base map.
(() => {
"use strict";
const { w, h, base, packs } = window.MM, $ = id => document.getElementById(id), NS = "http://www.w3.org/2000/svg", KEY = "axr-mapmaster-best";
const shuffle = a => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = Math.random() * (i + 1) | 0; [a[i], a[j]] = [a[j], a[i]]; } return a; };
const store = { get() { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch { return {}; } }, set(v) { try { localStorage.setItem(KEY, JSON.stringify(v)); } catch {} } };
const fmt = s => `${s / 60 | 0}:${String(s % 60 | 0).padStart(2, "0")}`;
const el = (tag, attrs, parent) => { const e = document.createElementNS(NS, tag); for (const k in attrs) e.setAttribute(k, attrs[k]); parent && parent.append(e); return e; };
let pack = "rivers", mode = "find", P, groups = [], qs = [], qi = 0, score = 0, tries = 0, missed = [], t0 = 0, tick, lock = false;
$("packs").innerHTML = Object.entries(packs).map(([k, v], i) => `<button class="chip" data-pack="${k}" aria-pressed="${!i}">${v.title} (${v.items.length})</button>`).join("");
const chipGroup = (sel, set) => document.querySelectorAll(sel).forEach(b => b.onclick = () => { document.querySelectorAll(sel).forEach(x => x.setAttribute("aria-pressed", x === b)); set(b.dataset[sel.match(/data-(\w+)/)[1]]); });
chipGroup("[data-pack]", v => { pack = v; study(); showBest(); }); chipGroup("[data-mode]", v => { mode = v; showBest(); });
function draw(svg, items, kind, onTap, label) {
  svg.innerHTML = ""; svg.setAttribute("viewBox", `0 0 ${w} ${h}`);
  base.forEach(d => el("path", { d, class: "base" }, svg));
  return items.map((it, i) => {
    const g = el("g", { tabindex: 0, role: "button", "aria-label": label ? it.name : `Item ${i + 1}` }, svg);
    if (kind === "line") { el("path", { d: it.d, class: "ln" }, g); el("path", { d: it.d, class: "hit" }, g); }
    else { el("circle", { cx: it.p[0], cy: it.p[1], r: 7, class: "pt" }, g); el("circle", { cx: it.p[0], cy: it.p[1], r: 18, class: "phit" }, g); }
    g.addEventListener("click", () => onTap(i)); g.addEventListener("keydown", e => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); onTap(i); } });
    return g;
  });
}
const showBest = () => { const b = store.get()[`${pack}-${mode}`]; $("best").textContent = b ? `Your best: ${b.score} of ${b.max} points in ${fmt(b.time)}` : ""; };
function study() {
  P = packs[pack]; $("lt").textContent = `Study the map: ${P.title}`; $("lnote").textContent = P.note || "";
  const g = draw($("learnmap"), P.items, P.kind, i => { g.forEach((x, j) => x.setAttribute("class", i === j ? "hl" : "")); $("pick").textContent = P.items[i].name + (P.items[i].info ? ` · ${P.items[i].info}` : ""); }, true);
  $("list").innerHTML = [...P.items].sort((a, b) => a.name.localeCompare(b.name)).map(it => `<tr><td>${it.name}</td><td>${it.info || ""}</td></tr>`).join("");
}
function start() {
  P = packs[pack]; groups = draw($("map"), P.items, P.kind, i => answer(i));
  qs = shuffle(P.items.map((_, i) => i)).slice(0, 15); qi = score = 0; missed = [];
  $("intro").hidden = $("done").hidden = true; $("game").hidden = false; t0 = Date.now();
  clearInterval(tick); tick = setInterval(() => $("clock").textContent = fmt((Date.now() - t0) / 1000), 500); ask(); $("game").scrollIntoView({ block: "start" });
}
function ask() {
  lock = false; tries = 0; const it = P.items[qs[qi]];
  groups.forEach(g => g.setAttribute("class", "")); $("fb").textContent = ""; $("choices").innerHTML = "";
  $("prog").textContent = `${qi + 1} / ${qs.length}`; $("score").textContent = `${score} points`;
  if (mode === "find") { $("prompt").textContent = `Tap: ${it.name}`; return; }
  groups[qs[qi]].setAttribute("class", "hl"); $("prompt").textContent = P.kind === "line" ? "Which river is this?" : "What is marked here?";
  shuffle([it.name, ...shuffle(P.items.filter(x => x !== it).map(x => x.name)).slice(0, 3)]).forEach(v => { const b = document.createElement("button"); b.textContent = v; b.onclick = () => choose(b, v === it.name, it); $("choices").append(b); });
}
function answer(i) {
  if (mode !== "find" || lock || $("game").hidden) return;
  const want = qs[qi], it = P.items[want];
  if (i === want) { score += [3, 2, 1][tries] ?? 0; groups[i].setAttribute("class", "ok"); $("fb").textContent = `Right: ${it.name}${it.info ? ". " + it.info : ""}`; next(1300); return; }
  tries++; groups[i].setAttribute("class", "bad"); setTimeout(() => groups[i].getAttribute("class") === "bad" && groups[i].setAttribute("class", ""), 700);
  if (tries >= 3) { groups[want].setAttribute("class", "show"); $("fb").textContent = `That was ${P.items[i].name}. ${it.name} is highlighted.`; missed.push(want); next(2000); }
  else $("fb").textContent = `No, that's ${P.items[i].name}. ${3 - tries} ${3 - tries === 1 ? "try" : "tries"} left.`;
}
function choose(btn, ok, it) {
  if (lock) return;
  [...$("choices").children].forEach(b => { if (b.textContent === it.name) b.className = "ok"; });
  if (ok) score += 3; else { btn.className = "bad"; missed.push(qs[qi]); }
  $("fb").textContent = (ok ? "Right! " : `It's ${it.name}. `) + (it.info || ""); next(ok ? 1000 : 1800);
}
function next(ms) { lock = true; setTimeout(() => { qi++; qi < qs.length ? ask() : finish(); }, ms); }
function finish() {
  clearInterval(tick); const time = Math.round((Date.now() - t0) / 1000), max = qs.length * 3, k = `${pack}-${mode}`, b = store.get();
  if (!b[k] || score > b[k].score || (score === b[k].score && time < b[k].time)) { b[k] = { score, max, time }; store.set(b); }
  $("game").hidden = true; $("done").hidden = false; $("res").textContent = `${score} of ${max} points`;
  $("resd").textContent = `${qs.length - missed.length} of ${qs.length} right in ${fmt(time)}.`;
  $("missed").innerHTML = missed.length ? missed.map(i => `<li><strong>${P.items[i].name}</strong>${P.items[i].info ? ", " + P.items[i].info : ""}</li>`).join("") : "<li>None. Well done!</li>";
  showBest(); $("done").scrollIntoView({ block: "start" });
}
$("start").onclick = start; $("again").onclick = () => { $("done").hidden = true; $("intro").hidden = false; $("intro").scrollIntoView(); };
$("quit").onclick = () => { clearInterval(tick); $("game").hidden = true; $("intro").hidden = false; };
$("zoom").onclick = () => { const on = $("map").parentNode.classList.toggle("big"); $("zoom").textContent = on ? "Fit map" : "Zoom map"; };
study(); showBest();
})();
