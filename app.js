const QUESTIONS = window.ERP_QUIZ_QUESTIONS || [];
const CHAPTERS = window.ERP_QUIZ_CHAPTERS || [];
const STORAGE_WRONG = "erpPlannerWrongQuestionsV1";
const STORAGE_LAST = "erpPlannerLastQuizV1";

const el = (id) => document.getElementById(id);
const views = ["homeView", "quizView", "wrongView", "resultView"];
let state = null;
let lastConfig = null;

function showView(id) {
  views.forEach(v => el(v).classList.toggle("active", v === id));
  updateWrongBadge();
  window.scrollTo({ top: 0, behavior: "smooth" });
}

function getWrongStore() {
  try { return JSON.parse(localStorage.getItem(STORAGE_WRONG)) || {}; }
  catch { return {}; }
}
function setWrongStore(data) {
  localStorage.setItem(STORAGE_WRONG, JSON.stringify(data));
  updateWrongBadge();
}
function updateWrongBadge() {
  const count = Object.keys(getWrongStore()).length;
  el("wrongBadge").textContent = count;
}
function shuffle(array) {
  const a = [...array];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}
function byId(id) { return QUESTIONS.find(q => q.id === id); }
function escapeHtml(s) {
  return String(s).replace(/[&<>"]/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;","\"":"&quot;"}[c]));
}
function clip(s, max = 90) {
  return s.length > max ? s.slice(0, max) + "…" : s;
}
function shortReason(q) {
  const correct = `${q.answer}. ${q.choices[q.answer]}`;
  if (/不是|非為|何者為非|何者錯誤|有誤|不屬於|不包括|無關|不需要|不含/.test(q.question)) {
    return `題目問「錯誤／不屬於」，要選不符合者：${clip(correct)}。`;
  }
  if (/計算|多少|求出|試求|公式/.test(q.question)) {
    return `依題目公式或數值計算，正解是 ${clip(correct)}。`;
  }
  if (/順序|排序|流程順序|排列/.test(q.question)) {
    return `此題考流程順序，正解是 ${clip(correct)}。`;
  }
  if (/哪些|那幾|哪幾|組合|包含/.test(q.question)) {
    return `此題考正確項目組合，正解是 ${clip(correct)}。`;
  }
  return `關鍵答案是 ${clip(correct)}。`;
}
function formatDate(iso) {
  if (!iso) return "";
  try { return new Date(iso).toLocaleString("zh-TW", { hour12:false }); }
  catch { return iso; }
}

function renderStats() {
  const wrongCount = Object.keys(getWrongStore()).length;
  el("statsPanel").innerHTML = `
    <div class="stat"><strong>${QUESTIONS.length}</strong><span>總題目筆數</span></div>
    <div class="stat"><strong>${CHAPTERS.length}</strong><span>PDF 章節數</span></div>
    <div class="stat"><strong>${wrongCount}</strong><span>目前錯題數</span></div>
    <div class="stat"><strong>GitHub</strong><span>純前端可部署</span></div>
  `;
}
function renderChapters() {
  el("chapterGrid").innerHTML = CHAPTERS.map(ch => `
    <article class="chapter-card">
      <div class="tag">第 ${ch.index} 章</div>
      <h3>${escapeHtml(ch.title)}</h3>
      <p>${ch.count} 題</p>
      <div class="button-row">
        <button class="primary" data-chapter="${ch.index}">開始練習</button>
      </div>
    </article>
  `).join("");
  document.querySelectorAll("[data-chapter]").forEach(btn => {
    btn.addEventListener("click", () => startQuiz({ type:"chapter", chapterIndex:Number(btn.dataset.chapter) }));
  });
}

