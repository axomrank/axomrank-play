// Study planner: weights General-studies subtopics by their share of real questions (all years + last 3 years).
(() => {
"use strict";
const D = window.PLANNER, $ = id => document.getElementById(id), KEY = "axr-plan";
const ORDER = ["ADRE (Grade III/IV)", "APSC CCE Prelims", "Assam Police", "Teacher eligibility", "Health (DHS/DME)", "Clerical & court", "APSC departmental posts", "B.Ed entrance", "Other state bodies"];
const store = { get() { try { return JSON.parse(localStorage.getItem(KEY)) || null; } catch { return null; } }, set(v) { try { localStorage.setItem(KEY, JSON.stringify(v)); } catch {} } };
const esc = s => String(s).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
$("fam").innerHTML = ORDER.filter(f => D[f]).map(f => `<option>${esc(f)}</option>`).join("");
function make(fam, days, hrs, start) {
  const T = D[fam].topics.map(t => ({ ...t, w: t.pct * 0.6 + t.rec * 0.4 })).filter(t => t.w > 0);
  const mocks = new Set(); for (let d = 7; d <= days; d += 7) mocks.add(d);
  const rev = Math.max(2, Math.round(days * 0.12));
  const studyDays = []; for (let d = 1; d <= days - rev; d++) if (!mocks.has(d)) studyDays.push(d);
  const per = Math.min(4, Math.max(1, Math.round(hrs * 0.8)));          // topics a day
  const slots = studyDays.length * per;
  // take topics in weight order until 90% of the weight is covered or the slots run out; big topics get 2 or 3 slots
  const total = T.reduce((a, t) => a + t.w, 0); let cum = 0; const chosen = [];
  for (const t of T) { if (cum / total >= 0.9 || chosen.length >= slots) break; chosen.push(t); cum += t.w; }
  const extra = Math.max(0, slots - chosen.length); const W = chosen.reduce((a, t) => a + t.w, 0);
  chosen.forEach(t => t.k = 1 + Math.floor(extra * t.w / W));
  // round-robin by subject so a day mixes subjects
  const bySub = {}; chosen.forEach(t => { for (let i = 0; i < t.k; i++) (bySub[t.s] ??= []).push({ ...t, part: t.k > 1 ? i + 1 : 0 }); });
  const subs = Object.keys(bySub).sort((a, b) => bySub[b].length - bySub[a].length), queue = [];
  while (subs.some(s => bySub[s].length)) subs.forEach(s => bySub[s].length && queue.push(bySub[s].shift()));
  const plan = [];
  for (let d = 1; d <= days; d++) {
    if (mocks.has(d) && d <= days - rev) plan.push({ d, type: "mock" });
    else if (d > days - rev) plan.push({ d, type: "rev", items: T.slice((d - (days - rev) - 1) * 4, (d - (days - rev)) * 4) });
    else plan.push({ d, type: "study", items: queue.splice(0, per) });
  }
  return { fam, days, hrs, start, plan, done: [], covered: Math.round(100 * cum / total) };
}
function show(P) {
  const F = D[P.fam], subj = {};
  F.topics.forEach(t => subj[t.s] = (subj[t.s] || 0) + t.pct);
  const top = Object.entries(subj).sort((a, b) => b[1] - a[1]).slice(0, 8), max = top[0][1];
  $("basis").textContent = `Based on ${F.questions.toLocaleString("en-IN")} general-studies questions from ${F.papers} real ${P.fam} papers (${F.years.join("–")}). The plan covers the topics behind about ${P.covered}% of those questions. Subject-specific papers (engineering, law and so on) are not included.`;
  $("bars").innerHTML = top.map(([s, v]) => `<div><span>${esc(s)}</span><i style="width:${Math.round(100 * v / max)}%"></i><span>${v.toFixed(0)}%</span></div>`).join("");
  const date = d => new Date(P.start + (d - 1) * 864e5).toLocaleDateString("en-IN", { weekday: "short", day: "numeric", month: "short" });
  $("plan").innerHTML = P.plan.map(x => `<li class="day ${x.type === "mock" ? "mock" : x.type === "rev" ? "rev" : ""} ${P.done.includes(x.d) ? "done" : ""}"><h3>Day ${x.d} · ${date(x.d)}<label class="noprint"><input type="checkbox" data-d="${x.d}" ${P.done.includes(x.d) ? "checked" : ""}> Done</label></h3>
    ${x.type === "mock" ? `<p>Take a full timed mock test, then go over every wrong answer. <a href="https://mock.axomrank.com/">Open mock tests</a></p>`
    : `<p class="k">${x.type === "rev" ? "Revision: go back over the most-asked topics" : ""}</p><ul>${x.items.map(t => `<li><strong>${esc(t.st)}</strong>${t.part ? ` (part ${t.part})` : ""}<br><span class="k">${esc(t.s)} · ${esc(t.t)} · ${t.pct.toFixed(1)}% of questions</span></li>`).join("") || "<li>Catch up on anything you missed.</li>"}</ul>`}</li>`).join("");
  $("prog").textContent = `${P.done.length} of ${P.days} days done.`;
  $("out").hidden = false;
  $("plan").querySelectorAll("input").forEach(c => c.onchange = () => { const d = +c.dataset.d; P.done = c.checked ? [...new Set([...P.done, d])] : P.done.filter(x => x !== d); store.set(P); show(P); });
}
$("make").onclick = () => { const days = Math.max(7, Math.min(365, +$("days").value || 60)); const P = make($("fam").value, days, +$("hrs").value, new Date().setHours(0, 0, 0, 0)); store.set(P); show(P); $("out").scrollIntoView({ block: "start" }); };
const saved = store.get(); if (saved && D[saved.fam]) { $("fam").value = saved.fam; $("days").value = saved.days; $("hrs").value = saved.hrs; show(saved); }
})();
