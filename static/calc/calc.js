(() => {
"use strict";
const $ = id => document.getElementById(id), r2 = x => Math.round(x * 100) / 100;
function guess() {
  const m = +$("m").value || 1, n = +$("n").value, k = +$("k").value, e = Math.min(+$("e").value, k - 2);
  const EV = x => m / (k - x) - n * (k - x - 1) / (k - x), ev = EV(e);
  let need = null; for (let x = 0; x <= k - 2; x++) if (EV(x) > 0.001) { need = x; break; }
  $("verdict").textContent = ev > 0.001 ? "Yes, guess." : ev < -0.001 ? "No, leave it blank." : "It makes no difference on average.";
  const rule = n === 0 ? "With no negative marking, never leave a question blank."
    : need === 0 ? "Here even a blind guess pays."
    : need === null ? "Here a random guess does not pay even between the last two options."
    : `Here a guess starts to pay once you can rule out ${need} ${need === 1 ? "option" : "options"}.`;
  $("why").textContent = `Choosing at random from ${k - e} options, you are right ${r2(100 / (k - e))}% of the time, so a guess is worth ${ev >= 0 ? "+" : ""}${r2(ev)} marks on average. ${rule} A real hunch beats random, so a half-known answer is worth more than this.`;
}
const parse = v => { const [y, mo, d] = v.split("-").map(Number); return { y, mo, d }; };
function ageAt(b, c) { let y = c.y - b.y, mo = c.mo - b.mo, d = c.d - b.d; if (d < 0) { mo--; d += new Date(c.y, c.mo - 1, 0).getDate(); } if (mo < 0) { y--; mo += 12; } return { y, mo, d }; }
const fmtD = (y, mo, d) => new Date(y, mo - 1, d).toLocaleDateString("en-IN", { day: "numeric", month: "long", year: "numeric" });
function age() {
  if (!$("dob").value || !$("cut").value) { $("age").textContent = "Enter your date of birth."; $("elig").textContent = ""; return; }
  const b = parse($("dob").value), c = parse($("cut").value), a = ageAt(b, c);
  const mx = +$("max").value + +$("cat").value + ($("pwd").checked ? 10 : 0), mn = +$("min").value;
  $("age").textContent = `${a.y} years, ${a.mo} months, ${a.d} days`;
  // born on or before cut − min years, and after cut − (max+1) years
  const late = fmtD(c.y - mn, c.mo, c.d), early = new Date(c.y - mx - 1, c.mo - 1, c.d + 1);
  const ok = a.y >= mn && a.y <= mx;
  $("elig").innerHTML = `${ok ? "<strong>You are within the age limit.</strong>" : `<strong>You are outside the age limit</strong> (${a.y < mn ? `under ${mn}` : `over ${mx}`}).`} With these settings the upper limit is ${mx}. Eligible dates of birth: ${early.toLocaleDateString("en-IN", { day: "numeric", month: "long", year: "numeric" })} to ${late}.`;
}
["m", "n", "k", "e"].forEach(id => $(id).oninput = guess);
["dob", "cut", "min", "max", "cat", "pwd"].forEach(id => $(id).oninput = age);
$("cut").value = `${new Date().getFullYear()}-01-01`;
guess(); age();
})();
