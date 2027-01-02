// Everything is kept in this browser only (localStorage). Nothing is sent anywhere, except a message someone chooses to send with the contact form.
"use strict";
const $ = id => document.getElementById(id);
const NUM = ["I", "II", "III", "IV", "V", "VI"];
const BIBLES = { NIV: "NIV", ESV: "ESV", KJV: "KJV", NKJV: "NKJV", NLT: "NLT", CSB: "CSB", NASB: "NASB", NRSVUE: "NRSVue", WEB: "WEB" };
const KEY = "comfortable-way", CODE = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_";

// Days are whole numbers (days since 1970), so time zones and clock changes can't move them.
const dayOf = text => Math.round(Date.parse(text + "T00:00:00Z") / 864e5);
const isoOf = day => new Date(day * 864e5).toISOString().slice(0, 10);
const say = (day, options = { weekday: "long", month: "long", day: "numeric" }) => new Intl.DateTimeFormat("en-US", { ...options, timeZone: "UTC" }).format(new Date(day * 864e5));
const today = () => { const d = new Date(); return Math.round(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 864e5); };
const isSunday = day => (day + 4) % 7 === 0;
const esc = text => String(text).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));

let state = null, shown = null, message = "", stored = true, before = -1;
const ROMAN = i => `<span class="num">${NUM[i]}</span>`;

// Keeps a bookmark inside the real books, chapters and verses.
function place(m, i) {
  const books = SECTIONS[i][1], b = books[m && m[0]] ? +m[0] : 0, within = (n, top) => Math.min(Math.max(parseInt(n) || 1, 1), top);
  const c = within(m && m[1], books[b][1]);
  return [b, c, within(m && m[2], VERSES[books[b][0]][c - 1])];
}
function clean(s) { // also guards against a damaged or made-up progress link
  if (!s || typeof s !== "object") return null;
  const bible = BIBLES[s.bible] ? s.bible : "NIV";
  if (s.mode === "year" && SCHEDULES[s.days] && /^\d{4}-\d\d-\d\d$/.test(s.start) && dayOf(s.start) > 0) {
    const done = String(s.done || "").replace(/[^\w-]/g, "A").slice(0, s.days).padEnd(+s.days, "A");
    const left = Math.min(Math.max(parseInt(s.left) || 0, 0), +s.days); // unread days before this one were set aside
    return { mode: "year", days: String(s.days), start: s.start, done, left, bible };
  }
  if (s.mode === "own" && Array.isArray(s.marks) && s.marks.length === 6) {
    let marks = s.marks.map(place), next = marks.map((m, i) => Array.isArray(s.next) && s.next[i] ? place(s.next[i], i) : null);
    const isDay = text => /^\d{4}-\d\d-\d\d$/.test(text), was = Array.isArray(s.lit) && isDay(s.lit[0]) ? [s.lit[0], s.lit[1] & 63] : [isoOf(today()), 0];
    let asks = marks.map((m, i) => Array.isArray(s.asks) && isDay(s.asks[i]) ? s.asks[i] : null), lit = was; // asks: the day a reading was checked with no word on where it stopped
    if (was[0] !== isoOf(today())) { // a new day: bookmarks move, open questions are kept, and the sunrise starts again
      asks = asks.map((day, i) => next[i] ? null : was[1] >> i & 1 ? was[0] : day);
      marks = marks.map((m, i) => next[i] || m); next = next.map(() => null); lit = [isoOf(today()), 0];
    }
    return { mode: "own", marks, next, asks, lit, extra: !!s.extra && was[0] === lit[0], bible }; // extra: today's six are done and the reader kept going
  }
  return null;
}
function save() { try { localStorage.setItem(KEY, JSON.stringify(state)); stored = true; } catch { stored = false; } }
function load() { try { state = clean(JSON.parse(localStorage.getItem(KEY))); } catch { state = null; } }

