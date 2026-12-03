/* Salesforce PD1 Study Hub: vanilla JS, no dependencies. State lives in localStorage. */
(function () {
  "use strict";

  const KEY = "sfpd1.v2";
  const DOMAINS = {
    fund: "Developer Fundamentals",
    proc: "Process Automation & Logic",
    ui: "User Interface",
    test: "Testing, Debugging & Deployment"
  };
  const MOCK_MIX = { fund: 14, proc: 18, ui: 15, test: 13 };   // 60 questions, in exam proportions
  const PASS = 0.68;

  const LESSONS = window.LESSONS, QUESTIONS = window.QUESTIONS, CARDS = window.CARDS, PLAN = window.PLAN;
  const LBY = {};
  LESSONS.forEach((l, i) => { LBY[l.id] = l; l.idx = i; });
  QUESTIONS.forEach((q) => { q.d = LBY[q.l].domain; });
  CARDS.forEach((c) => { c.d = LBY[c.l].domain; });
  const plain = (h) => String(h).replace(/<[^>]+>/g, " ").replace(/&[a-z]+;/g, " ");
  LESSONS.forEach((l) => {
    l.text = plain([l.title, l.summary, l.key.join(" "), l.sections.map((s) => s.h + " " + (s.html || "") + " " + (s.code || "")).join(" "), l.traps.join(" ")].join(" ")).toLowerCase();
  });

  const $ = (s, el) => (el || document).querySelector(s);
  const $$ = (s, el) => Array.from((el || document).querySelectorAll(s));
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const decode = (s) => String(s).replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&amp;/g, "&");
  const optHtml = (t) => (t.indexOf("<code>") === 0 ? t : esc(decode(t)));
  const shuffle = (a) => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const pct = (n, d) => (d ? Math.round((n / d) * 100) : 0);
  const sameSet = (a, b) => a.size === b.size && [...a].every((x) => b.has(x));

  /* ---------- state ---------- */
  const blank = () => ({ lessons: {}, plan: {}, cards: {}, qstats: {}, history: [] });
  let state = load();
  function load() { try { return Object.assign(blank(), JSON.parse(localStorage.getItem(KEY) || "{}")); } catch (e) { return blank(); } }
  function save() { try { localStorage.setItem(KEY, JSON.stringify(state)); } catch (e) { /* storage blocked */ } }

  function overall() {
    const done = LESSONS.filter((l) => state.lessons[l.id]).length;
    const tasks = PLAN.flatMap((d) => d.tasks);
    let r = 0, w = 0;
    Object.values(state.qstats).forEach((s) => { r += s.r || 0; w += s.w || 0; });
    return {
      lessons: LESSONS.length, lessonsDone: done,
      tasks: tasks.length, tasksDone: tasks.filter((t) => state.plan[t.id]).length,
      known: Object.values(state.cards).filter((v) => v === "known").length, cards: CARDS.length, r, w
    };
  }
  function lessonStats(id) {
    let r = 0, w = 0;
    QUESTIONS.forEach((q, i) => { if (q.l === id && state.qstats[i]) { r += state.qstats[i].r || 0; w += state.qstats[i].w || 0; } });
    return { r, w, n: r + w };
  }

  /* ---------- router ---------- */
  const view = $("#view");
  let timerId = null, current = "home";
  const reg = new Map();   // question blocks currently on screen: key -> item
  let run = null;          // active quiz run (kept in memory)

  function route() {
    const parts = location.hash.replace(/^#\/?/, "").split("/");
    const name = parts[0] || "home";
    clearInterval(timerId);
    document.body.classList.remove("nav-open");
    if (name === "lesson" && LBY[parts[1]]) { current = "lesson"; renderLesson(parts[1]); }
    else if (name === "cards") { current = "cards"; renderCards(); }
    else if (name === "quiz") { current = "quiz"; renderQuiz(); }
    else if (name === "cheat") { current = "cheat"; renderCheat(); }
    else { current = "home"; renderHome(); }
    $$("#tools a").forEach((a) => a.classList.toggle("active", a.dataset.v === current));
    drawOutline();
    updateBar();
    window.scrollTo(0, 0);
    view.focus({ preventScroll: true });
  }
  window.addEventListener("hashchange", route);
  const activeLesson = () => { const m = location.hash.match(/^#\/lesson\/(\w+)/); return m ? m[1] : null; };

  /* ---------- chrome: sidebar outline, progress bar, theme ---------- */
  function drawOutline() {
    const q = $("#gs").value.trim().toLowerCase();
    const act = activeLesson();
    let html = "", any = false;
    PLAN.forEach((d) => {
      const ls = LESSONS.filter((l) => l.day === d.day && (!q || l.text.includes(q)));
      const all = LESSONS.filter((l) => l.day === d.day);
      if (!ls.length && (q || all.length)) return;
      any = true;
      const done = all.filter((l) => state.lessons[l.id]).length;
      html += `<div class="dayhead"><span>Day ${d.day} &middot; ${esc(d.title)}</span><span>${all.length ? done + "/" + all.length : ""}</span></div>`;
      ls.forEach((l) => {
        html += `<a href="#/lesson/${l.id}" class="${state.lessons[l.id] ? "done" : ""} ${act === l.id ? "active" : ""}"><span class="tick">&#10003;</span><span>${esc(l.title)}</span></a>`;
      });
      if (!all.length) html += `<a href="#/quiz"><span class="tick">&#10003;</span><span>Mock exam and review</span></a>`;
    });
    $("#outline").innerHTML = any ? html : `<div class="nomatch">No lessons match "${esc(q)}".</div>`;
  }
  function updateBar() {
    const o = overall();
    const acc = o.r + o.w ? pct(o.r, o.r + o.w) + "% quiz accuracy" : "no quiz yet";
    $("#bartxt").textContent = `Lessons ${o.lessonsDone}/${o.lessons} · Flashcards ${o.known}/${o.cards} · ${acc}`;
    $("#barfill").style.width = pct(o.lessonsDone, o.lessons) + "%";
  }
  $("#gs").addEventListener("input", drawOutline);
  $("#gs").addEventListener("keydown", (e) => {
    if (e.key === "Enter") { const a = $("#outline a"); if (a) location.hash = a.getAttribute("href"); }
  });
  $("#menu").addEventListener("click", () => document.body.classList.toggle("nav-open"));
  $("#scrim").addEventListener("click", () => document.body.classList.remove("nav-open"));
  $("#theme").addEventListener("click", () => {
    const el = document.documentElement;
    const dark = el.dataset.theme ? el.dataset.theme === "dark" : matchMedia("(prefers-color-scheme: dark)").matches;
    el.dataset.theme = dark ? "light" : "dark";
    try { localStorage.setItem("sfpd1.theme", el.dataset.theme); } catch (e) { /* ignore */ }
  });

  /* ---------- scope helpers (quiz + flashcards) ---------- */
  function scopeSelect(id, selected) {
    return `<select id="${id}" aria-label="Scope">
      <option value="all">Everything</option>
      <optgroup label="By exam section">${Object.entries(DOMAINS).map(([k, v]) => `<option value="d:${k}" ${selected === "d:" + k ? "selected" : ""}>${esc(v)}</option>`).join("")}</optgroup>
      <optgroup label="By study day">${[1, 2, 3, 4, 5].map((n) => `<option value="day:${n}" ${selected === "day:" + n ? "selected" : ""}>Day ${n}: ${esc(PLAN[n - 1].title)}</option>`).join("")}</optgroup>
      <optgroup label="By lesson">${LESSONS.map((l) => `<option value="l:${l.id}" ${selected === "l:" + l.id ? "selected" : ""}>${esc(l.title)}</option>`).join("")}</optgroup>
    </select>`;
  }
  function inScope(lesson, scope) {
    if (scope === "all") return true;
    const [k, v] = scope.split(":");
    if (k === "d") return lesson.domain === v;
    if (k === "day") return String(lesson.day) === v;
    if (k === "l") return lesson.id === v;
    return true;
  }

  /* =====================================================
   * HOME
   * ===================================================== */
  function renderHome() {
    const o = overall();
    const next = LESSONS.find((l) => !state.lessons[l.id]);
    const hours = PLAN.reduce((s, d) => s + d.hours, 0);
    const totalMins = LESSONS.reduce((s, l) => s + l.mins, 0);
    view.innerHTML = `
      <h1>Salesforce Platform Developer I: 7-day course</h1>
      <p class="sub">${LESSONS.length} lessons (about ${Math.round(totalMins / 60)} hours of reading), ${CARDS.length} flashcards, ${QUESTIONS.length} practice questions and a timed 60-question mock exam. About ${hours} study hours with labs.</p>

      <div class="card hero">
        ${next ? `<small>NEXT UP &middot; Lesson ${next.idx + 1} of ${LESSONS.length} &middot; ${next.mins} min</small>
          <h2>${esc(next.title)}</h2><p>${esc(next.summary)}</p>
          <a class="btn" href="#/lesson/${next.id}">${o.lessonsDone ? "Continue" : "Start learning"} &rarr;</a>`
        : `<small>ALL LESSONS DONE</small><h2>Time for the mock exam</h2><p>Take the timed 60-question mock exam, then drill what you missed.</p><a class="btn" href="#/quiz">Go to the quiz &rarr;</a>`}
      </div>

      <div class="grid stats">
        <div class="card stat"><div class="num">${o.lessonsDone}/${o.lessons}</div><div class="lbl">lessons complete</div><div class="meter"><i style="width:${pct(o.lessonsDone, o.lessons)}%"></i></div></div>
        <div class="card stat"><div class="num">${o.tasksDone}/${o.tasks}</div><div class="lbl">labs and practice tasks</div><div class="meter"><i style="width:${pct(o.tasksDone, o.tasks)}%"></i></div></div>
        <div class="card stat"><div class="num">${o.known}/${o.cards}</div><div class="lbl">flashcards known</div><div class="meter"><i style="width:${pct(o.known, o.cards)}%"></i></div></div>
        <div class="card stat"><div class="num">${o.r + o.w ? pct(o.r, o.r + o.w) + "%" : "&ndash;"}</div><div class="lbl">quiz accuracy (${o.r + o.w} answered)</div><div class="meter ${pct(o.r, o.r + o.w) >= 68 ? "good" : ""}"><i style="width:${pct(o.r, o.r + o.w)}%"></i></div></div>
      </div>

      <h2>The exam at a glance</h2>
      <div class="grid facts">
        <div class="card fact"><b>60 + up to 5</b><span>scored + unscored questions</span></div>
        <div class="card fact"><b>105 min</b><span>time limit</span></div>
        <div class="card fact"><b>68%</b><span>passing score (about 41/60)</span></div>
        <div class="card fact"><b>USD 200</b><span>fee, retake USD 100</span></div>
      </div>
      <p class="muted" style="font-size:.85rem">Public figures at the time of writing. Verify in the official exam guide before booking. Section weights (approx.): Process Automation &amp; Logic 30%, User Interface 25%, Developer Fundamentals 23%, Testing, Debugging &amp; Deployment 22%.</p>

      <h2>Course map</h2>
      ${PLAN.map((d) => {
        const ls = LESSONS.filter((l) => l.day === d.day);
        return `<div class="card daycard">
          <header><span class="daynum">Day ${d.day}</span><h3>${esc(d.title)}</h3><span class="muted">~${d.hours} h</span></header>
          <p class="goal">${esc(d.goal)}</p>
          <div class="cols">
            <div><h4>Lessons</h4>${ls.length ? ls.map((l) => `<a class="lrow ${state.lessons[l.id] ? "done" : ""}" href="#/lesson/${l.id}"><span class="tick">&#10003;</span><span><span class="t">${esc(l.title)}</span> <small>${l.mins} min</small></span></a>`).join("") : `<a class="lrow" href="#/quiz"><span class="tick">&#10003;</span><span><span class="t">Use the Quiz tab for mock exams</span></span></a>`}</div>
            <div><h4>Labs and practice</h4>${d.tasks.map((t) => `<div class="task"><input type="checkbox" id="${t.id}" data-task="${t.id}" ${state.plan[t.id] ? "checked" : ""}><label for="${t.id}">${esc(t.text)}${t.link ? ` <a href="${esc(t.link)}" target="_blank" rel="noopener">&#8599;</a>` : ""}</label></div>`).join("")}</div>
          </div>
        </div>`;
      }).join("")}
      <p class="center"><button class="btn" data-act="reset">Reset all progress</button></p>`;
  }

  /* =====================================================
   * LESSON READER
   * ===================================================== */
  function renderLesson(id) {
    const l = LBY[id];
    const prev = LESSONS[l.idx - 1], next = LESSONS[l.idx + 1];
    for (const k of Array.from(reg.keys())) if (k.charAt(0) === "L") reg.delete(k);
    const qids = QUESTIONS.map((q, i) => i).filter((i) => QUESTIONS[i].l === id);
    qids.forEach((qid) => reg.set("L" + qid, mkItem(qid, false)));
    const toc = [["key", "Key points"], ...l.sections.map((s, i) => ["s" + i, s.h]), ["traps", "Exam traps"]];
    if (qids.length) toc.push(["check", "Check yourself"]);

    view.innerHTML = `<div class="lesson-wrap">
      <article class="lesson">
        <div class="crumbs"><span class="tag ${l.domain}">${esc(DOMAINS[l.domain])}</span><span>Day ${l.day} &middot; Lesson ${l.idx + 1} of ${LESSONS.length} &middot; about ${l.mins} min</span><span id="doneflag" class="doneflag">${state.lessons[l.id] ? "&#10003; Completed" : ""}</span></div>
        <h1>${esc(l.title)}</h1>
        <p class="lead">${esc(l.summary)}</p>
        <div class="keybox" id="key"><h3>Key points</h3><ul>${l.key.map((k) => `<li>${k}</li>`).join("")}</ul></div>
        ${l.sections.map((s, i) => `<h2 id="s${i}">${esc(s.h)}</h2>${s.html || ""}${s.code ? `<div class="codewrap"><button class="copy" data-act="copy">Copy</button><pre><code>${esc(s.code)}</code></pre></div>` : ""}`).join("")}
        <div class="trapbox" id="traps"><h3>Exam traps</h3><ul>${l.traps.map((t) => `<li>${t}</li>`).join("")}</ul></div>
        ${qids.length ? `<h2 id="check" class="checkbox-h"><span>Check yourself</span><small class="muted" id="lscore"></small></h2>
          <p class="muted">Answer these to lock in the lesson. Your results feed the weak-spot tracker.</p>
          <div id="inlineq">${qids.map((qid) => `<div class="card inlineq">${qBlock(reg.get("L" + qid), "L" + qid)}</div>`).join("")}</div>` : ""}
        <div class="row">
          <button class="btn" data-act="goto-cards" data-id="${l.id}">Flashcards for this lesson</button>
          <button class="btn" data-act="goto-quiz" data-id="${l.id}">More practice questions</button>
        </div>
        <div class="lnav">
          ${prev ? `<a class="btn" href="#/lesson/${prev.id}">&larr; ${esc(prev.title)}</a>` : `<span></span>`}
          <span id="lcomplete">${completeBtn(l, next)}</span>
        </div>
      </article>
      <aside class="toc"><h4>On this page</h4>${toc.map(([a, t]) => `<a href="#${a}">${esc(t)}</a>`).join("")}</aside>
    </div>`;
    updateLessonScore();
  }
  function completeBtn(l, next) {
    const nextBtn = next ? `<a class="btn primary" href="#/lesson/${next.id}">Next: ${esc(next.title)} &rarr;</a>` : `<a class="btn primary" href="#/quiz">Go to the mock exam &rarr;</a>`;
    return state.lessons[l.id]
      ? `<button class="btn" data-act="uncomplete" data-id="${l.id}">Mark as not done</button> ${nextBtn}`
      : `<button class="btn primary" data-act="complete" data-id="${l.id}">Mark complete &amp; continue &rarr;</button>`;
  }
  function updateLessonScore() {
    const el = $("#lscore");
    if (!el) return;
    const items = Array.from(reg.entries()).filter(([k]) => k.charAt(0) === "L").map(([, v]) => v);
    const done = items.filter((x) => x.checked), right = items.filter((x) => x.right).length;
    el.textContent = done.length ? `${right} of ${items.length} correct${done.length < items.length ? " so far" : ""}` : `${items.length} questions`;
  }

  /* =====================================================
   * QUESTION BLOCKS (shared by lessons and quiz)
   * ===================================================== */
  function mkItem(qid, noCheck) {
    const q = QUESTIONS[qid];
    const opts = shuffle(q.o.map((t, i) => ({ t, c: q.a.indexOf(i) >= 0 })));
    return { id: qid, q, opts, picked: new Set(), checked: false, right: null, noCheck: !!noCheck };
  }
  function qBlock(it, key) {
    const multi = it.q.a.length > 1;
    return `<div class="qblock" data-k="${key}">
      <div class="question">${it.q.q}</div>
      <p class="qhint">${multi ? "Choose " + it.q.a.length + "." : "Choose 1."}</p>
      ${it.opts.map((o, i) => {
        let cls = it.picked.has(i) ? "sel" : "";
        if (it.checked) cls = o.c ? "right" : (it.picked.has(i) ? "wrong" : "");
        return `<label class="opt ${cls}"><input class="qin" type="${multi ? "checkbox" : "radio"}" name="${key}" value="${i}" ${it.picked.has(i) ? "checked" : ""} ${it.checked ? "disabled" : ""}><span>${optHtml(o.t)}</span></label>`;
      }).join("")}
      ${it.checked ? `<div class="explain ${it.right ? "ok" : "no"}"><strong>${it.right ? "Correct." : "Not quite."}</strong> ${it.q.e}</div>`
        : (!it.noCheck ? `<div class="row"><button class="btn primary" data-act="qcheck" data-k="${key}" ${it.picked.size ? "" : "disabled"}>Check answer</button></div>` : "")}
    </div>`;
  }
  function redrawBlock(key, focusIdx) {
    const el = $(`.qblock[data-k="${key}"]`);
    if (!el) return;
    el.outerHTML = qBlock(reg.get(key), key);
    if (focusIdx != null) { const inp = $$(`.qblock[data-k="${key}"] .qin`)[focusIdx]; if (inp) inp.focus(); }
  }
  function evaluate(it) {
    const want = new Set(it.opts.map((o, i) => (o.c ? i : -1)).filter((i) => i >= 0));
    it.right = sameSet(it.picked, want);
    it.checked = true;
    const s = state.qstats[it.id] || { r: 0, w: 0 };
    if (it.right) s.r++; else s.w++;
    s.last = it.right ? "r" : "w";
    state.qstats[it.id] = s;
    save();
  }

  /* =====================================================
   * FLASHCARDS
   * ===================================================== */
  const cf = { scope: "all", open: false, order: [], pos: 0, flipped: false, built: false };
  function buildDeck(reshuffle) {
    let idx = CARDS.map((_, i) => i).filter((i) => inScope(LBY[CARDS[i].l], cf.scope) && (!cf.open || state.cards[i] !== "known"));
    if (reshuffle) shuffle(idx);
    cf.order = idx; cf.pos = 0; cf.flipped = false; cf.built = true;
  }
  function renderCards() {
    if (!cf.built) buildDeck(false);
    view.innerHTML = `
      <h1>Flashcards</h1>
      <p class="sub">Click the card or press <kbd>Space</kbd> to flip. <kbd>K</kbd> = got it, <kbd>A</kbd> = again, arrow keys to move.</p>
      <div class="chips">${scopeSelect("cscope", cf.scope)}
        <button class="chip" data-act="copen" aria-pressed="${cf.open}">Only not-yet-known</button>
        <button class="chip" data-act="cshuf">&#8645; Shuffle</button></div>
      <div id="cardArea"></div>`;
    drawCard();
  }
  function drawCard() {
    const area = $("#cardArea");
    if (!area) return;
    const known = CARDS.map((_, i) => i).filter((i) => inScope(LBY[CARDS[i].l], cf.scope) && state.cards[i] === "known").length;
    const total = CARDS.filter((c) => inScope(LBY[c.l], cf.scope)).length;
    if (!cf.order.length) { area.innerHTML = `<div class="card center"><h2>Nothing here</h2><p class="muted">${total ? "Every card in this scope is marked known." : "No flashcards for this scope."} Change the scope or turn off the filter.</p></div>`; return; }
    const i = cf.order[cf.pos], c = CARDS[i], mark = state.cards[i];
    area.innerHTML = `
      <div class="meter ${known === total ? "good" : ""}"><i style="width:${pct(known, total)}%"></i></div>
      <p class="muted center" style="margin:6px 0 0">${known} of ${total} known in this scope</p>
      <div class="deck"><button class="flip ${cf.flipped ? "back" : ""}" data-act="flip" aria-label="Flip card"><div class="face"><div>
        <small>${cf.flipped ? "Answer" : "Question"} &middot; ${esc(DOMAINS[c.d])}</small>${cf.flipped ? esc(c.b) : optHtml(c.f)}
        ${cf.flipped ? `<span class="from">From: <a href="#/lesson/${c.l}">${esc(LBY[c.l].title)}</a></span>` : ""}
      </div></div></button></div>
      <p class="center muted">Card ${cf.pos + 1} of ${cf.order.length}${mark ? " &middot; marked: " + mark : ""}</p>
      <div class="row center">
        <button class="btn" data-act="cprev">&larr; Prev</button>
        <button class="btn bad" data-act="cmark" data-m="again">Again (A)</button>
        <button class="btn good" data-act="cmark" data-m="known">Got it (K)</button>
        <button class="btn" data-act="cnext">Next &rarr;</button>
      </div>`;
  }
  function moveCard(step) {
    if (!cf.order.length) return;
    cf.pos = (cf.pos + step + cf.order.length) % cf.order.length; cf.flipped = false; drawCard();
  }
  function markCard(m) {
    if (!cf.order.length) return;
    state.cards[cf.order[cf.pos]] = m; save(); updateBar();
    if (cf.open && m === "known") { cf.order.splice(cf.pos, 1); if (cf.pos >= cf.order.length) cf.pos = 0; cf.flipped = false; drawCard(); }
    else moveCard(1);
  }
  document.addEventListener("keydown", (e) => {
    if (current !== "cards" || e.target.matches("input,select,textarea") || e.ctrlKey || e.metaKey) return;
    if (e.key === " ") { e.preventDefault(); cf.flipped = !cf.flipped; drawCard(); }
    else if (e.key === "ArrowRight") moveCard(1);
    else if (e.key === "ArrowLeft") moveCard(-1);
    else if (e.key.toLowerCase() === "k") markCard("known");
    else if (e.key.toLowerCase() === "a") markCard("again");
  });

  /* =====================================================
   * QUIZ
   * ===================================================== */
  const qopt = { scope: "all", count: "10" };

  function renderQuiz() {
    if (run && !run.finished) { drawRun(); if (run.deadline) startTimer(); return; }
    if (run && run.finished) { drawResult(); return; }
    drawSetup();
  }
  function domainStats() {
    const out = {};
    Object.keys(DOMAINS).forEach((k) => (out[k] = { r: 0, w: 0 }));
    QUESTIONS.forEach((q, i) => { const s = state.qstats[i]; if (s) { out[q.d].r += s.r || 0; out[q.d].w += s.w || 0; } });
    return out;
  }
  function drawSetup() {
    const ds = domainStats();
    const missedIds = QUESTIONS.map((_, i) => i).filter((i) => state.qstats[i] && state.qstats[i].last === "w");
    const weak = LESSONS.map((l) => ({ l, s: lessonStats(l.id) })).filter((x) => x.s.n > 0 && pct(x.s.r, x.s.n) < 80).sort((a, b) => pct(a.s.r, a.s.n) - pct(b.s.r, b.s.n)).slice(0, 8);
    view.innerHTML = `
      <h1>Quiz &amp; mock exam</h1>
      <p class="sub">${QUESTIONS.length} original practice questions across ${LESSONS.length} lessons. Practice shows each answer straight away. The mock exam copies the real format and hides answers until the end.</p>
      <div class="setup">
        <div class="card"><h3>Practice</h3><p class="muted">Instant feedback and explanations.</p>
          <p>${scopeSelect("qscope", qopt.scope)} <select id="qcount" aria-label="Number of questions">${["10", "20", "30", "all"].map((c) => `<option value="${c}" ${qopt.count === c ? "selected" : ""}>${c === "all" ? "All" : c} questions</option>`).join("")}</select></p>
          <button class="btn primary" data-act="start-practice">Start practice</button></div>
        <div class="card"><h3>Mock exam</h3><p class="muted">60 questions in the exam's section mix, <strong>105 minutes</strong>, no feedback until the end. Pass line 68%.</p>
          <button class="btn primary" data-act="start-mock">Start mock exam</button></div>
        <div class="card"><h3>Review missed</h3><p class="muted">${missedIds.length} question${missedIds.length === 1 ? "" : "s"} you last answered incorrectly.</p>
          <button class="btn primary" data-act="start-missed" ${missedIds.length ? "" : "disabled"}>Drill missed questions</button></div>
      </div>

      <h2>Weak lessons</h2>
      <div class="card">${weak.length ? weak.map((x) => `<div class="domrow"><div><a href="#/lesson/${x.l.id}">${esc(x.l.title)}</a><div class="meter"><i style="width:${pct(x.s.r, x.s.n)}%"></i></div></div><strong>${pct(x.s.r, x.s.n)}%</strong></div>`).join("") : `<span class="muted">Nothing flagged yet. Lessons where your accuracy is below 80% will appear here with a link to re-read them.</span>`}</div>

      <h2>Accuracy by section</h2>
      <div class="card">${Object.entries(DOMAINS).map(([k, v]) => { const s = ds[k], n = s.r + s.w; return `<div class="domrow"><div><span class="tag ${k}">${esc(v)}</span><div class="meter ${pct(s.r, n) >= 68 ? "good" : ""}"><i style="width:${pct(s.r, n)}%"></i></div></div><strong>${n ? pct(s.r, n) + "%" : "&ndash;"}</strong></div>`; }).join("")}</div>

      <h2>Recent attempts</h2>
      <div class="card scroll">${state.history.length ? `<table><tr><th>When</th><th>Mode</th><th>Score</th></tr>${state.history.slice(-8).reverse().map((h) => `<tr><td>${new Date(h.ts).toLocaleString()}</td><td>${esc(h.mode)}</td><td>${h.score}/${h.total} (${pct(h.score, h.total)}%)</td></tr>`).join("")}</table>` : `<span class="muted">No attempts yet.</span>`}</div>`;
  }
  function buildMock() {
    let ids = [];
    Object.keys(MOCK_MIX).forEach((d) => {
      const pool = shuffle(QUESTIONS.map((_, i) => i).filter((i) => QUESTIONS[i].d === d));
      ids = ids.concat(pool.slice(0, MOCK_MIX[d]));
    });
    return shuffle(ids);
  }
  function startRun(mode, ids, minutes) {
    if (!ids.length) return;
    reg.delete("run");
    run = { mode, items: ids.map((id) => mkItem(id, mode === "mock")), i: 0, deadline: minutes ? Date.now() + minutes * 60000 : 0, finished: false };
    drawRun();
    if (minutes) startTimer();
    window.scrollTo(0, 0);
  }
  function startTimer() {
    clearInterval(timerId);
    const tick = () => {
      const left = run.deadline - Date.now();
      const el = $("#timer");
      if (el) {
        const s = Math.max(0, Math.ceil(left / 1000));
        el.textContent = String(Math.floor(s / 60)).padStart(2, "0") + ":" + String(s % 60).padStart(2, "0");
        el.classList.toggle("low", s < 300);
      }
      if (left <= 0) { clearInterval(timerId); finishRun(); }
    };
    tick();
    timerId = setInterval(tick, 500);
  }
  function drawRun() {
    const it = run.items[run.i];
    reg.set("run", it);
    const mock = run.mode === "mock";
    const lastQ = run.i === run.items.length - 1;
    view.innerHTML = `
      <div class="qhead"><div><span class="tag ${it.q.d}">${esc(DOMAINS[it.q.d])}</span> <span class="muted">Question ${run.i + 1} of ${run.items.length} &middot; ${mock ? "mock exam" : run.mode}</span></div>
        ${run.deadline ? `<span class="timer" id="timer" role="timer">--:--</span>` : ""}</div>
      <div class="card">${qBlock(it, "run")}</div>
      <div class="row">
        ${mock ? `<button class="btn" data-act="prev" ${run.i === 0 ? "disabled" : ""}>&larr; Prev</button>` : ""}
        ${(mock || it.checked) && !lastQ ? `<button class="btn primary" data-act="next">Next &rarr;</button>` : ""}
        ${(mock || it.checked) && lastQ ? `<button class="btn primary" data-act="finish">Finish &amp; see results</button>` : ""}
        ${mock && !lastQ ? `<button class="btn" data-act="finish">Finish now</button>` : ""}
        ${!mock ? `<button class="btn" data-act="quit">End session</button>` : ""}
      </div>
      ${mock ? `<div class="palette" id="pal"></div><p class="muted center" id="answered"></p>` : ""}`;
    if (mock) refreshPalette();
    if (run.deadline) { const el = $("#timer"); if (el) { const s = Math.max(0, Math.ceil((run.deadline - Date.now()) / 1000)); el.textContent = String(Math.floor(s / 60)).padStart(2, "0") + ":" + String(s % 60).padStart(2, "0"); } }
  }
  function refreshPalette() {
    const pal = $("#pal");
    if (!pal) return;
    pal.innerHTML = run.items.map((x, n) => `<button class="dot ${x.picked.size ? "answered" : ""} ${n === run.i ? "current" : ""}" data-act="go" data-n="${n}" aria-label="Go to question ${n + 1}">${n + 1}</button>`).join("");
    $("#answered").textContent = `${run.items.filter((x) => x.picked.size).length} of ${run.items.length} answered`;
  }
  function finishRun() {
    clearInterval(timerId);
    if (!run || run.finished) return;
    const items = run.mode === "mock" ? run.items : run.items.filter((x) => x.checked);
    items.forEach((it) => { if (!it.checked) evaluate(it); });
    run.results = items;
    run.finished = true;
    if (items.length) {
      state.history.push({ ts: Date.now(), mode: run.mode, score: items.filter((x) => x.right).length, total: items.length });
      state.history = state.history.slice(-30);
      save();
    }
    updateBar();
    drawResult();
    window.scrollTo(0, 0);
  }
  function drawResult() {
    const items = run.results || [];
    const score = items.filter((x) => x.right).length;
    const p = pct(score, items.length);
    const passed = items.length && score / items.length >= PASS;
    const by = {};
    items.forEach((it) => { const d = (by[it.q.d] = by[it.q.d] || { r: 0, n: 0 }); d.n++; if (it.right) d.r++; });
    const wrong = items.filter((x) => !x.right);
    view.innerHTML = `
      <h1>Results</h1>
      <div class="card center"><div class="score ${passed ? "pass" : "fail"}">${items.length ? p + "%" : "&ndash;"}</div>
        <p>${score} of ${items.length} correct &middot; ${items.length ? (passed ? "above" : "below") + " the 68% pass line" : "nothing answered"}</p>
        ${run.mode === "mock" ? `<p class="muted">Questions left blank count as wrong.</p>` : ""}</div>
      <h2>By section</h2>
      <div class="card">${Object.entries(by).map(([k, s]) => `<div class="domrow"><div><span class="tag ${k}">${esc(DOMAINS[k])}</span><div class="meter ${pct(s.r, s.n) >= 68 ? "good" : ""}"><i style="width:${pct(s.r, s.n)}%"></i></div></div><strong>${s.r}/${s.n}</strong></div>`).join("") || `<span class="muted">No data.</span>`}</div>
      <h2>${wrong.length ? "Review what you missed" : "Clean sweep"}</h2>
      ${wrong.map((it) => `<div class="card" style="margin-bottom:12px"><span class="tag ${it.q.d}">${esc(DOMAINS[it.q.d])}</span>
        <div class="qblock"><div class="question">${it.q.q}</div></div>
        <p><strong>Your answer:</strong> ${it.picked.size ? [...it.picked].map((i) => optHtml(it.opts[i].t)).join("; ") : "<em>blank</em>"}</p>
        <p><strong>Correct:</strong> ${it.opts.filter((o) => o.c).map((o) => optHtml(o.t)).join("; ")}</p>
        <div class="explain">${it.q.e}</div>
        <p style="margin:10px 0 0"><a href="#/lesson/${it.q.l}">Review lesson: ${esc(LBY[it.q.l].title)} &rarr;</a></p></div>`).join("")}
      <div class="row"><button class="btn primary" data-act="menu">Back to quiz menu</button></div>`;
  }

  /* =====================================================
   * CHEAT SHEET
   * ===================================================== */
  function renderCheat() {
    view.innerHTML = `
      <h1>Cheat sheet</h1>
      <p class="sub">The tables people forget under exam pressure. Print this page if you like.</p>

      <h2>Governor limits (per transaction)</h2>
      <div class="card scroll"><table>
        <tr><th>Limit</th><th>Synchronous</th><th>Asynchronous</th></tr>
        <tr><td>SOQL queries</td><td>100</td><td>200</td></tr>
        <tr><td>Records retrieved by SOQL</td><td>50,000</td><td>50,000</td></tr>
        <tr><td>SOSL queries</td><td>20</td><td>20</td></tr>
        <tr><td>DML statements</td><td>150</td><td>150</td></tr>
        <tr><td>Records processed by DML</td><td>10,000</td><td>10,000</td></tr>
        <tr><td>CPU time</td><td>10,000 ms</td><td>60,000 ms</td></tr>
        <tr><td>Heap size</td><td>6 MB</td><td>12 MB</td></tr>
        <tr><td>Callouts</td><td>100</td><td>100</td></tr>
        <tr><td>Callout timeout</td><td colspan="2">10 s default, 120 s max</td></tr>
        <tr><td>Records per trigger chunk</td><td colspan="2">200</td></tr>
        <tr><td>Batch scope default / max</td><td colspan="2">200 / 2,000</td></tr>
        <tr><td>Batch jobs queued or active</td><td colspan="2">5</td></tr>
        <tr><td>Scheduled Apex jobs</td><td colspan="2">100</td></tr>
        <tr><td>Visualforce view state</td><td colspan="2">170 KB</td></tr>
      </table></div>
      <p class="muted" style="font-size:.85rem">Limits change between releases. See the <a target="_blank" rel="noopener" href="https://developer.salesforce.com/docs/atlas.en-us.salesforce_app_limits_cheatsheet.meta/salesforce_app_limits_cheatsheet/">official limits cheat sheet</a>.</p>

      <h2>Order of execution</h2>
      <div class="card"><ol>
        <li>System validation</li><li><strong>Before-save</strong> flows</li><li><strong>Before</strong> triggers</li>
        <li>Custom validation rules, duplicate rules</li><li>Save to database (not committed)</li><li><strong>After</strong> triggers</li>
        <li>Assignment, auto-response, workflow rules (field update re-fires update triggers once)</li>
        <li>Escalation rules, <strong>after-save</strong> flows</li><li>Roll-up summary on parents</li><li>Commit, then post-commit logic</li></ol>
        <p class="muted" style="margin:0;font-size:.85rem">Simplified. <a target="_blank" rel="noopener" href="https://developer.salesforce.com/docs/atlas.en-us.apexcode.meta/apexcode/apex_triggers_order_of_execution.htm">Full list in the official docs.</a></p></div>

      <h2>Trigger context variables</h2>
      <div class="card scroll"><table>
        <tr><th>Context</th><th>new</th><th>old</th><th>newMap</th><th>oldMap</th><th>Edit new?</th></tr>
        <tr><td>before insert</td><td>&#10003;</td><td>&ndash;</td><td>&ndash;</td><td>&ndash;</td><td>Yes (Id is null)</td></tr>
        <tr><td>after insert</td><td>&#10003;</td><td>&ndash;</td><td>&#10003;</td><td>&ndash;</td><td>No</td></tr>
        <tr><td>before update</td><td>&#10003;</td><td>&#10003;</td><td>&#10003;</td><td>&#10003;</td><td>Yes</td></tr>
        <tr><td>after update</td><td>&#10003;</td><td>&#10003;</td><td>&#10003;</td><td>&#10003;</td><td>No</td></tr>
        <tr><td>before delete</td><td>&ndash;</td><td>&#10003;</td><td>&ndash;</td><td>&#10003;</td><td>n/a</td></tr>
        <tr><td>after delete</td><td>&ndash;</td><td>&#10003;</td><td>&ndash;</td><td>&#10003;</td><td>n/a</td></tr>
        <tr><td>after undelete</td><td>&#10003;</td><td>&ndash;</td><td>&#10003;</td><td>&ndash;</td><td>No</td></tr>
      </table></div>

      <h2>Asynchronous Apex compared</h2>
      <div class="card scroll"><table>
        <tr><th></th><th>@future</th><th>Queueable</th><th>Batch</th><th>Schedulable</th></tr>
        <tr><td>Parameters</td><td>Primitives only</td><td>Any type (member vars)</td><td>Via constructor</td><td>Via fields</td></tr>
        <tr><td>Chaining</td><td>No</td><td>Yes</td><td>From finish()</td><td>n/a</td></tr>
        <tr><td>Returns Id</td><td>No</td><td>Yes</td><td>Yes</td><td>Yes</td></tr>
        <tr><td>Use for</td><td>Fire-and-forget, mixed DML, callouts</td><td>Medium jobs, sequences</td><td>Millions of records</td><td>Recurring runs</td></tr>
      </table></div>

      <h2>Relationships</h2>
      <div class="card scroll"><table>
        <tr><th></th><th>Lookup</th><th>Master-detail</th></tr>
        <tr><td>Parent required</td><td>Optional</td><td>Required</td></tr>
        <tr><td>Delete parent</td><td>Child kept</td><td>Children deleted (cascade)</td></tr>
        <tr><td>Owner and sharing</td><td>Own</td><td>Inherited from master</td></tr>
        <tr><td>Roll-up summary</td><td>No</td><td>Yes</td></tr>
        <tr><td>Max per object</td><td>&ndash;</td><td>2 master-detail</td></tr>
      </table></div>

      <h2>Security in Apex</h2>
      <div class="card scroll"><table>
        <tr><th>You want</th><th>Use</th></tr>
        <tr><td>Respect record sharing</td><td><code>with sharing</code> class</td></tr>
        <tr><td>Respect CRUD and FLS in a query</td><td><code>WITH USER_MODE</code> or <code>WITH SECURITY_ENFORCED</code></td></tr>
        <tr><td>Respect CRUD and FLS in DML</td><td><code>Database.insert(recs, AccessLevel.USER_MODE)</code></td></tr>
        <tr><td>Strip fields the user cannot read</td><td><code>Security.stripInaccessible()</code></td></tr>
        <tr><td>Manual check</td><td><code>Schema.sObjectType.Account.isAccessible()</code></td></tr>
      </table></div>

      <h2>Annotations</h2>
      <div class="card scroll"><table>
        <tr><th>Annotation</th><th>Meaning</th></tr>
        <tr><td><code>@isTest</code></td><td>Test class or method (not counted in code size)</td></tr>
        <tr><td><code>@testSetup</code></td><td>Shared test data, once per class</td></tr>
        <tr><td><code>@future(callout=true)</code></td><td>Async static void method</td></tr>
        <tr><td><code>@AuraEnabled(cacheable=true)</code></td><td>Apex callable from LWC/Aura; cacheable for <code>@wire</code>, no DML</td></tr>
        <tr><td><code>@InvocableMethod</code></td><td>Callable from Flow; takes a List</td></tr>
        <tr><td><code>@RestResource</code> + <code>@HttpGet</code>...</td><td>Expose a REST endpoint</td></tr>
        <tr><td><code>@TestVisible</code></td><td>Let tests see private members</td></tr>
      </table></div>

      <h2>LWC at a glance</h2>
      <div class="card scroll"><table>
        <tr><th>Need</th><th>Use</th></tr>
        <tr><td>Public property or method</td><td><code>@api</code></td></tr>
        <tr><td>Read data reactively</td><td><code>@wire</code> (reactive params as <code>'$prop'</code>)</td></tr>
        <tr><td>Parent to child</td><td><code>@api</code> properties and methods</td></tr>
        <tr><td>Child to parent</td><td><code>CustomEvent</code> (data in <code>detail</code>)</td></tr>
        <tr><td>Unrelated components</td><td>Lightning Message Service</td></tr>
        <tr><td>Hooks</td><td>constructor, connectedCallback, renderedCallback, disconnectedCallback</td></tr>
        <tr><td>Record forms</td><td>record-form (auto), record-edit-form (custom), record-view-form (read-only)</td></tr>
      </table></div>`;
  }

  /* =====================================================
   * EVENTS (delegated, bound once)
   * ===================================================== */
  document.addEventListener("click", (e) => {
    const t = e.target.closest("[data-act]");
    if (!t) return;
    const act = t.dataset.act;
    switch (act) {
      case "qcheck": { const it = reg.get(t.dataset.k); if (it && it.picked.size) { evaluate(it); redrawBlock(t.dataset.k); updateLessonScore(); updateBar(); if (t.dataset.k === "run") drawRun(); } break; }
      case "complete": { state.lessons[t.dataset.id] = true; save(); const n = LESSONS[LBY[t.dataset.id].idx + 1]; location.hash = n ? "#/lesson/" + n.id : "#/quiz"; break; }
      case "uncomplete": { delete state.lessons[t.dataset.id]; save(); const l = LBY[t.dataset.id]; $("#lcomplete").innerHTML = completeBtn(l, LESSONS[l.idx + 1]); $("#doneflag").textContent = ""; drawOutline(); updateBar(); break; }
      case "copy": { const code = t.parentElement.querySelector("code").textContent; if (navigator.clipboard) navigator.clipboard.writeText(code).then(() => { t.textContent = "Copied"; setTimeout(() => (t.textContent = "Copy"), 1200); }); break; }
      case "goto-cards": cf.scope = "l:" + t.dataset.id; cf.built = false; location.hash = "#/cards"; break;
      case "goto-quiz": qopt.scope = "l:" + t.dataset.id; qopt.count = "all"; run = null; location.hash = "#/quiz"; if (current === "quiz") renderQuiz(); break;
      case "reset": if (confirm("Reset every lesson, task, flashcard mark and quiz score?")) { state = blank(); save(); run = null; route(); } break;
      case "flip": cf.flipped = !cf.flipped; drawCard(); break;
      case "cprev": moveCard(-1); break;
      case "cnext": moveCard(1); break;
      case "cmark": markCard(t.dataset.m); break;
      case "copen": cf.open = !cf.open; buildDeck(false); renderCards(); break;
      case "cshuf": buildDeck(true); drawCard(); break;
      case "start-practice": {
        let ids = QUESTIONS.map((_, i) => i).filter((i) => inScope(LBY[QUESTIONS[i].l], qopt.scope));
        shuffle(ids); if (qopt.count !== "all") ids = ids.slice(0, Number(qopt.count));
        startRun("practice", ids, 0); break;
      }
      case "start-mock": { const ids = buildMock(); startRun("mock", ids, ids.length >= 60 ? 105 : Math.ceil(ids.length * 1.75)); break; }
      case "start-missed": startRun("review", shuffle(QUESTIONS.map((_, i) => i).filter((i) => state.qstats[i] && state.qstats[i].last === "w")), 0); break;
      case "next": run.i++; drawRun(); window.scrollTo(0, 0); break;
      case "prev": run.i--; drawRun(); window.scrollTo(0, 0); break;
      case "go": run.i = Number(t.dataset.n); drawRun(); window.scrollTo(0, 0); break;
      case "finish": {
        const open = run.items.filter((x) => !x.picked.size).length;
        if (run.mode === "mock" && open && !confirm(open + " question" + (open === 1 ? " is" : "s are") + " unanswered. Finish anyway?")) break;
        finishRun(); break;
      }
      case "quit": finishRun(); break;
      case "menu": run = null; drawSetup(); window.scrollTo(0, 0); break;
      default: break;
    }
  });

  document.addEventListener("change", (e) => {
    const t = e.target;
    if (t.classList.contains("qin")) {
      const block = t.closest(".qblock"); const key = block.dataset.k; const it = reg.get(key);
      if (!it || it.checked) return;
      const v = Number(t.value);
      if (it.q.a.length > 1) { t.checked ? it.picked.add(v) : it.picked.delete(v); } else { it.picked = new Set([v]); }
      redrawBlock(key, v);
      if (key === "run" && run && run.mode === "mock") refreshPalette();
    } else if (t.dataset && t.dataset.task) {
      if (t.checked) state.plan[t.dataset.task] = true; else delete state.plan[t.dataset.task];
      save(); updateBar();
    } else if (t.id === "qscope") qopt.scope = t.value;
    else if (t.id === "qcount") qopt.count = t.value;
    else if (t.id === "cscope") { cf.scope = t.value; buildDeck(false); renderCards(); }
  });

  route();
})();
