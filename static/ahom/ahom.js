(() => {
"use strict";
const K = window.KINGS, $ = id => document.getElementById(id), KEY = "axr-ahom-best", ROUNDS = 10;
const sh = a => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = Math.random() * (i + 1) | 0; [a[i], a[j]] = [a[j], a[i]]; } return a; };
const esc = s => String(s).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
const best = () => { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch { return {}; } };
let mode = "order", r = 0, score = 0, cur, picked = [];
$("list").innerHTML = K.map((k, i) => `<tr><td>${i + 1}</td><td><strong>${esc(k.n)}</strong>${k.alias ? ` (${esc(k.alias)})` : ""} <span lang="as" class="k">${esc(k.as)}</span>${k.c ? `<br><span class="k">${esc(k.c)}</span>` : ""}</td><td>${k.r}</td></tr>`).join("");
document.querySelectorAll("[data-m]").forEach(b => b.onclick = () => { document.querySelectorAll("[data-m]").forEach(x => x.setAttribute("aria-pressed", x === b)); mode = b.dataset.m; showBest(); });
const showBest = () => { const b = best()[mode]; $("best").textContent = b != null ? `Your best: ${b} of ${ROUNDS}` : ""; };
const label = k => k.alias ? `${k.n} (${k.alias})` : k.n;
function start() { r = score = 0; $("intro").hidden = $("done").hidden = true; $("game").hidden = false; round(); $("game").scrollIntoView({ block: "start" }); }
function round() {
  $("pos").textContent = `Round ${r + 1} of ${ROUNDS}`; $("score").textContent = `${score} right`; $("fb").textContent = ""; $("next").hidden = true; $("picked").innerHTML = ""; picked = [];
  if (mode === "order") {
    cur = sh(K.map((_, i) => i)).slice(0, 5); $("q").textContent = "Tap these kings from the earliest to the latest.";
    $("undo").hidden = false; pool(cur.map(i => [i, label(K[i])]), pickOrder);
  } else {
    $("undo").hidden = true;
    const src = mode === "who" ? K.filter(k => k.c) : K.filter(k => k.alias), k = src[Math.random() * src.length | 0];
    const others = sh(src.filter(x => x !== k)).slice(0, 3);
    cur = k;
    if (mode === "who") { $("q").textContent = `Which king? ${k.c}.`; pool(sh([k, ...others]).map(x => [x, label(x)]), pickOne); }
    else { $("q").textContent = `What was the Tai (Ahom) name of ${k.n}?`; pool(sh([k, ...others]).map(x => [x, x.alias]), pickOne); }
  }
}
function pool(items, fn) { $("pool").innerHTML = ""; items.forEach(([v, t]) => { const li = document.createElement("li"), b = document.createElement("button"); b.textContent = t; b.onclick = () => fn(v, b); li.append(b); $("pool").append(li); }); }
function pickOrder(i, b) {
  picked.push(i); b.disabled = true; $("picked").insertAdjacentHTML("beforeend", `<li>${esc(label(K[i]))}</li>`);
  if (picked.length < 5) return;
  const right = [...cur].sort((a, c) => a - c), ok = picked.every((x, j) => x === right[j]);
  [...$("picked").children].forEach((li, j) => { li.className = picked[j] === right[j] ? "ok" : "bad"; li.innerHTML += `<small>${K[picked[j]].r}</small>`; });
  if (!ok) $("fb").textContent = "Right order: " + right.map(x => K[x].n).join(" → ");
  else $("fb").textContent = "Perfect order!";
  end(ok);
}
function pickOne(k, b) {
  const ok = k === cur;
  [...$("pool").querySelectorAll("button")].forEach(x => { x.disabled = true; if (x.textContent === (mode === "who" ? label(cur) : cur.alias)) x.className = "ok"; });
  if (!ok) b.className = "bad";
  $("fb").textContent = (ok ? "Right! " : `It was ${label(cur)}. `) + `${cur.n} reigned ${cur.r}.`; end(ok);
}
function end(ok) { score += ok; $("undo").hidden = true; $("next").hidden = false; $("next").textContent = r < ROUNDS - 1 ? "Next" : "See result"; $("next").focus(); }
$("undo").onclick = () => { if (!picked.length) return; const i = picked.pop(); $("picked").lastElementChild.remove(); [...$("pool").querySelectorAll("button")].find(b => b.textContent === label(K[i])).disabled = false; };
$("next").onclick = () => { if (++r < ROUNDS) return round(); const b = best(); if (b[mode] == null || score > b[mode]) { b[mode] = score; try { localStorage.setItem(KEY, JSON.stringify(b)); } catch {} }
  $("game").hidden = true; $("done").hidden = false; $("res").textContent = `${score} of ${ROUNDS} right`; $("resd").textContent = score >= 8 ? "Excellent. You know your Swargadeos." : "Study the table below and try again."; showBest(); };
$("start").onclick = start; $("again").onclick = start; $("stop").onclick = () => { $("game").hidden = true; $("intro").hidden = false; };
showBest();
})();
