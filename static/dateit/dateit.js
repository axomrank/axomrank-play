(() => {
"use strict";
const EV = window.EVENTS, $ = id => document.getElementById(id), KEY = "axr-dateit-best", N = 10;
const esc = s => String(s).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
const sh = a => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = Math.random() * (i + 1) | 0; [a[i], a[j]] = [a[j], a[i]]; } return a; };
const best = () => { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch { return {}; } };
let era = "all", deck = [], i = 0, total = 0;
$("list").innerHTML = EV.map(e => `<tr><td><strong>${esc(e.label)}</strong></td><td>${esc(e.en)}<br><span class="k" lang="as">${esc(e.as)}</span></td></tr>`).join("");
document.querySelectorAll("[data-e]").forEach(b => b.onclick = () => { document.querySelectorAll("[data-e]").forEach(x => x.setAttribute("aria-pressed", x === b)); era = b.dataset.e; showBest(); });
const showBest = () => { const b = best()[era]; $("best").textContent = b != null ? `Your best: ${b} of ${N * 100}` : ""; };
const pts = d => d <= 5 ? 100 : Math.max(0, Math.round(100 - (d - 5) * (d < 50 ? 1.2 : 1.6)));
function start() {
  const pool = EV.filter(e => era === "all" || (era === "old" ? e.y < 1826 : e.y >= 1826));
  deck = sh(pool).slice(0, N); i = total = 0; $("intro").hidden = $("done").hidden = true; $("game").hidden = false; ask(); $("game").scrollIntoView({ block: "start" });
}
function range() { const lo = era === "new" ? 1820 : era === "old" ? 300 : 300, hi = era === "old" ? 1830 : 2026; $("sl").min = lo; $("sl").max = hi; return [lo, hi]; }
function ask() {
  const e = deck[i], [lo, hi] = range();
  $("pos").textContent = `Event ${i + 1} of ${deck.length}`; $("score").textContent = `${total} points`; $("q").textContent = e.en; $("qa").textContent = e.as;
  $("sl").value = Math.round((lo + hi) / 2); $("sl").disabled = false; show(); $("fb").textContent = ""; $("lock").hidden = false; $("next").hidden = true;
}
const show = () => $("yr").textContent = $("sl").value;
$("sl").oninput = show;
document.querySelectorAll("[data-d]").forEach(b => b.onclick = () => { if ($("sl").disabled) return; $("sl").value = +$("sl").value + +b.dataset.d; show(); });
$("lock").onclick = () => {
  const e = deck[i], g = +$("sl").value, d = Math.abs(g - e.y), p = pts(d); total += p; $("sl").disabled = true;
  $("fb").textContent = `${d === 0 ? "Exact! " : ""}It was ${e.label}. You were ${d} ${d === 1 ? "year" : "years"} off: ${p} points.`;
  $("lock").hidden = true; $("next").hidden = false; $("next").textContent = i < deck.length - 1 ? "Next" : "See result"; $("next").focus(); $("score").textContent = `${total} points`;
};
$("next").onclick = () => { if (++i < deck.length) return ask(); const b = best(); if (b[era] == null || total > b[era]) { b[era] = total; try { localStorage.setItem(KEY, JSON.stringify(b)); } catch {} }
  $("game").hidden = true; $("done").hidden = false; $("res").textContent = `${total} of ${deck.length * 100} points`; $("resd").textContent = total >= deck.length * 80 ? "Superb sense of history." : "Scroll down to read the timeline, then play again."; showBest(); };
$("start").onclick = start; $("again").onclick = start; $("stop").onclick = () => { $("game").hidden = true; $("intro").hidden = false; };
showBest();
})();
