// sidebar.js – all logic extracted from sidebar.html to comply with CSP

const API = 'http://localhost:8000/api/v1';
const SK  = 'bsib_v3';

// ── State ──────────────────────────────────────────────────────────────────
let S = {
  step: 1, sid: null,
  idea: '', grade: 10, type: 'App or Website',
  analysis: null, proto: null,
  chat: [], chatCount: 0,
};
let AUTH = { token: null, username: null, user_id: null };
let VIEW = 'main'; // 'main' | 'auth' | 'saved'
let authMode = 'login';

// ── Persist ────────────────────────────────────────────────────────────────
function save() {
  try { chrome.storage.local.set({ [SK]: S, bsib_auth: AUTH }); } catch(e) {}
}
function load(cb) {
  try {
    chrome.storage.local.get([SK, 'bsib_auth'], r => {
      if (r[SK]) Object.assign(S, r[SK]);
      if (r.bsib_auth && r.bsib_auth.token) Object.assign(AUTH, r.bsib_auth);
      cb();
    });
  } catch(e) { cb(); }
}

// ── Boot ───────────────────────────────────────────────────────────────────
document.addEventListener('DOMContentLoaded', () => {
  // Header buttons
  document.getElementById('close-btn').addEventListener('click', hideSidebar);
  document.getElementById('auth-pill').addEventListener('click', toggleAuthView);

  // Step nav buttons
  document.querySelectorAll('.nb').forEach(btn => {
    btn.addEventListener('click', () => nav(parseInt(btn.dataset.step)));
  });

  load(() => { updateAuthPill(); updNav(); render(); });
});

function hideSidebar() {
  window.parent.postMessage({ type: 'BSIB_HIDE' }, '*');
}

function updateAuthPill() {
  const p = document.getElementById('auth-pill');
  if (!p) return;
  if (AUTH.token) {
    p.textContent = '👤 ' + (AUTH.username || 'Me');
    p.className = 'auth-pill signed-in';
  } else {
    p.textContent = 'Sign In';
    p.className = 'auth-pill signed-out';
  }
}

// ── Nav ────────────────────────────────────────────────────────────────────
function updNav() {
  for (let i = 1; i <= 4; i++) {
    const b = document.getElementById('n' + i);
    if (!b) continue;
    b.className = 'nb' + (i === S.step ? ' active' : i < S.step ? ' done' : '');
  }
}
function nav(n) {
  if (n > S.step) return;
  VIEW = 'main';
  S.step = n;
  updNav();
  render();
  save();
}

// ── Render dispatcher ──────────────────────────────────────────────────────
function render() {
  const el = document.getElementById('body');
  el.innerHTML = '';
  const div = document.createElement('div');
  div.className = 'fade';

  if (VIEW === 'auth') {
    div.innerHTML = rAuth();
    el.appendChild(div);
    bindAuth();
  } else if (VIEW === 'saved') {
    div.innerHTML = rSavedShell();
    el.appendChild(div);
    bindSaved();
    loadSaved();
  } else if (S.step === 1) {
    div.innerHTML = r1();
    el.appendChild(div);
    bindStep1();
  } else if (S.step === 2) {
    div.innerHTML = r2();
    el.appendChild(div);
    bindStep2();
    animScores();
  } else if (S.step === 3) {
    div.innerHTML = r3();
    el.appendChild(div);
    bindStep3();
    initChat();
  } else if (S.step === 4) {
    div.innerHTML = r4();
    el.appendChild(div);
    bindStep4();
  }
}

// ── AUTH VIEW ──────────────────────────────────────────────────────────────
function toggleAuthView() {
  VIEW = AUTH.token ? 'saved' : (VIEW === 'auth' ? 'main' : 'auth');
  render();
}

function rAuth() {
  return `
  <div class="auth-card">
    <div class="auth-title">🔐 Sign In / Register</div>
    <div class="auth-sub">Save your ideas &amp; chat history permanently</div>
    <div class="mode-tabs">
      <button class="mode-tab active" id="tab-login">Sign In</button>
      <button class="mode-tab" id="tab-register">Register</button>
    </div>
    <div class="field">
      <label>Username</label>
      <input type="text" id="au" placeholder="your_username"/>
    </div>
    <div class="field">
      <label>Password</label>
      <input type="password" id="ap" placeholder="••••••••"/>
    </div>
    <button class="btn btn-brand" id="auth-btn">→ Sign In</button>
    <div class="status info" id="auth-st"></div>
    <hr class="divider"/>
    <button class="btn btn-ghost" id="auth-back">← Back without signing in</button>
  </div>`;
}

