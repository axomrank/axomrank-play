(() => {
"use strict";
const T = window.TERMS, $ = id => document.getElementById(id);
const esc = s => String(s).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
const sh = a => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = Math.random() * (i + 1) | 0; [a[i], a[j]] = [a[j], a[i]]; } return a; };
const cats = ["All", ...new Set(T.map(t => t.c))]; let cat = "All";
$("intro").textContent = `${T.length} terms from Assam history, culture and the Constitution, in English and Assamese. Search either language.`;
$("cats").innerHTML = cats.map((c, i) => `<button class="chip" data-c="${esc(c)}" aria-pressed="${!i}">${esc(c)}</button>`).join("");
$("cats").querySelectorAll("button").forEach(b => b.onclick = () => { $("cats").querySelectorAll("button").forEach(x => x.setAttribute("aria-pressed", x === b)); cat = b.dataset.c; render(); });
const pool = () => T.filter(t => cat === "All" || t.c === cat);
function render() {
  const q = $("q").value.trim().toLowerCase().normalize("NFC"), rows = pool().filter(t => !q || (t.en + " " + t.as + " " + t.d + " " + t.da).toLowerCase().normalize("NFC").includes(q));
  $("count").textContent = `${rows.length} ${rows.length === 1 ? "term" : "terms"}`;
  $("list").innerHTML = rows.map(t => `<tr><td><strong>${esc(t.en)}</strong>${t.d ? `<br><span class="k">${esc(t.d)}</span>` : ""}</td><td lang="as"><strong>${esc(t.as)}</strong>${t.da ? `<br><span class="k">${esc(t.da)}</span>` : ""}</td></tr>`).join("") || `<tr><td colspan="2">No match.</td></tr>`;
}
$("q").oninput = render; render();
let deck = [], i = 0, sc = 0;
function ask() {
  const t = deck[i], toAs = Math.random() < .5, others = sh(pool().filter(x => x !== t)).slice(0, 3);
  $("qpos").textContent = `${i + 1} of ${deck.length}`; $("qscore").textContent = `${sc} right`; $("qfb").textContent = ""; $("qnext").hidden = true;
  $("qq").textContent = toAs ? `Which is the Assamese for "${t.en}"?` : `What is "${t.as}" in English?`;
  $("qo").innerHTML = ""; sh([t, ...others]).forEach(x => { const li = document.createElement("li"), b = document.createElement("button"); b.textContent = toAs ? x.as : x.en; if (toAs) b.lang = "as";
    b.onclick = () => { const ok = x === t; sc += ok; $("qo").querySelectorAll("button").forEach(y => { y.disabled = true; if (y.textContent === (toAs ? t.as : t.en)) y.className = "ok"; }); if (!ok) b.className = "bad";
      $("qfb").textContent = (ok ? "Right! " : `It's ${t.en} = ${t.as}. `) + (t.d || ""); $("qnext").hidden = false; $("qnext").textContent = i < deck.length - 1 ? "Next" : "Finish"; $("qnext").focus(); };
    li.append(b); $("qo").append(li); });
}
$("quiz").onclick = () => { deck = sh(pool()).slice(0, 10); i = sc = 0; $("qz").hidden = false; ask(); $("qz").scrollIntoView({ block: "start" }); };
$("qnext").onclick = () => { if (++i < deck.length) return ask(); $("qq").textContent = `${sc} of ${deck.length} right.`; $("qo").innerHTML = ""; $("qfb").textContent = "Tap Quiz me for another 10."; $("qnext").hidden = true; };
$("qstop").onclick = () => $("qz").hidden = true;
})();
