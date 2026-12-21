const HOBBIES = [
  {n:"Photography", part:0, p:"Transfer", out:"Move two steps to the left and the same scene becomes a different picture.", work:"Ask where else a lesson applies, and look at the problem from the customer's or the team's side. New options appear."},
  {n:"Music", part:0, p:"Develop", out:"You drill the scales until they disappear into the music. Only then can you improvise.", work:"Practice is not the opposite of agility. It is what pays for it."},
  {n:"Climbing", part:0, p:"Climate", out:"You try the hard move because someone you trust is holding the rope.", work:"The leader does not climb the wall. The leader holds the rope. Back a reasonable risk that didn't pay off, in public."},
  {n:"Tennis", part:1, p:"Transfer", out:"Every point resets. You can lose the first set and still win the match.", work:"Carry the reset into work: recover quickly after a bad meeting or a lost deal."},
  {n:"Cycling", part:1, p:"Restore", out:"Nobody can stay at the front forever. The best groups have the best rotation.", work:"Rotate the front: notice who has pulled longest, and swap them out before they crack."},
  {n:"Sailing", part:1, p:"Develop", out:"You win the race in the harbour, in the preparation nobody sees.", work:"Drill the planned, and the team can handle the unplanned."},
  {n:"Running", part:2, p:"Restore", out:"Run your own pace, not the pace of whoever just passed you.", work:"A sustainable pace beats heroic bursts on long projects, and keeps people from burning out."},
  {n:"Football", part:2, p:"Climate", out:"Eleven players, one goal. The assist matters as much as the shot.", work:"Teams try bolder passes when a pass that goes astray doesn't cost the player who tried it."},
  {n:"Snowboarding", part:2, p:"Develop", out:"On day one everybody falls. The fall is data, not a verdict.", work:"Give people somewhere to be beginners without it costing them."},
  {n:"Strength training", part:2, p:"Restore", out:"Strength is built between sessions. An effort can leave you tired without leaving you more capable.", work:"Decide what the work is worth before you ask how long it will take, and leave room to recover."},
  {n:"Surfing", part:2, p:"Transfer", out:"You fall far more often than you ride. Surfers paddle back out without drama.", work:"Bring the same calm to setbacks at work. Teams take their cue from how quickly the leader recovers."}
];
const PARTS = ["Learning to see", "Learning with others", "Learning to last"];

const chips = document.getElementById("chips");
const result = document.getElementById("result");
const pillars = [...document.querySelectorAll(".pillar")];

pillars.forEach(el => {
  const names = HOBBIES.filter(h => h.p === el.dataset.p).map(h => h.n);
  el.querySelector(".count").textContent = names.join(" · ");
});

function select(i){
  const h = HOBBIES[i];
  chips.querySelectorAll(".chip").forEach((c, j) => c.setAttribute("aria-pressed", j === i ? "true" : "false"));
  pillars.forEach(p => p.classList.toggle("on", p.dataset.p === h.p));
  result.innerHTML = "";
  result.classList.remove("fade"); void result.offsetWidth; result.classList.add("fade");
  const top = document.createElement("div"); top.className = "r-top";
  const nm = document.createElement("span"); nm.className = "r-name"; nm.textContent = h.n;
  const pl = document.createElement("span"); pl.className = "r-pillar"; pl.textContent = h.p;
  top.append(nm, pl);
  const dl = document.createElement("dl");
  [["What it teaches you", h.out], ["What it looks like at work", h.work]].forEach(([t, d]) => {
    const w = document.createElement("div");
    const dt = document.createElement("dt"); dt.textContent = t;
    const dd = document.createElement("dd"); dd.textContent = d;
    w.append(dt, dd); dl.append(w);
  });
  const foot = document.createElement("p"); foot.className = "r-foot";
  foot.innerHTML = 'Your hobby isn’t here? The book is out in May 2027. <a href="#contact">Join the waitlist</a>.';
  result.append(top, dl, foot);
  current = i;
  if (auto) { const bar = document.createElement("span"); bar.className = "r-timer"; bar.setAttribute("aria-hidden", "true"); result.append(bar); }
}

PARTS.forEach((title, p) => {
  const g = document.createElement("div"); g.className = "chip-group";
  const t = document.createElement("span"); t.className = "chip-part"; t.textContent = "Part " + (p + 1) + " · " + title;
  const row = document.createElement("div"); row.className = "chip-row";
  HOBBIES.forEach((h, i) => {
    if (h.part !== p) return;
    const b = document.createElement("button");
    b.type = "button"; b.className = "chip"; b.textContent = h.n;
    b.addEventListener("click", () => { stopAuto(); select(i); });
    row.append(b);
  });
  g.append(t, row);
  chips.append(g);
});