function bindAuth() {
  document.getElementById('tab-login').addEventListener('click', () => switchTab('login'));
  document.getElementById('tab-register').addEventListener('click', () => switchTab('register'));
  document.getElementById('auth-btn').addEventListener('click', doAuth);
  document.getElementById('auth-back').addEventListener('click', () => { VIEW = 'main'; render(); });
  document.getElementById('ap').addEventListener('keydown', e => { if (e.key === 'Enter') doAuth(); });
  document.getElementById('au').addEventListener('keydown', e => { if (e.key === 'Enter') doAuth(); });
}

function switchTab(m) {
  authMode = m;
  document.getElementById('tab-login').className  = 'mode-tab' + (m === 'login' ? ' active' : '');
  document.getElementById('tab-register').className = 'mode-tab' + (m === 'register' ? ' active' : '');
  document.getElementById('auth-btn').textContent = m === 'login' ? '→ Sign In' : '→ Create Account';
}

async function doAuth() {
  const u  = document.getElementById('au')?.value.trim();
  const p  = document.getElementById('ap')?.value;
  const st = document.getElementById('auth-st');
  if (!u || !p) { st.className = 'status err'; st.textContent = 'Fill in both fields'; return; }
  document.getElementById('auth-btn').disabled = true;
  st.className = 'status info'; st.textContent = '⏳ Please wait...';
  try {
    const path = authMode === 'login' ? '/auth/login' : '/auth/register';
    const r = await post(path, { username: u, password: p });
    AUTH = { token: r.token, username: r.username, user_id: r.user_id };
    save();
    updateAuthPill();
    st.className = 'status ok';
    st.textContent = authMode === 'login' ? '✅ Welcome back, ' + r.username + '!' : '✅ Account created!';
    setTimeout(() => { VIEW = 'main'; render(); }, 800);
  } catch(e) {
    st.className = 'status err'; st.textContent = '❌ ' + e;
    document.getElementById('auth-btn').disabled = false;
  }
}

// ── SAVED IDEAS VIEW ───────────────────────────────────────────────────────
function rSavedShell() {
  return `
  <div class="card">
    <div class="card-title" style="justify-content:space-between">
      📂 My Saved Ideas
      <div style="display:flex;gap:6px">
        <button class="btn-sm btn-danger" id="logout-btn">Sign Out</button>
        <button class="btn-sm btn-ghost" id="saved-close">✕</button>
      </div>
    </div>
    <div id="saved-list"><div style="color:var(--muted);font-size:12px;text-align:center;padding:20px">Loading...</div></div>
  </div>
  <button class="btn btn-ghost" id="saved-back">← Back to Builder</button>`;
}

function bindSaved() {
  document.getElementById('logout-btn').addEventListener('click', doLogout);
  document.getElementById('saved-close').addEventListener('click', () => { VIEW = 'main'; render(); });
  document.getElementById('saved-back').addEventListener('click', () => { VIEW = 'main'; render(); });
}