function buildPool(config) {
  if (config.type === "all") return QUESTIONS;
  if (config.type === "chapter") return QUESTIONS.filter(q => q.chapterIndex === config.chapterIndex);
  if (config.type === "wrong") {
    const wrong = getWrongStore();
    return Object.keys(wrong).map(byId).filter(Boolean);
  }
  return [];
}
function startQuiz(config) {
  let pool = buildPool(config);
  if (!pool.length) {
    alert("目前沒有可練習的題目。");
    return;
  }
  const shouldShuffle = el("shuffleToggle").checked;
  const ordered = shouldShuffle ? shuffle(pool) : [...pool];
  state = {
    config,
    pool: ordered,
    index: 0,
    selected: null,
    submitted: false,
    correct: 0,
    wrong: 0,
    answers: []
  };
  lastConfig = config;
  localStorage.setItem(STORAGE_LAST, JSON.stringify({ config, startedAt: new Date().toISOString() }));
  renderQuestion();
  showView("quizView");
}
function modeTitle(config) {
  if (config.type === "all") return "總測驗：全部題目";
  if (config.type === "wrong") return "錯題複習";
  const ch = CHAPTERS.find(c => c.index === config.chapterIndex);
  return ch ? ch.title : "章節練習";
}
function renderQuestion() {
  const q = state.pool[state.index];
  el("quizModeLabel").textContent = modeTitle(state.config);
  el("quizTitle").textContent = `第 ${state.index + 1} 題`;
  el("progressText").textContent = `${state.index + 1} / ${state.pool.length}`;
  el("scoreText").textContent = `答對 ${state.correct} 題，答錯 ${state.wrong} 題`;
  el("progressBar").style.width = `${(state.index / state.pool.length) * 100}%`;
  el("questionMeta").innerHTML = `
    <span class="tag">PDF題號 ${escapeHtml(q.label)}</span>
    <span class="tag">${escapeHtml(q.chapter)}</span>
  `;
  el("questionText").textContent = q.question;
  el("choicesBox").innerHTML = ["A","B","C","D"].map(k => `
    <button class="choice" data-choice="${k}">
      <span class="letter">${k}</span>
      <span>${escapeHtml(q.choices[k])}</span>
    </button>
  `).join("");
  document.querySelectorAll(".choice").forEach(btn => {
    btn.addEventListener("click", () => selectChoice(btn.dataset.choice));
  });
  state.selected = null;
  state.submitted = false;
  const fb = el("feedbackBox");
  fb.className = "feedback hidden";
  fb.innerHTML = "";
  el("mainActionBtn").textContent = "提交答案";
  el("mainActionBtn").disabled = true;
}
function selectChoice(choice) {
  if (state.submitted) return;
  state.selected = choice;
  document.querySelectorAll(".choice").forEach(btn => btn.classList.toggle("selected", btn.dataset.choice === choice));
  el("mainActionBtn").disabled = false;
}
function submitAnswer() {
  const q = state.pool[state.index];
  if (!state.selected) return;
  const isCorrect = state.selected === q.answer;
  state.submitted = true;
  if (isCorrect) state.correct += 1; else state.wrong += 1;
  state.answers.push({ id:q.id, selected:state.selected, correct:q.answer, isCorrect });
  document.querySelectorAll(".choice").forEach(btn => {
    const c = btn.dataset.choice;
    if (c === q.answer) btn.classList.add("correct");
    if (c === state.selected && c !== q.answer) btn.classList.add("incorrect");
  });
  const fb = el("feedbackBox");
  fb.className = `feedback ${isCorrect ? "good" : "bad"}`;
  fb.innerHTML = isCorrect
    ? `答對。正解：${q.answer}。`
    : `答錯。${escapeHtml(shortReason(q))}`;
  el("scoreText").textContent = `答對 ${state.correct} 題，答錯 ${state.wrong} 題`;
  el("mainActionBtn").textContent = state.index === state.pool.length - 1 ? "查看結果" : "下一題";
  if (!isCorrect) markWrong(q, state.selected);
  window.scrollTo({ top: 0, behavior: "smooth" });
}
function markWrong(q, selected) {
  const wrong = getWrongStore();
  const old = wrong[q.id] || { id:q.id, wrongCount:0 };
  wrong[q.id] = {
    ...old,
    id: q.id,
    wrongCount: (old.wrongCount || 0) + 1,
    lastWrongAnswer: selected,
    lastWrongAt: new Date().toISOString()
  };
  setWrongStore(wrong);
}
function nextQuestion() {
  if (state.index < state.pool.length - 1) {
    state.index += 1;
    renderQuestion();
  } else {
    showResult();
  }
}
function mainAction() {
  if (!state.submitted) submitAnswer();
  else nextQuestion();
}
function showResult() {
  const total = state.pool.length;
  const rate = Math.round((state.correct / total) * 100);
  el("progressBar").style.width = "100%";
  el("resultTitle").textContent = `${rate} 分`;
  el("resultSummary").textContent = `本次共 ${total} 題，答對 ${state.correct} 題，答錯 ${state.wrong} 題。錯題已自動加入錯題區。`;
  showView("resultView");
}