// The calendar date of each reading. In the six-day plan Sundays have none.
function dates(s = state) {
  const out = []; let day = dayOf(s.start);
  while (out.length < +s.days) { if (s.days !== "313" || !isSunday(day)) out.push(day); day++; }
  return out;
}
const aside = () => state.mode === "year" ? dates().map((d, n) => n).filter(n => n < state.left && maskOf(n) !== 63) : [];
const maskOf = i => CODE.indexOf(state.done[i]);
const setMask = (i, mask) => { state.done = state.done.slice(0, i) + CODE[mask] + state.done.slice(i + 1); };
const link = ref => "https://www.biblegateway.com/passage/?search=" + encodeURIComponent(ref) + "&version=" + state.bible;
const reading = (ref, title = ref) => `<a href="${link(ref)}" target="_blank" rel="noopener">${esc(title)}</a>`;
const openAll = refs => `<div class="all"><a class="button" href="${link(refs.join("; "))}" target="_blank" rel="noopener">Open all six readings</a>
    <p>Passages open on Bible Gateway, a separate site that shows ads and a newsletter sign-up.</p></div>`;
const tell = text => { $("said").textContent = text; }; // read out by screen readers
const settings = () => `<details id="settings"><summary>Settings</summary>
  <label for="bible">Open passages in</label>
  <select id="bible">${Object.entries(BIBLES).map(([v, n]) => `<option value="${v}"${v === state.bible ? " selected" : ""}>${n}</option>`).join("")}</select>
  ${aside().length ? `<h3>Days you left</h3><div class="acts"><button data-do="earliest">Go to the first one</button></div>` : ""}
  ${state.mode === "year" ? `<h3>Put it in your calendar</h3>
  <div class="acts"><div><label for="at">Remind me at</label><input type="time" id="at" value="07:00"></div><button data-do="calendar">Download calendar file</button></div>
  <h3>Print</h3><div class="acts"><button data-do="print">Print my schedule with dates</button></div>` : ""}
  <h3>Move to another phone or computer</h3>
  <p>This makes a link that holds your place. Open it on the other device.</p>
  <div class="acts"><button data-do="copy">Copy my progress link</button></div>
  <h3>Stop this plan</h3><p>This clears your place on this device.</p><div class="acts"><button data-do="over">Stop this plan</button></div></details>`;