async function loadSaved() {
  const el = document.getElementById('saved-list');
  if (!el) return;
  try {
    const r = await authGet('/my/sessions');
    const sessions = r.sessions || [];
    if (sessions.length === 0) {
      el.innerHTML = '<div style="color:var(--muted);font-size:12px;text-align:center;padding:20px">📭 No saved ideas yet</div>';
      return;
    }
    const STEP_LBL = { 1:'Draft', 2:'Analyzed', 3:'Mentored', 4:'Prototyped' };
    const STEP_CLR = {
      1:'color:#6b7a96;background:rgba(255,255,255,0.04)',
      2:'color:#f59e0b;background:rgba(245,158,11,0.08)',
      3:'color:#00d4ff;background:rgba(0,212,255,0.08)',
      4:'color:#10b981;background:rgba(16,185,129,0.08)',
    };
    const TYPE_ICO = { 'App or Website':'🌐', 'AI Tool':'🤖', 'Marketplace':'🏪' };

    el.innerHTML = '';
    sessions.forEach(s => {
      const d = s.updated_at ? new Date(s.updated_at).toLocaleDateString('en-US', { month:'short', day:'numeric' }) : '';
      const item = document.createElement('div');
      item.className = 'saved-item';
      item.innerHTML = `
        <div class="saved-type-icon">${TYPE_ICO[s.idea_type] || '💡'}</div>
        <div style="min-width:0;flex:1">
          <div class="saved-title">${escHtml(s.title || s.idea?.substring(0,50) || 'Untitled')}</div>
          <div class="saved-meta">
            <span class="saved-step" style="${STEP_CLR[s.current_step] || STEP_CLR[1]}">${STEP_LBL[s.current_step] || 'Draft'}</span>
            <span class="saved-date">${d}</span>
          </div>
        </div>
        <button class="saved-del" data-sid="${s.session_id}">🗑</button>`;
      item.addEventListener('click', (e) => {
        if (!e.target.classList.contains('saved-del')) loadSavedSession(s.session_id);
      });
      item.querySelector('.saved-del').addEventListener('click', (e) => {
        e.stopPropagation();
        deleteSaved(s.session_id, item);
      });
      el.appendChild(item);
    });
  } catch(e) {
    el.innerHTML = '<div style="color:var(--red);font-size:12px;text-align:center;padding:20px">❌ ' + escHtml(String(e)) + '</div>';
  }
}

async function loadSavedSession(sid) {
  try {
    const r = await authGet('/my/sessions/' + sid);
    S.sid = r.session_id;
    S.idea = r.idea || '';
    S.grade = r.student_class || 10;
    S.type = r.idea_type || 'App or Website';
    S.analysis = r.idea_analysis || null;
    S.proto = (r.prototype && Object.keys(r.prototype).length) ? r.prototype : null;
    S.chat = (r.chat_history || []).map(m => ({ r: m.role === 'mentor' ? 'bot' : 'user', c: m.content }));
    S.chatCount = S.chat.filter(m => m.r === 'bot').length;
    if (S.proto) S.step = 4;
    else if (r.current_step >= 3) S.step = 3;
    else if (r.current_step >= 2) S.step = 2;
    else S.step = 1;
    VIEW = 'main'; save(); updNav(); render();
  } catch(e) {
    alert('Failed to load session: ' + e);
  }
}

async function deleteSaved(sid, itemEl) {
  const btn = itemEl.querySelector('.saved-del');
  if (btn) btn.textContent = '...';
  try {
    await authDelete('/my/sessions/' + sid);
    itemEl.style.opacity = '0';
    itemEl.style.transition = 'opacity .3s';
    setTimeout(() => itemEl.remove(), 300);
  } catch(e) {
    if (btn) btn.textContent = '🗑';
    alert('Failed: ' + e);
  }
}

async function doLogout() {
  try { await post('/auth/logout', {}); } catch(e) {}
  AUTH = { token: null, username: null, user_id: null };
  save(); updateAuthPill(); VIEW = 'main'; render();
}

// ── STEP 1 ─────────────────────────────────────────────────────────────────
function r1() {
  const types = [
    { type: 'App or Website', icon: '🌐', name: 'App/Web' },
    { type: 'AI Tool',        icon: '🤖', name: 'AI Tool' },
    { type: 'Marketplace',    icon: '🏪', name: 'Market'  },
  ];
  return `
  <div class="card">
    <div class="card-title">💡 Your Startup Idea</div>
    <div class="type-grid">
      ${types.map(t => `
      <button class="type-btn${S.type === t.type ? ' sel' : ''}" data-type="${t.type}">
        <div class="type-icon">${t.icon}</div>
        <div class="type-name">${t.name}</div>
      </button>`).join('')}
    </div>
    <div class="field">
      <label>Your Grade</label>
      <div class="grade-row">
        ${[6,7,8,9,10,11,12].map(g => `<button class="g-btn${S.grade == g ? ' sel' : ''}" data-grade="${g}">${g}</button>`).join('')}
      </div>
    </div>
    <div class="field">
      <label>Describe your idea *</label>
      <textarea id="idea" rows="5" placeholder="e.g. An app that connects students with local tutors...">${escHtml(S.idea || '')}</textarea>
      <div style="font-size:10px;color:var(--muted);margin-top:3px;text-align:right" id="char-c">${(S.idea || '').length} chars</div>
    </div>
    <button class="btn btn-brand" id="go-btn">🚀 Analyze My Idea</button>
    <div class="status info" id="st1"></div>
  </div>`;
}

