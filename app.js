const HOBBIES = [
  {n:"Photography", part:0, p:"Perspective", out:"Move two steps to the left and the same scene becomes a different picture.", work:"Look at the problem from the customer's or the team's side, and new options appear."},
  {n:"Music", part:0, p:"Purpose", out:"You practice scales for hours because you want to play music that moves people.", work:"Routine work feels lighter when people know what it is for."},
  {n:"Climbing", part:0, p:"Purpose", out:"You read the whole route before the first move, and trust your partner on belay.", work:"Teams commit harder when they can see where the effort leads and know someone has their back."},
  {n:"Tennis", part:1, p:"Resilience", out:"Every point resets. You can lose the first set and still win the match.", work:"Reset quickly after a bad meeting or a lost deal. Momentum belongs to whoever recovers first."},
  {n:"Cycling", part:1, p:"Discipline", out:"Long climbs are won by steady pacing, not by sprinting the first switchback.", work:"Sustainable pace beats heroic bursts on long projects, and keeps people from burning out."},
  {n:"Sailing", part:1, p:"Perspective", out:"You can't control the wind. You can only read it and trim the sails.", work:"Strong leaders adapt the plan to conditions they can't change, and keep the crew pointed at the mark."},
  {n:"Running", part:2, p:"Discipline", out:"Progress comes from the runs you do on days you don't feel like it.", work:"Consistency is what makes a leader trustworthy. People rely on what you do every week."},
  {n:"Football", part:2, p:"Purpose", out:"Eleven players, one goal. The assist matters as much as the shot.", work:"Shared goals turn talented individuals into a team that wins together."},
  {n:"Snowboarding", part:2, p:"Perspective", out:"Look down the slope, not at your board, and the turns take care of themselves.", work:"Keep your eyes on where the team is going, not on today's bumps."},
  {n:"Strength training", part:2, p:"Discipline", out:"Strength is built between sessions. An effort can leave you tired without leaving you more capable.", work:"Know what the work is building, track it honestly, and leave room to recover."},
  {n:"Surfing", part:2, p:"Resilience", out:"You fall far more often than you ride. Surfers paddle back out without drama.", work:"Treat setbacks as reps. Teams take their cue from how quickly the leader recovers."}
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
  const pl = document.createElement("span"); pl.className = "r-pillar"; pl.textContent = "Builds " + h.p;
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