function renderWrongList() {
  renderStats();
  const wrong = getWrongStore();
  const entries = Object.values(wrong).map(item => ({...item, question: byId(item.id)})).filter(x => x.question);
  entries.sort((a,b) => (b.wrongCount - a.wrongCount) || a.question.number - b.question.number);
  if (!entries.length) {
    el("wrongList").innerHTML = `<article class="wrong-card"><p class="muted">目前沒有錯題。做題時答錯會自動加入。</p></article>`;
    return;
  }
  el("wrongList").innerHTML = entries.map(x => {
    const q = x.question;
    return `<article class="wrong-card">
      <div class="question-meta"><span class="tag">PDF題號 ${escapeHtml(q.label)}</span><span class="tag">答錯 ${x.wrongCount} 次</span><span class="tag">${escapeHtml(q.chapter)}</span></div>
      <h3>${escapeHtml(q.question)}</h3>
      <p class="answer-line">正解：${q.answer}. ${escapeHtml(q.choices[q.answer])}</p>
      <p class="muted">上次選：${escapeHtml(x.lastWrongAnswer || "")}；上次錯誤時間：${escapeHtml(formatDate(x.lastWrongAt))}</p>
      <p>${escapeHtml(shortReason(q))}</p>
      <div class="button-row"><button class="ghost" data-remove-wrong="${q.id}">移除此題</button></div>
    </article>`;
  }).join("");
  document.querySelectorAll("[data-remove-wrong]").forEach(btn => {
    btn.addEventListener("click", () => {
      const data = getWrongStore();
      delete data[btn.dataset.removeWrong];
      setWrongStore(data);
      renderWrongList();
    });
  });
}

function init() {
  renderStats();
  renderChapters();
  updateWrongBadge();
  el("homeBtn").addEventListener("click", () => { renderStats(); showView("homeView"); });
  el("wrongBtn").addEventListener("click", () => { renderWrongList(); showView("wrongView"); });
  el("allQuizBtn").addEventListener("click", () => startQuiz({ type:"all" }));
  el("exitQuizBtn").addEventListener("click", () => { if (confirm("確定離開本次測驗？")) { renderStats(); showView("homeView"); } });
  el("mainActionBtn").addEventListener("click", mainAction);
  el("practiceWrongBtn").addEventListener("click", () => startQuiz({ type:"wrong" }));
  el("clearWrongBtn").addEventListener("click", () => {
    if (confirm("確定清空全部錯題？")) { setWrongStore({}); renderWrongList(); }
  });
  el("restartBtn").addEventListener("click", () => startQuiz(lastConfig || { type:"all" }));
  el("goWrongAfterResultBtn").addEventListener("click", () => { renderWrongList(); showView("wrongView"); });
  el("backHomeAfterResultBtn").addEventListener("click", () => { renderStats(); showView("homeView"); });
}
init();