function bindStep1() {
  document.querySelectorAll('.type-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      S.type = btn.dataset.type;
      document.querySelectorAll('.type-btn').forEach(b => b.classList.remove('sel'));
      btn.classList.add('sel');
    });
  });
  document.querySelectorAll('.g-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      S.grade = parseInt(btn.dataset.grade);
      document.querySelectorAll('.g-btn').forEach(b => b.classList.remove('sel'));
      btn.classList.add('sel');
    });
  });
  document.getElementById('idea').addEventListener('input', e => {
    const el = document.getElementById('char-c');
    if (el) el.textContent = e.target.value.length + ' chars';
  });
  document.getElementById('go-btn').addEventListener('click', doAnalyze);
}

async function doAnalyze() {
  const idea = document.getElementById('idea')?.value.trim();
  const st   = document.getElementById('st1');
  if (!idea || idea.length < 10) { st.className = 'status err'; st.textContent = '⚠ Write at least 10 characters.'; return; }
  document.getElementById('go-btn').disabled = true;
  st.className = 'status info'; st.textContent = '🧠 Analyzing...';
  S.idea = idea;
  try {
    const body = { idea, student_class: S.grade, idea_type: S.type, session_id: S.sid };
    const r = AUTH.token ? await authPost('/idea/analyze', body) : await post('/idea/analyze', body);
    S.sid = r.session_id; S.analysis = r.analysis; S.step = 2;
    save(); updNav(); render();
  } catch(e) {
    st.className = 'status err'; st.textContent = '❌ ' + e;
    document.getElementById('go-btn').disabled = false;
  }
}

// ── STEP 2 ─────────────────────────────────────────────────────────────────
function r2() {
  const a = S.analysis;
  if (!a) return '<div style="color:var(--muted);text-align:center;padding:40px">No analysis yet</div>';
  const sc   = a.idea_score || {};
  const days = (a.five_day_plan || []).map((d, i) => `
    <div class="day-card"><div class="day-num">Day ${i+1}</div><div class="day-txt">${escHtml(d.replace(/^day \d+:\s*/i,''))}</div></div>`).join('');
  return `
  <div class="card" style="border-color:rgba(0,212,255,0.15);background:linear-gradient(135deg,rgba(0,212,255,0.04),var(--s1))">
    <div class="badge badge-brand" style="margin-bottom:8px">✨ Idea Analyzed</div>
    <div style="font-size:12px;color:#93c5fd;font-style:italic;line-height:1.5">"${escHtml(a.idea_summary || '')}"</div>
  </div>
  <div class="card"><div class="section-lbl">🔍 Problem</div><div class="val">${escHtml(a.problem_statement || '')}</div></div>
  <div class="card"><div class="section-lbl">👤 Target User</div><div class="val">${escHtml(a.target_user || '')}</div></div>
  <div class="card">
    <div class="section-lbl">⚡ Core Features</div>
    ${(a.core_features || []).map((f,i) => `<div class="feature-li"><span class="fnum">0${i+1}</span><span class="val">${escHtml(f)}</span></div>`).join('')}
  </div>
  <div class="card"><div class="section-lbl">💰 Revenue Model</div><div class="val">${escHtml(a.revenue_model || '')}</div></div>
  <div class="card"><div class="section-lbl">📅 5-Day Plan</div><div class="day-grid">${days}</div></div>
  ${sc.overall ? `
  <div class="card">
    <div class="section-lbl">📊 Scores</div>
    ${['feasibility','originality','impact'].map(k => `
      <div class="score-row">
        <span class="score-label">${k}</span>
        <div class="score-track"><div class="score-fill" data-pct="${(sc[k]||0)*10}"></div></div>
        <span class="score-val">${sc[k]}/10</span>
      </div>`).join('')}
    <div class="overall-score"><div class="big-score">${sc.overall}</div><div style="color:var(--muted);font-size:11px">Overall</div></div>
  </div>` : ''}
  <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px">
    <button class="btn btn-brand" id="go-mentor">🧑‍💼 Mentor →</button>
    <button class="btn btn-purple" id="proto-btn">⚙️ Generate Code</button>
  </div>
  <div class="status info" id="st2"></div>`;
}