function draw() {
  // Two views: today's reading, and the main page. A saved plan opens on the reading. Any other # address is a place on the main page.
  const box = $("today"), reads = !!state && /^(#today)?$/.test(location.hash);
  box.hidden = !reads; document.body.classList.toggle("active", reads);
  const to = reads ? ["#home", "Main page"] : state ? ["#today", "Today's reading"] : ["#use", "Use the plan"];
  $("switch").href = to[0]; $("switch").textContent = to[1];
  $("begin").href = state ? "#today" : "#use"; $("begin").textContent = state ? "Continue reading" : "Start reading";
  if (!reads) return;
  if (state.mode === "own") state = clean(state);
  const note = (message ? `<p>${esc(message)}</p>` : "") + (stored ? "" : "<p>This browser isn't saving your place. Private browsing can cause that.</p>");
  const top = note ? `<div class="note">${note}</div>` : "";
  const mine = state.mode === "own", panel = mine ? own(top) : year(top), mask = mine ? state.lit[1] : maskOf(shown);
  const count = NUM.filter((n, i) => mask >> i & 1).length, rest = !mine && resting(), extra = mine && state.extra, from = before < 0 ? count : before;
  const view = rest || extra ? peak(6, "Longs Peak in full sunlight") : peak(count, `Longs Peak at sunrise, ${count} of 6 readings done`, from);
  const kept = [...box.querySelectorAll("details[open]")].map(d => d.id);
  box.innerHTML = `<div class="slim" aria-hidden="true">${view}<b>${rest ? "Today is open" : extra ? "Extra reading" : count === 6 ? "The whole mountain is in the light" : count + " of 6"}</b></div><div class="pic">${view}${count === 6 && !rest && !extra ? '<p class="full">The whole mountain is in the light.</p>' : ""}</div><div>${panel}<p><a href="#home">Back to the main page</a></p></div>`;
  for (const id of kept) if ($(id)) $(id).open = true;
  before = -1; watch.disconnect(); watch.observe(box.querySelector(".pic"));
}
// On a phone, a slim bar with the mountain appears once the big picture has scrolled away.
const watch = new IntersectionObserver(seen => document.body.classList.toggle("slimmed", !seen.at(-1).isIntersecting));
const upcoming = when => { const i = when.findIndex(d => d >= today()); return i < 0 ? when.length - 1 : i; };
// Sunday in the six-day plan, once it has begun and before it ends
const resting = (when = dates()) => state.days === "313" && isSunday(today()) && today() > when[0] && today() < when.at(-1) && shown === upcoming(when);

function year(top) {
  const plan = SCHEDULES[state.days], when = dates(), now = today(), total = plan.length;
  const i = shown ?? upcoming(when); shown = i;
  const open = when.map((d, n) => n).filter(n => n >= state.left && when[n] < now && maskOf(n) !== 63), rest = resting(when);
  const read = when.filter((d, n) => maskOf(n) === 63).length;
  const mask = maskOf(i), here = when[i];
  const lanes = NUM.map((n, s) => { let c = 0; for (let k = 0; k < total; k++) if (maskOf(k) >> s & 1) c++; const part = Math.round(c / total * 100); return `<span>${SECTIONS[s][0]}</span><div class="lane" data-n="${s}"><i style="width:${c / total * 100}%"></i></div><span>${part}%</span>`; }).join("");
  const from = Math.max(0, Math.min(i - 3, total - 7)), days = when.slice(from, from + 7).map((d, k) => { const n = from + k, m = maskOf(n), c = NUM.filter((x, s) => m >> s & 1).length;
    return `<li><button data-do="go" data-s="${n}" ${n === i ? 'aria-current="date"' : ""} aria-label="${say(d)}, ${c} of 6 read"><span class="mini" style="--p:${c / 6 * 100}%"></span>${say(d, { weekday: "short" })}</button></li>`; }).join("");
  let line = `Day ${i + 1} of ${total}`;
  if (here > now && i === when.findIndex(d => d >= now)) line += `. Starts ${here - now === 1 ? "tomorrow" : "in " + (here - now) + " days"}.`;
  return `<div class="dayhead"><div><h2>${say(rest ? now : here)}</h2><p>${rest ? "Today is open. There is nothing you need to read." : line}</p></div>
    <div class="steps"><button data-do="back" ${i ? "" : "disabled"} aria-label="Day before">Back</button><button data-do="now">Today</button><button data-do="next" ${i < total - 1 ? "" : "disabled"} aria-label="Day after">Next</button></div></div>
    ${top}${rest ? `<h3>Next: ${say(here)}</h3>` : ""}${openAll(plan[i])}
    <ul class="rows">${plan[i].map((ref, s) => { const on = mask >> s & 1; return `<li data-n="${s}" class="${on ? "done" : ""}">${ROMAN(s)}<div>${reading(ref)}<small>${SECTIONS[s][0]}</small></div><label class="tick"><input type="checkbox" data-s="${s}" ${on ? "checked" : ""} aria-label="Read ${esc(ref)}"></label></li>`; }).join("")}</ul>
    <ul class="days">${days}</ul>
    ${open.length ? `<div class="note"><p>${open.length === 1 ? "One earlier day is" : open.length + " earlier days are"} unread. You can keep going from today.</p>
      <div class="acts"><button data-do="leave">Leave ${open.length === 1 ? "that day" : "those days"}</button><button data-do="first">Go to the first unread day</button><button data-do="move">Move the schedule</button></div></div>` : ""}
    <h3>${read === total ? "You have read the whole Bible" : read + " of " + total + " days read"}</h3>${climb(read / total)}<h3>By section</h3><div class="lanes">${lanes}</div>${settings()}`;
}

// His way. A bookmark is [book, chapter, verse] within its section, and verse is where to start.
const bookOf = ([b], s) => SECTIONS[s][1][b];
const lastOf = (m, s) => VERSES[bookOf(m, s)[0]][m[1] - 1];
const chapterOf = (m, s) => { const [name, chapters] = bookOf(m, s); return chapters === 1 ? name : name + " " + m[1]; };
const titleOf = (m, s) => chapterOf(m, s) + (m[2] > 1 ? ", from verse " + m[2] : "");
function passageOf(m, s) { // what Bible Gateway is asked for
  const last = lastOf(m, s), part = m[2] === last ? last : m[2] + "-" + last;
  return m[2] === 1 ? chapterOf(m, s) : bookOf(m, s)[1] === 1 ? `${chapterOf(m, s)} ${part}` : `${chapterOf(m, s)}:${part}`;
}
function after([b, c, v], s, stop) { // where to start next time. No stop means the chapter was finished.
  if (stop && stop < lastOf([b, c, v], s)) return [b, c, stop + 1];
  return c < bookOf([b], s)[1] ? [b, c + 1, 1] : [(b + 1) % SECTIONS[s][1].length, 1, 1];
}
function settle(s, stop) { // today's answer waits until tomorrow. A late answer moves the bookmark now.
  const to = after(state.marks[s], s, stop);
  if (state.lit[1] >> s & 1) state.next[s] = to; else state.marks[s] = to;
  state.asks[s] = null;
}
const WORDS = ["", "one", "two", "three", "four", "five", "six"];
const waiting = () => NUM.map((n, s) => s).filter(s => state.asks[s] && !(state.lit[1] >> s & 1));
// What the one-tap button settles: all of today's, once six are checked, or else the questions left from before.
const unsettled = () => state.lit[1] === 63 ? NUM.map((n, s) => s).filter(s => !state.next[s]) : waiting();
const dayRead = iso => today() - dayOf(iso) === 1 ? "Yesterday" : "Last time";
const pick = (s, k, name, now, all) => `<select data-s="${s}" data-k="${k}" aria-label="${name}, section ${s + 1}">${all.map(([value, text]) => `<option value="${value}"${value === now ? " selected" : ""}>${text}</option>`).join("")}</select>`;
const upTo = (from, to) => Array.from({ length: to - from + 1 }, (_, n) => [from + n, from + n]);

function own(top) {
  const open = unsettled(), allRead = state.lit[1] === 63, many = open.length > 1, done = allRead ? "You're done for today. " : "";
  const box = (text, name, label) => `<div class="note"><p>${done}${text}</p>${name ? `<div class="acts"><button data-do="${name}">${label}</button></div>` : ""}</div>`;
  const all = many ? box(`Where did you stop${allRead ? "" : ` in your last ${WORDS[open.length]} readings`}? Answer each one ${allRead ? "in the list" : "below"}, or move them all on.`, "finishall", `I finished all ${WORDS[open.length]} chapters`)
    : !allRead ? "" : open.length ? box(`Where did you stop in ${titleOf(state.marks[open[0]], open[0])}? Answer that one in the list.`) : box("Your next readings will be here tomorrow.", "more", "Keep reading now");
  return `<div class="dayhead"><div><h2>${say(today())}</h2><p>${state.extra ? "You finished today's readings. These are extra, and what you don't check will be here tomorrow." : "A few verses from each section"}</p></div></div>${top}${all}${openAll(state.marks.map(passageOf))}
    <ul class="rows own">${state.marks.map((m, s) => {
      const on = state.lit[1] >> s & 1, next = state.next[s], to = next || m, books = SECTIONS[s][1], title = titleOf(m, s);
      const old = !on && state.asks[s], ask = on && !next || old ? `<div class="ask" role="group" aria-label="Where did you stop in ${title}?"><p>${old ? `${dayRead(old)} you read ${title}. ` : ""}Where did you stop?</p>
        <button class="button" data-do="finish" data-s="${s}">Finished the ${bookOf(m, s)[1] === 1 ? "book" : s === 1 ? "psalm" : "chapter"}</button>
        <label>Stopped at verse <select data-s="${s}" data-k="stop"><option value="">Choose</option>${upTo(m[2], lastOf(m, s)).map(([v]) => `<option>${v}</option>`).join("")}</select></label></div>` : "";
      return `<li data-n="${s}" class="${on ? "done" : ""}">${ROMAN(s)}<div>${reading(passageOf(m, s), title)}${ask}${next ? `<p class="then">Next time: ${titleOf(next, s)}</p>` : ""}
        <details id="place-${s}"><summary>Change place</summary><div class="place">
        ${books.length > 1 ? pick(s, 0, "Book", to[0], books.map((x, n) => [n, x[0]])) : `<span>${books[0][0]}</span>`}
        ${bookOf(to, s)[1] > 1 ? pick(s, 1, "Chapter", to[1], upTo(1, bookOf(to, s)[1])) : ""}
        <label>from verse ${pick(s, 2, "Verse", to[2], upTo(1, lastOf(to, s)))}</label></div></details></div>
        <label class="tick"><input type="checkbox" data-s="${s}" data-k="lit" ${on ? "checked" : ""} aria-label="Read ${title}"></label></li>`; }).join("")}</ul>${allRead ? all : ""}${settings()}`;
}

const unread = () => dates().findIndex((d, n) => n >= state.left && maskOf(n) !== 63);
const act = {
  back() { shown--; }, next() { shown++; }, now() { shown = null; },
  go(el) { shown = +el.dataset.s; },
  first() { shown = unread(); },
  earliest() { shown = aside()[0]; },
  leave() { state.left = upcoming(dates()); if (today() > dates().at(-1)) state.left = +state.days; save(); message = "Those days are set aside. You can find them under Settings."; },
  move() { // the first unread day becomes today, or the next reading day
    const i = unread();
    let day = today(); if (state.days === "313" && isSunday(day)) day++;
    for (let left = i; left > 0;) { day--; if (state.days !== "313" || !isSunday(day)) left--; }
    state.start = isoOf(day); shown = null; save();
    message = "Schedule moved. You will finish on " + say(dates().at(-1), { month: "long", day: "numeric", year: "numeric" }) + ".";
  },
  finish(el) { settle(+el.dataset.s); save(); },
  finishall() { const open = unsettled(), allRead = state.lit[1] === 63; open.forEach(s => settle(s)); if (!allRead) message = "Moved on. Your bookmarks are at the next chapter."; save(); },
  more() { state.marks = state.marks.map((m, s) => state.next[s] || m); state.next = state.next.map(() => null); state.lit[1] = 0; state.extra = true; save(); },
  async copy() {
    const url = location.origin + location.pathname + "#p=" + btoa(JSON.stringify(state)).replace(/\+/g, "-").replace(/\//g, "_").replace(/=/g, "");
    try { await navigator.clipboard.writeText(url); message = "Link copied. It holds your place as of now."; }
    catch { prompt("Copy this link:", url); }
  },
  over() { if (confirm("Stop this plan and clear your place on this device?")) { state = null; shown = null; try { localStorage.removeItem(KEY); } catch {} location.hash = "use"; } },
  print() {
    const plan = SCHEDULES[state.days];
    $("print").innerHTML = `<h2>A Comfortable Way to Read the Bible</h2><p>From the handwritten plan of Sterling Theobald</p><table><thead><tr><th>Day</th>${SECTIONS.map(s => `<th>${s[0]}</th>`).join("")}</tr></thead><tbody>${dates().map((d, i) => `<tr><td>${say(d, { weekday: "short", month: "short", day: "numeric" })}</td>${plan[i].map((r, s) => `<td>${maskOf(i) >> s & 1 ? "&#9745;" : "&#9744;"} ${esc(r)}</td>`).join("")}</tr>`).join("")}</tbody></table>`;
    document.body.classList.add("sched"); window.print();
  },
  calendar() {
    const at = (/^\d\d:\d\d$/.test($("at").value) ? $("at").value : "07:00").replace(":", "") + "00";
    const file = new Blob([calendarFile(at)], { type: "text/calendar" }), a = document.createElement("a");
    a.href = URL.createObjectURL(file); a.download = "bible-reading-plan.ics"; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 1e4);
  },
};
addEventListener("afterprint", () => document.body.classList.remove("sched"));

function calendarFile(at) {
  const fold = line => { const parts = []; while (line.length > 73) { parts.push(line.slice(0, 73)); line = " " + line.slice(73); } return parts.concat(line).join("\r\n"); };
  const stamp = new Date().toISOString().replace(/[-:]|\.\d+/g, ""), text = t => t.replace(/([,;\\])/g, "\\$1");
  const events = dates().flatMap((d, i) => ["BEGIN:VEVENT", `UID:${state.days}-${i + 1}-${state.start}@comfortable-way`, "DTSTAMP:" + stamp,
    `DTSTART:${isoOf(d).replace(/-/g, "")}T${at}`, "DURATION:PT15M", "TRANSP:TRANSPARENT", `SUMMARY:Bible reading\\, day ${i + 1}`,
    "DESCRIPTION:" + SCHEDULES[state.days][i].map(text).join("\\n"), "BEGIN:VALARM", "ACTION:DISPLAY", "DESCRIPTION:Bible reading", "TRIGGER:PT0M", "END:VALARM", "END:VEVENT"]);
  return ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//A Comfortable Way to Read the Bible//EN", "CALSCALE:GREGORIAN", "X-WR-CALNAME:Bible reading plan", ...events, "END:VCALENDAR"].map(fold).join("\r\n") + "\r\n";
}

function begin(next) {
  if (state && !confirm("This replaces the plan you have now and clears your place. Go on?")) return;
  state = clean({ ...next, bible: state?.bible }); shown = null; message = ""; $("today").innerHTML = ""; save(); location.hash = "today"; draw();
  scrollTo({ top: 0, behavior: "instant" });
}
$("own").querySelector("button").addEventListener("click", () => { begin({ mode: "own", marks: Array(6).fill([0, 1, 1]) }); });
$("year").addEventListener("submit", e => e.preventDefault());
$("year").querySelector("button").addEventListener("click", () => { if ($("year").reportValidity()) begin({ mode: "year", start: $("start").value, days: new FormData($("year")).get("days") }); });
const placeNow = s => state.next[s] ? `Next time: ${titleOf(state.next[s], s)}.` : `Your place is ${titleOf(state.marks[s], s)}.`;
// Keeps the row under your finger still when something above it appears or goes away.
function steady(s) {
  const row = () => rowBox(s)?.closest("li").getBoundingClientRect().top, was = s === undefined ? null : row();
  draw();
  const now = was == null ? null : row(); if (now != null && now !== was) scrollBy({ top: now - was, behavior: "instant" });
}
const rowBox = s => $("today").querySelector(`.tick [data-s="${s}"]`);
$("today").addEventListener("click", async e => {
  const el = e.target.closest("[data-do]"); if (!el) return;
  const name = el.dataset.do, s = el.dataset.s, i = shown;
  message = ""; await act[name](el); steady(name === "finish" ? s : undefined);
  if (!state) return;
  tell(message || (name === "finish" ? placeNow(s) : name === "finishall" ? "You're done for today. Your next readings will be here tomorrow." : name === "more" ? "Your next six readings are ready." : shown !== i ? $("today").querySelector("h2").textContent : ""));
  if (name === "more") { scrollTo({ top: 0, behavior: "instant" }); return; }
  const again = $("today").querySelector(`[data-do="${name}"]${s ? `[data-s="${s}"]` : ""}`); if (again && !again.disabled) again.focus({ preventScroll: true }); else if (name === "finish") rowBox(s).focus({ preventScroll: true });
});
$("today").addEventListener("change", e => {
  const el = e.target, s = el.dataset.s;
  if (el.id === "bible") { state.bible = el.value; save(); draw(); $("bible").focus({ preventScroll: true }); return; }
  if (s === undefined) return;
  if (el.type === "checkbox" && el.checked) before = NUM.filter((n, i) => (state.mode === "year" ? maskOf(shown) : state.lit[1]) >> i & 1).length;
  if (state.mode === "year") setMask(shown, maskOf(shown) ^ 1 << s);
  else if (el.dataset.k === "lit") { state.lit[1] ^= 1 << s; state.next[s] = null; }
  else if (el.dataset.k === "stop") { if (!el.value) return; settle(+s, +el.value); }
  else { // once today's reading is checked, this sets where to start next time
    const m = state.lit[1] >> s & 1 ? state.next[s] ||= [...state.marks[s]] : state.marks[s], k = +el.dataset.k;
    m[k] = +el.value; state.asks[s] = null; if (k < 2) m[2] = 1; if (!k) m[1] = 1; state = clean(state);
  }
  message = ""; save(); steady(s);
  const done = NUM.filter((n, i) => (state.mode === "year" ? maskOf(shown) : state.lit[1]) >> i & 1).length;
  tell(el.type === "checkbox" ? `${rowBox(s).ariaLabel.slice(5)} ${el.checked ? "read" : "not read"}. ${done} of 6 done.` : placeNow(s));
  if (el.dataset.k === "stop") rowBox(s).focus({ preventScroll: true }); else
  $("today").querySelector(`[data-s="${s}"]${el.dataset.k ? `[data-k="${el.dataset.k}"]` : ""}`)?.focus({ preventScroll: true });
});

function fromLink() {
  const code = location.hash.match(/^#p=([\w-]+)$/); if (!code) return;
  let next = null; try { next = clean(JSON.parse(atob(code[1].replace(/-/g, "+").replace(/_/g, "/")))); } catch {}
  history.replaceState(null, "", location.pathname);
  if (!next) message = "That progress link is damaged. Copy it again from the other device.";
  else if (!state || confirm("Use the place saved in this link? It replaces the one on this device.")) { state = next; shown = null; message = "Your place was moved to this device."; save(); }
  if (!state) $("use-note").textContent = message;
}
$("start").value = isoOf(today());
load(); fromLink(); draw();
addEventListener("hashchange", () => {
  const was = document.body.classList.contains("active"); fromLink(); draw();
  const spot = location.hash.length > 1 && location.hash !== "#today" && $(location.hash.slice(1)), behavior = was === document.body.classList.contains("active") ? "auto" : "instant";
  if (spot) spot.scrollIntoView({ behavior }); else scrollTo({ top: 0, behavior });
});
let seen = today(); // a page left open overnight moves to the new day
document.addEventListener("visibilitychange", () => { if (!document.hidden && today() !== seen) { seen = today(); shown = null; draw(); } });
if ("serviceWorker" in navigator && location.protocol.startsWith("http")) navigator.serviceWorker.register("sw.js").catch(() => {});

// Sends the contact form without leaving the page.
const write = $("write");
write.addEventListener("submit", async e => {
  e.preventDefault();
  const note = $("w-note"), button = write.querySelector("button"), text = $("w-message");
  if (!text.value.trim()) { note.textContent = "Please write a message first."; text.focus(); return; }
  if (button.disabled) return;
  button.disabled = true; note.textContent = "Sending...";
  try {
    const r = await fetch(write.action, { method: "POST", body: new FormData(write), headers: { Accept: "application/json" } });
    if (!r.ok) throw r.status;
    write.reset(); note.textContent = "Thank you. Your message was sent to his family.";
  } catch (why) {
    note.textContent = why === 422 ? "That didn't go through. Please check the email address and try again." : why === 429 ? "The form is getting a lot of messages right now. Please try again later." : "That didn't go through. Your message is still here. Please check your connection and try again.";
  }
  button.disabled = false;
});