// Auto-rotate every 10 s while the section is on screen; the first tap on a hobby stops it.
let current = 0, timer = null, inView = false;
let auto = !matchMedia("(prefers-reduced-motion: reduce)").matches;
const AUTO_MS = 10000;
function schedule() {
  clearInterval(timer);
  if (auto && inView) timer = setInterval(() => select((current + 1) % HOBBIES.length), AUTO_MS);
}
function stopAuto() {
  if (!auto) return;
  auto = false;
  clearInterval(timer);
  result.querySelectorAll(".r-timer").forEach(b => b.remove());
  result.setAttribute("aria-live", "polite");
}
if (auto) result.setAttribute("aria-live", "off");
select(0);
if (auto && "IntersectionObserver" in window) {
  new IntersectionObserver(([e]) => {
    const was = inView;
    inView = e.isIntersecting;
    if (inView && !was && auto) select(current);
    schedule();
  }, { threshold: 0.35 }).observe(document.querySelector(".picker"));
} else if (auto) { inView = true; schedule(); }

// Service buttons prefill the inquiry form
document.querySelectorAll("button[data-svc]").forEach(b => b.addEventListener("click", () => {
  document.getElementById("q-service").value = b.dataset.svc;
  document.getElementById("contact").scrollIntoView();
  setTimeout(() => document.getElementById("q-first").focus({ preventScroll: true }), 400);
}));

/* ---------- Forms → Google Sheet (see SETUP.md) ---------- */
// Paste the web app URL from Google Apps Script between the quotes.
const FORM_ENDPOINT = "https://script.google.com/macros/s/AKfycbwzDPZtyzXfCXqRqCEyV7KIwcS0Cz9fIDjcullZGWUS50NzSShk6kahWgAfeLYTpJTUkQ/exec";

function check(form) {
  let first = null;
  form.querySelectorAll("[required]").forEach(el => {
    const bad = el.type === "checkbox" ? !el.checked
      : !el.value.trim() || (el.type === "email" && !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(el.value.trim()));
    el.setAttribute("aria-invalid", bad ? "true" : "false");
    if (bad && !first) first = el;
  });
  if (first) { first.focus(); return false; }
  return true;
}

async function send(form, data, thanks) {
  const btn = form.querySelector('button[type="submit"]');
  const status = form.querySelector(".form-status");
  const label = btn.textContent;
  btn.disabled = true; btn.textContent = "Sending…"; status.hidden = true;
  let message = "We couldn't send this. Check your connection and try again.";
  try {
    if (FORM_ENDPOINT.indexOf("PASTE_") === 0) { message = "This form isn't connected yet."; throw 0; }
    const res = await fetch(FORM_ENDPOINT, { method: "POST", body: new URLSearchParams(data) });
    const out = await res.json();
    if (!out.ok) { if (out.error) message = out.error; throw 0; }
    const box = document.createElement("div");
    box.className = "sent"; box.setAttribute("role", "status");
    const p = document.createElement("p");
    p.textContent = out.already ? "You're already on the list. Thank you!" : thanks;
    box.append(p);
    form.replaceWith(box);
  } catch (e) {
    status.textContent = message; status.hidden = false;
    btn.disabled = false; btn.textContent = label;
  }
}

document.getElementById("newsletter").addEventListener("submit", e => {
  e.preventDefault();
  const f = e.currentTarget;
  if (!check(f)) return;
  send(f, {
    type: "subscribe",
    email: f.email.value.trim(),
    consent: f.consent.checked ? "yes" : "no",
    source: "Website",
    website: f.website.value
  }, "You're on the list! Check your inbox for a welcome email.");
});

document.getElementById("inquiry").addEventListener("submit", e => {
  e.preventDefault();
  const f = e.currentTarget;
  if (!check(f)) return;
  send(f, {
    type: "inquiry",
    first: f.first.value.trim(),
    last: f.last.value.trim(),
    email: f.email.value.trim(),
    company: f.company.value.trim(),
    service: f.service.value,
    details: f.details.value.trim(),
    website: f.website.value
  }, "Thank you! Welton will be in touch about a discovery call.");
});