function bindStep2() {
  document.getElementById('go-mentor').addEventListener('click', () => nav(3));
  document.getElementById('proto-btn').addEventListener('click', doProto);
}

function animScores() {
  setTimeout(() => {
    document.querySelectorAll('.score-fill').forEach(el => {
      el.style.width = (el.dataset.pct || 0) + '%';
    });
  }, 150);
}

async function doProto() {
  const btn = document.getElementById('proto-btn');
  const st  = document.getElementById('st2');
  if (btn) btn.disabled = true;
  if (st) { st.className = 'status info'; st.textContent = '⚙️ Generating prototype (30–60s)...'; }
  try {
    const r = await post('/prototype/generate', { session_id: S.sid });
    S.proto = r.prototype; S.step = 4; save(); updNav(); render();
  } catch(e) {
    if (st) { st.className = 'status err'; st.textContent = '❌ ' + e; }
    if (btn) btn.disabled = false;
  }
}

// ── STEP 3 ─────────────────────────────────────────────────────────────────
function r3() {
  const dots = [0,1,2].map(i => `<div class="ex-dot${i < S.chatCount ? ' done' : ''}" id="ex${i}"></div>`).join('');
  return `
  <div class="card">
    <div class="card-title">🧑‍💼 Mentor<span class="badge badge-brand" style="margin-left:auto" id="chat-count">${Math.min(S.chatCount,3)}/3</span></div>
    <div class="exchange-bar">${dots}</div>
    <div class="chat-box" id="cbox"></div>
    <div class="chat-input-row">
      <input class="chat-inp" id="cinp" placeholder="Type your answer..."/>
      <button class="send-btn" id="sbtn">→</button>
    </div>
  </div>
  <div id="mentor-next" style="${S.chatCount >= 3 ? '' : 'display:none'}">
    <button class="btn btn-green" id="complete-btn">✅ Session complete → Generate Code</button>
  </div>
  <div class="status info" id="st3"></div>`;
}

function bindStep3() {
  document.getElementById('sbtn').addEventListener('click', sendChat);
  document.getElementById('cinp').addEventListener('keydown', e => {
    if (e.key === 'Enter') sendChat();
  });
  const completeBtn = document.getElementById('complete-btn');
  if (completeBtn) completeBtn.addEventListener('click', doProto2);
}

function initChat() {
  if (S.chat.length > 0) {
    S.chat.forEach(m => addBubble(m.r, m.c));
  } else {
    askMentor('Start the mentor session. Ask your first sharp question about validating demand.');
  }
  if (S.chatCount >= 3) showMentorNext();
}

function addBubble(role, text) {
  const box = document.getElementById('cbox');
  if (!box) return;
  const d = document.createElement('div');
  d.className = 'bbl ' + role;
  d.textContent = text;
  box.appendChild(d);
  box.scrollTop = box.scrollHeight;
}

async function askMentor(text) {
  const sbtn = document.getElementById('sbtn');
  if (sbtn) sbtn.disabled = true;
  const box = document.getElementById('cbox');
  const th = document.createElement('div');
  th.className = 'bbl thinking'; th.id = 'thinking'; th.textContent = '🧑‍💼 thinking...';
  if (box) { box.appendChild(th); box.scrollTop = box.scrollHeight; }
  try {
    const body = { session_id: S.sid, message: text };
    const r = AUTH.token ? await authPost('/mentor/chat', body) : await post('/mentor/chat', body);
    document.getElementById('thinking')?.remove();
    addBubble('bot', r.reply);
    S.chat.push({ r: 'bot', c: r.reply });
    S.chatCount++;
    for (let i = 0; i < 3; i++) {
      const d = document.getElementById('ex' + i);
      if (d) d.className = 'ex-dot' + (i < S.chatCount ? ' done' : '');
    }
    const badge = document.getElementById('chat-count');
    if (badge) badge.textContent = Math.min(S.chatCount, 3) + '/3';
    if (S.chatCount >= 3) showMentorNext();
    save();
  } catch(e) {
    document.getElementById('thinking')?.remove();
    addBubble('bot', '❌ Cannot reach backend at ' + API + '. Is it running?');
  }
  if (sbtn) sbtn.disabled = false;
}

function showMentorNext() {
  const n = document.getElementById('mentor-next');
  if (n) {
    n.style.display = 'block';
    // Re-bind since it may not have existed when bindStep3 ran
    const btn = document.getElementById('complete-btn');
    if (btn && !btn._bound) { btn.addEventListener('click', doProto2); btn._bound = true; }
  }
}

function sendChat() {
  const inp = document.getElementById('cinp');
  const txt = inp?.value.trim();
  if (!txt) return;
  inp.value = '';
  addBubble('user', txt);
  S.chat.push({ r: 'user', c: txt });
  save();
  askMentor(txt);
}

async function doProto2() {
  const st = document.getElementById('st3');
  if (st) { st.className = 'status info'; st.textContent = '⚙️ Generating prototype...'; }
  try {
    const r = await post('/prototype/generate', { session_id: S.sid });
    S.proto = r.prototype; S.step = 4; save(); updNav(); render();
  } catch(e) {
    if (st) { st.className = 'status err'; st.textContent = '❌ ' + e; }
  }
}

// ── STEP 4 ─────────────────────────────────────────────────────────────────
let protoActiveTab = 'frontend'; // 'frontend' | 'backend'

function r4() {
  const p = S.proto;
  if (!p) return `
    <div class="card" style="text-align:center;padding:24px">
      <div style="font-size:36px;margin-bottom:10px">⚙️</div>
      <div style="color:var(--muted);margin-bottom:12px">No prototype yet</div>
      <button class="btn btn-ghost" id="back-to-analysis">← Back to Analysis</button>
    </div>`;

  const isFullStack = p.frontend && p.backend;
  const fe = isFullStack ? p.frontend : { code: p.code, filename: p.filename, language: p.language };
  const be = isFullStack ? p.backend  : null;

  const runFe = p.run_frontend || (p.idea_type === 'AI Tool' ? 'streamlit run app.py' : 'Open index.html in browser');
  const runBe = p.run_backend  || 'uvicorn server:app --reload --port 8000';

  const cur = protoActiveTab === 'backend' && be ? be : fe;
  const preview = escHtml(cur.code.substring(0, 2000)) + (cur.code.length > 2000 ? '\n\n// ... truncated — download for full file' : '');

  return `
  <div class="card" style="border-color:rgba(16,185,129,0.2);background:rgba(16,185,129,0.04)">
    <div class="card-title">⚙️ Full-Stack Prototype <span class="badge badge-green" style="margin-left:auto">✅ Ready</span></div>
    <div style="display:grid;grid-template-columns:1fr 1fr;gap:6px;margin-top:4px">
      <div style="background:rgba(0,212,255,0.06);border:1px solid rgba(0,212,255,0.15);border-radius:8px;padding:8px">
        <div style="font-size:10px;font-weight:800;color:var(--brand);margin-bottom:3px">FRONTEND</div>
        <div style="font-size:11px;color:#9ca3af;font-family:monospace">${escHtml(fe.filename)}</div>
        <div style="font-size:10px;color:var(--muted);margin-top:4px">${escHtml(runFe.split('\n')[0])}</div>
      </div>
      <div style="background:rgba(124,58,237,0.06);border:1px solid rgba(124,58,237,0.15);border-radius:8px;padding:8px">
        <div style="font-size:10px;font-weight:800;color:#a78bfa;margin-bottom:3px">BACKEND</div>
        <div style="font-size:11px;color:#9ca3af;font-family:monospace">${escHtml(be ? be.filename : 'server.py')}</div>
        <div style="font-size:10px;color:var(--muted);margin-top:4px">${escHtml(runBe.split('\n')[0])}</div>
      </div>
    </div>
  </div>
  ${isFullStack ? `
  <div style="display:flex;gap:4px;background:rgba(255,255,255,0.03);border:1px solid rgba(255,255,255,0.07);border-radius:10px;padding:3px">
    <button id="tab-fe" class="btn${protoActiveTab==='frontend'?' btn-brand':' btn-ghost'}" style="padding:7px;font-size:11px">
      📄 ${escHtml(fe.filename)}
    </button>
    <button id="tab-be" class="btn${protoActiveTab==='backend'?' btn-purple':' btn-ghost'}" style="padding:7px;font-size:11px">
      ⚡ ${escHtml(be.filename)}
    </button>
  </div>` : ''}
  <div class="code-wrap">
    <div class="code-header">
      <span class="code-lang">${escHtml((cur.language||'').toUpperCase())} · ${escHtml(cur.filename)}</span>
      <button class="btn-sm btn-ghost" id="copy-btn">📋 Copy</button>
    </div>
    <pre class="code-pre">${preview}</pre>
  </div>
  <div style="display:grid;grid-template-columns:1fr 1fr 1fr;gap:6px;margin-top:6px">
    <button class="btn btn-brand" id="dl-fe-btn">⬇️ ${escHtml(fe.filename)}</button>
    ${be ? `<button class="btn btn-purple" id="dl-be-btn">⬇️ ${escHtml(be.filename)}</button>` : '<div></div>'}
    <button class="btn btn-ghost" id="restart-btn">🔄 New Idea</button>
  </div>`;
}

function bindStep4() {
  const back = document.getElementById('back-to-analysis');
  if (back) back.addEventListener('click', () => nav(2));

  document.getElementById('copy-btn')?.addEventListener('click', () => {
    const p = S.proto;
    const isFS = p?.frontend && p?.backend;
    const code = (isFS && protoActiveTab === 'backend') ? p.backend.code : (isFS ? p.frontend.code : p?.code || '');
    const btn = document.getElementById('copy-btn');
    navigator.clipboard.writeText(code).then(() => {
      if (btn) { btn.textContent = '✅ Copied!'; setTimeout(() => btn.textContent = '📋 Copy', 2000); }
    });
  });

  document.getElementById('dl-fe-btn')?.addEventListener('click', () => {
    const p = S.proto;
    const fe = p?.frontend || { code: p?.code, filename: p?.filename };
    dlFile(fe.code, fe.filename);
  });

  document.getElementById('dl-be-btn')?.addEventListener('click', () => {
    const be = S.proto?.backend;
    if (be) dlFile(be.code, be.filename);
  });

  document.getElementById('restart-btn')?.addEventListener('click', restart);

  document.getElementById('tab-fe')?.addEventListener('click', () => {
    protoActiveTab = 'frontend'; render();
  });
  document.getElementById('tab-be')?.addEventListener('click', () => {
    protoActiveTab = 'backend'; render();
  });
}

function dlFile(code, filename) {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([code || ''], { type: 'text/plain' }));
  a.download = filename; a.click();
}
function restart() {
  try { chrome.storage.local.remove(SK); } catch(e) {}
  Object.assign(S, { step:1, sid:null, idea:'', grade:10, type:'App or Website', analysis:null, proto:null, chat:[], chatCount:0 });
  updNav(); render();
}

// ── Helpers ────────────────────────────────────────────────────────────────
function escHtml(t) {
  return String(t || '').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;');
}

async function post(path, body) {
  const res = await fetch(API + path, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
  const data = await res.json();
  if (!res.ok) throw (data.detail || JSON.stringify(data));
  return data;
}
async function authPost(path, body) {
  const res = await fetch(API + path, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'Authorization': 'Bearer ' + AUTH.token },
    body: JSON.stringify(body),
  });
  const data = await res.json();
  if (!res.ok) throw (data.detail || JSON.stringify(data));
  return data;
}
async function authGet(path) {
  const res = await fetch(API + path, { headers: { 'Authorization': 'Bearer ' + AUTH.token } });
  const data = await res.json();
  if (!res.ok) throw (data.detail || JSON.stringify(data));
  return data;
}
async function authDelete(path) {
  const res = await fetch(API + path, { method: 'DELETE', headers: { 'Authorization': 'Bearer ' + AUTH.token } });
  const data = await res.json();
  if (!res.ok) throw (data.detail || JSON.stringify(data));
  return data;
}
