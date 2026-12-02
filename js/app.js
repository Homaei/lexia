import { sha256Hex } from './sha256.js';
import { ipa } from './ipa.js';
import * as tts from './speech.js';
import { makeI18n, L1S, L1_INFO, POS } from './i18n.js';

const APP_VERSION = '0.3.0';
const KEY = {
  session: 'lexia:v1:session',
  profile: u => `lexia:v1:profile:${u}`,
  lastL1: 'lexia:v1:lastL1',
  legacy: u => `leitner:v2:profile:${u}`,     // the original Leitner app on the same site
};
const INTERVALS = [0, 1, 2, 4, 8, 16];
const MASTERED = 6;
const BOX_COLORS = ['', 'var(--b1)', 'var(--b2)', 'var(--b3)', 'var(--b4)', 'var(--b5)'];
const NP_STEPS = [3, 5, 8, 10, 15, 20, 30, 50];

/* Users: only a SHA-256 of "leitner:<user>:<password in lowercase>" is stored, the same
   scheme as the original Leitner app, so the same passwords work. Both parts are
   case-insensitive. This separates profiles; it is not real security (the site is public). */
const USERS = {
  ayda: { name: 'Ayda', hash: '6e0db88bd82d4c8f53d54ee9bd84e9012f29f1de90834543dfd737c66eaa4466' },
  hubert: { name: 'Hubert', hash: '17ec3f9b897a58c3d157d6faff9185d5af582115402e7c6d7b7e86c2ca1e12fb' },
};

const LEVELS = [
  { id: 'A1', ready: true, file: './vocab/a1.json' },
  { id: 'A2', ready: true, file: './vocab/a2.json' },
  { id: 'B1', ready: true, file: './vocab/b1.json' },
];

/* ---------------------------------------------------------------- helpers */
const $ = s => document.querySelector(s);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const today = () => { const d = new Date(); return Math.floor((d.getTime() - d.getTimezoneOffset() * 60000) / 86400000); };
const shuffle = a => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const clone = o => (o === undefined ? undefined : JSON.parse(JSON.stringify(o)));
const fold = s => String(s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
const bare = t => fold(t).replace(/^(el\/la|el|la|los|las)\s+/, '').replace(/[¿?¡!]/g, '');
const normFa = s => String(s || '').replace(/ي/g, 'ی').replace(/ك/g, 'ک').replace(/‌/g, ' ').toLowerCase();
const store = {
  get(k) { try { return localStorage.getItem(k); } catch (e) { return null; } },
  set(k, v) { try { localStorage.setItem(k, v); return true; } catch (e) { return false; } },
  del(k) { try { localStorage.removeItem(k); } catch (e) { /* ignore */ } },
};

const ICON = {
  back: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M15 6l-6 6 6 6"/></svg>',
  close: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg>',
  undo: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 14L4 9l5-5"/><path d="M4 9h11a5 5 0 0 1 0 10h-3"/></svg>',
  speak: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 10v4h3l5 4V6L7 10H4z"/><path d="M16 9a4 4 0 0 1 0 6M18.5 6.5a8 8 0 0 1 0 11"/></svg>',
  gear: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 7h10M18 7h2M4 17h4M12 17h8"/><circle cx="16" cy="7" r="2"/><circle cx="10" cy="17" r="2"/></svg>',
};

/* ---------------------------------------------------------------- state */
let user = null, profile = null;
let lastL1 = L1S.includes(store.get(KEY.lastL1)) ? store.get(KEY.lastL1) : null;
const L1 = () => (profile && profile.l1) || lastL1 || null;
const I = makeI18n(L1);

/* Spanish label with a small hint in the learner's language */
function label(key, vars) {
  const es = I.es(key, vars), l = L1();
  const hint = l ? I.t(key, vars) : '';
  return `<span class="es" dir="ltr">${esc(es)}</span>${hint && hint !== es ? `<span class="hint" lang="${l}">${esc(hint)}</span>` : ''}`;
}
const l1text = (key, vars) => `<span class="l1" lang="${L1() || 'en'}">${esc(I.t(key, vars))}</span>`;

function applyLanguage() {
  const l = L1();
  const root = document.documentElement;
  root.dir = l === 'fa' ? 'rtl' : 'ltr';
  if (l) root.dataset.l1 = l; else delete root.dataset.l1;
  if (l === 'fa') root.setAttribute('lang', 'fa'); else root.setAttribute('lang', 'es');
  document.body.classList.toggle('hints-off', !!profile && profile.hints === false);
}

/* ---------------------------------------------------------------- profile */
function freshProfile() {
  return {
    v: 1, l1: null, hints: true, showIpa: true, legacyChecked: false, hintDismissed: false, savedAt: null,
    vocab: { prog: {}, days: {}, newLog: {}, bonus: {}, settings: { direction: 'fwd', newPerDay: 10, autoSpeak: false, voice: null } },
  };
}
function normalizeProfile(p) {
  const f = freshProfile();
  if (!p || typeof p !== 'object') return f;
  const v = p.vocab || {};
  return {
    ...f, ...p,
    l1: L1S.includes(p.l1) ? p.l1 : null,
    vocab: { ...f.vocab, ...v, prog: v.prog || {}, days: v.days || {}, newLog: v.newLog || {}, bonus: v.bonus || {}, settings: { ...f.vocab.settings, ...(v.settings || {}) } },
  };
}
function loadProfile(u) {
  try { const raw = store.get(KEY.profile(u)); if (raw) return normalizeProfile(JSON.parse(raw)); } catch (e) { console.error(e); }
  return freshProfile();
}
function save() {
  if (!user || !profile) return;
  profile.savedAt = Date.now();
  if (!store.set(KEY.profile(user), JSON.stringify(profile))) toast(I.t('saveFailed'));
}

/* bring box progress over from the original Leitner app (same site, same word ids) once per user */
function importLegacy() {
  if (profile.legacyChecked) return 0;
  profile.legacyChecked = true;
  let n = 0;
  try {
    const raw = store.get(KEY.legacy(user));
    if (!raw) return 0;
    const old = JSON.parse(raw);
    for (const [k, d] of Object.entries((old && old.decks) || {})) {
      if (!k.startsWith('es:') || k === 'es:mine' || !d || !d.prog) continue;
      for (const [id, e] of Object.entries(d.prog)) {
        if (!e || !(e.b > 0)) continue;
        const cur = profile.vocab.prog[id];
        if (cur && (cur.r || 0) >= (e.r || 0)) continue;
        profile.vocab.prog[id] = { b: e.b, d: e.d ?? null, r: e.r || 0, l: e.l || 0, t: e.t || null };
        n++;
      }
    }
  } catch (e) { console.warn('legacy import failed', e); }
  return n;
}

/* ---------------------------------------------------------------- vocabulary data */
const WORDS = new Map();          // id -> word
const LEVEL_IDS = {};             // level -> ids in learning order
const loading = {};
function loadLevel(lv) {
  const L = LEVELS.find(x => x.id === lv);
  if (!L || !L.ready) return Promise.resolve(false);
  if (LEVEL_IDS[lv]) return Promise.resolve(true);
  if (loading[lv]) return loading[lv];
  loading[lv] = fetch(`${L.file}?v=${APP_VERSION}`)
    .then(r => { if (!r.ok) throw new Error(r.status); return r.json(); })
    .then(j => {
      const ids = [];
      j.words.forEach((row, i) => {
        const [id, es, pos, fa, en, pt, uk, notes] = row;
        if (WORDS.has(id)) return;
        WORDS.set(id, { id, es, pos, fa, en, pt, uk, notes: notes || null, lv, order: i });
        ids.push(id);
      });
      LEVEL_IDS[lv] = ids;
      return true;
    })
    .catch(err => { console.error(err); delete loading[lv]; toast(I.t('loadFailed')); return false; });
  return loading[lv];
}
const loadAll = () => Promise.all(LEVELS.filter(l => l.ready).map(l => loadLevel(l.id)));
const readyLevels = () => LEVELS.filter(l => l.ready && LEVEL_IDS[l.id]).map(l => l.id);

/* ids of a deck in the order new cards are introduced; Mixed interleaves the levels */
function deckIds(key) {
  if (key !== 'MIX') return LEVEL_IDS[key] || [];
  const lists = readyLevels().map(lv => LEVEL_IDS[lv]);
  const out = [], max = Math.max(0, ...lists.map(l => l.length));
  for (let i = 0; i < max; i++) for (const l of lists) if (i < l.length) out.push(l[i]);
  return out;
}
const gloss = w => w[L1() || 'en'];
const noteOf = w => (w.notes && w.notes[L1() || 'en']) || '';
const posName = w => (POS[w.pos] && POS[w.pos][L1() || 'en']) || '';

/* ---------------------------------------------------------------- scheduling */
const V = () => profile.vocab;
const boxOf = id => (V().prog[id] ? V().prog[id].b : 0);
function allowanceToday() {
  const t = today(), v = V();
  return Math.max(0, v.settings.newPerDay + (v.bonus[t] || 0) - (v.newLog[t] || 0));
}
function summarize(key) {
  const ids = deckIds(key), t = today(), counts = Array(7).fill(0);
  let due = 0;
  for (const id of ids) {
    const p = V().prog[id];
    const b = p ? p.b : 0;
    counts[b]++;
    if (b >= 1 && b <= 5 && p.d <= t) due++;
  }
  const fresh = Math.min(allowanceToday(), counts[0]);
  return { total: ids.length, counts, due, fresh, today: due + fresh };
}
function dueIds(key) {
  const t = today(), byBox = {};
  for (const id of deckIds(key)) {
    const p = V().prog[id];
    if (p && p.b >= 1 && p.b <= 5 && p.d <= t) (byBox[p.b] = byBox[p.b] || []).push(id);
  }
  return [1, 2, 3, 4, 5].flatMap(b => shuffle(byBox[b] || []));
}
const newPool = key => deckIds(key).filter(id => !V().prog[id]);
function nextDueInfo(key) {
  const t = today(); let min = Infinity, count = 0;
  for (const id of deckIds(key)) {
    const p = V().prog[id];
    if (p && p.b >= 1 && p.b <= 5 && p.d > t) { if (p.d < min) { min = p.d; count = 1; } else if (p.d === min) count++; }
  }
  return min === Infinity ? null : { inDays: min - t, count };
}
function streak() {
  const days = V().days;
  let day = today(), s = 0;
  if (!(days[day] && days[day].r)) day--;
  while (days[day] && days[day].r > 0) { s++; day--; }
  return s;
}

/* ---------------------------------------------------------------- speech */
function say(text) {
  const r = tts.speak(text, { voiceURI: V().settings.voice });
  if (r === 'novoice') toast(I.t('voiceMissingShort'));
  else if (r === 'unsupported') toast(I.t('voiceUnsupported'));
}

/* ---------------------------------------------------------------- toast & sheet */
let toastTimer;
function toast(msg) {
  const el = $('#toast');
  el.textContent = msg; el.setAttribute('lang', L1() || 'en'); el.dir = 'auto'; el.classList.add('show');
  clearTimeout(toastTimer); toastTimer = setTimeout(() => el.classList.remove('show'), 3200);
}
function openSheet(html) {
  closeSheet();
  const scrim = document.createElement('div');
  scrim.className = 'scrim'; scrim.id = 'scrim';
  scrim.innerHTML = `<div class="sheet" role="dialog" aria-modal="true"><div class="grip"></div>${html}</div>`;
  scrim.addEventListener('click', e => { if (e.target === scrim) closeSheet(); });
  document.body.appendChild(scrim);
  requestAnimationFrame(() => scrim.classList.add('open'));
  return scrim.querySelector('.sheet');
}
function closeSheet() { $('#scrim')?.remove(); }
document.addEventListener('keydown', e => { if (e.key === 'Escape') closeSheet(); });

/* ---------------------------------------------------------------- navigation */
let screen = 'login', view = 'today', deckKey = null, settingsReturn = 'home';
function showScreen(name) {
  screen = name;
  document.querySelectorAll('.screen').forEach(s => s.classList.toggle('active', s.id === 'screen-' + name));
  const withNav = name === 'deck' || (name === 'settings' && settingsReturn === 'deck');
  $('#nav').classList.toggle('hidden', !withNav);
  $('#app').classList.toggle('with-nav', withNav);
  window.scrollTo(0, 0);
  render();
}
function showView(name) {
  view = name;
  document.querySelectorAll('.view').forEach(v => v.classList.toggle('active', v.id === 'view-' + name));
  window.scrollTo(0, 0);
  render();
}
function openSettings(from) { settingsReturn = from; showScreen('settings'); }
document.querySelectorAll('.nav button').forEach(b => b.addEventListener('click', () => {
  const n = b.dataset.nav;
  if (n === 'settings') { openSettings('deck'); return; }
  if (screen !== 'deck') showScreen('deck');
  showView(n);
}));
function markNav() {
  const cur = screen === 'settings' ? 'settings' : view;
  document.querySelectorAll('.nav button').forEach(b => {
    if (b.dataset.nav === cur) b.setAttribute('aria-current', 'page'); else b.removeAttribute('aria-current');
  });
  document.querySelectorAll('[data-label]').forEach(el => { el.innerHTML = label(el.dataset.label); });
}

function render() {
  applyLanguage();
  markNav();
  if (screen === 'login') renderLogin();
  else if (screen === 'l1') renderL1();
  else if (screen === 'home') renderHome();
  else if (screen === 'levels') renderLevels();
  else if (screen === 'deck') { if (view === 'today') renderToday(); else renderCards(); }
  else if (screen === 'settings') renderSettings();
}

/* ---------------------------------------------------------------- login */
function renderLogin() {
  $('#login-tagline').innerHTML = label('tagline');
  $('#lbl-user').innerHTML = label('user');
  $('#lbl-pass').innerHTML = label('password');
  $('#login-btn').innerHTML = label('login');
  $('#pw-toggle').textContent = I.es($('#login-pass').type === 'password' ? 'show' : 'hide');
}
$('#pw-toggle').addEventListener('click', () => {
  const p = $('#login-pass');
  p.type = p.type === 'password' ? 'text' : 'password';
  renderLogin();
});
$('#login-form').addEventListener('submit', e => {
  e.preventDefault();
  const key = $('#login-user').value.trim().toLowerCase();
  const pw = $('#login-pass').value.trim().toLowerCase();
  const u = USERS[key];
  if (u && sha256Hex(`leitner:${key}:${pw}`) === u.hash) {
    $('#login-err').innerHTML = '';
    $('#login-pass').value = '';
    login(key, true);
  } else {
    $('#login-err').innerHTML = label(!key || !pw ? 'errEmpty' : 'errWrong');
    const f = $('#login-form');
    f.classList.remove('shake'); void f.offsetWidth; f.classList.add('shake');
  }
});

function login(key, interactive) {
  user = key;
  profile = loadProfile(key);
  store.set(KEY.session, key);
  const imported = importLegacy();
  save();
  if (profile.l1) { lastL1 = profile.l1; store.set(KEY.lastL1, profile.l1); }
  showScreen(profile.l1 ? 'home' : 'l1');
  loadAll().then(() => { if (user === key) render(); });
  if (imported) toast(I.t('legacyImported', { n: imported, words: imported }));
  else if (interactive && profile.l1) toast(I.t('welcome', { name: USERS[key].name }));
}
function logout() {
  if (S) endSession();
  closeSheet();
  user = null; profile = null; deckKey = null;
  store.del(KEY.session);
  $('#login-user').value = '';
  showScreen('login');
}

/* ---------------------------------------------------------------- learner language */
let l1Return = null;
function renderL1() {
  $('#h-l1').textContent = I.es('pickTitle');
  $('#l1-note').textContent = I.es('pickNote');
  const back = $('#l1-back');
  back.classList.toggle('hidden', !l1Return);
  back.innerHTML = ICON.back + label('settings');
  $('#l1-list').innerHTML = L1S.map(l => {
    const info = L1_INFO[l], on = profile && profile.l1 === l;
    return `<button type="button" class="l1-btn" data-l1="${l}" aria-pressed="${on}" lang="${l}" dir="${info.dir}">
      <span><b>${esc(info.name)}</b><small>${esc(info.line)}</small></span>${on ? '<span class="tick" aria-hidden="true">✓</span>' : ''}</button>`;
  }).join('');
  $('#l1-list').querySelectorAll('.l1-btn').forEach(b => b.onclick = () => {
    profile.l1 = b.dataset.l1; lastL1 = profile.l1; store.set(KEY.lastL1, lastL1); save();
    const ret = l1Return; l1Return = null;
    if (ret) { showScreen(ret); return; }
    showScreen('home');
    toast(I.t('welcome', { name: USERS[user].name }));
  });
}
$('#l1-back').addEventListener('click', () => { const r = l1Return || 'home'; l1Return = null; showScreen(r); });

/* ---------------------------------------------------------------- home */
function miniBars(counts) {
  const max = Math.max(5, ...counts.slice(1, 6));
  return [1, 2, 3, 4, 5].map(b => `<i style="background:${BOX_COLORS[b]};height:${counts[b] ? Math.max(8, Math.round(counts[b] / max * 100)) : 4}%"></i>`).join('');
}
function renderHome() {
  $('#h-home').textContent = `Hola, ${USERS[user].name}`;
  $('#home-sub').innerHTML = label('homeSub');
  $('#home-settings').innerHTML = ICON.gear;
  $('#home-settings').setAttribute('aria-label', I.es('settings'));
  const standalone = window.matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
  const ios = /iPad|iPhone|iPod/.test(navigator.userAgent);
  $('#install-hint').classList.toggle('hidden', !ios || standalone || profile.hintDismissed);
  $('#install-text').innerHTML = l1text('installHint');
  const ready = readyLevels().length > 0;
  const sm = ready ? summarize('MIX') : null;
  const vocabCard = `<button type="button" class="sec-card" data-sec="vocab">
      <div class="head">
        <span class="name">${label('secVocab')}</span>
        <span class="due ${sm && !sm.today ? 'zero' : ''}"><b>${sm ? sm.today : '…'}</b><span>${esc(I.es('forToday'))}</span></span>
      </div>
      ${sm ? `<div class="mini" aria-hidden="true">${miniBars(sm.counts)}</div>
      <div class="foot"><span dir="ltr">${esc(I.es('wordCount', { n: sm.total }))}</span><span dir="ltr">${esc(I.es('mastered'))}: <b>${sm.counts[MASTERED]}</b></span></div>` : ''}
    </button>`;
  const soonCard = k => `<button type="button" class="sec-card soon" data-sec="${k}">
      <div class="head"><span class="name">${label(k)}</span><span class="pill">${label('soon')}</span></div>
      <p class="soon-line">${l1text('soonMsg')}</p>
    </button>`;
  $('#sections').innerHTML = vocabCard + soonCard('secPhrases') + soonCard('secTenses');
  $('#sections').querySelectorAll('.sec-card').forEach(b => b.onclick = () => {
    if (b.dataset.sec === 'vocab') showScreen('levels');
    else toast(I.t('soonMsg'));
  });
}
$('#home-settings').addEventListener('click', () => openSettings('home'));
$('#hint-close').addEventListener('click', () => { profile.hintDismissed = true; save(); render(); });

/* ---------------------------------------------------------------- levels */
function renderLevels() {
  $('#levels-back').innerHTML = ICON.back + label('home');
  $('#h-levels').innerHTML = label('secVocab');
  $('#levels-sub').innerHTML = label('pickLevel');
  const rows = LEVELS.map(L => {
    if (!L.ready || !LEVEL_IDS[L.id]) {
      return `<button type="button" class="lvl soon" data-lv="${L.id}">
        <span class="code">${L.id}</span>
        <span class="info"><b>${label('lv' + L.id)}</b></span>
        <span class="pill">${label('soon')}</span></button>`;
    }
    return levelRow(L.id, 'lv' + L.id, L.id, '');
  });
  if (readyLevels().length) rows.push(levelRow('MIX', 'lvMIX', '∞', 'mix', `<small>${label('lvMIXsub')}</small>`));
  $('#level-list').innerHTML = rows.join('');
  $('#level-list').querySelectorAll('.lvl').forEach(b => b.onclick = () => {
    if (b.classList.contains('soon')) { toast(I.t('soonMsg')); return; }
    openDeck(b.dataset.lv);
  });
  $('#sources').innerHTML = l1text('sources');
}
function levelRow(key, nameKey, code, cls, extra = '') {
  const sm = summarize(key), started = sm.total - sm.counts[0];
  const pS = sm.total ? Math.round(started / sm.total * 100) : 0, pM = sm.total ? Math.round(sm.counts[MASTERED] / sm.total * 100) : 0;
  return `<button type="button" class="lvl ${cls}" data-lv="${key}">
    <span class="code">${code}</span>
    <span class="info"><b>${label(nameKey)}</b>${extra}
      <span class="bar" aria-hidden="true"><i class="s" style="width:${pS}%"></i><i class="m" style="width:${pM}%"></i></span>
      <small><span dir="ltr">${esc(I.es('wordCount', { n: sm.total }))} · ${esc(I.es('mastered'))}: ${sm.counts[MASTERED]}</span></small></span>
    <span class="due ${sm.today ? '' : 'zero'}"><b>${sm.today}</b><small>${esc(I.es('forToday'))}</small></span>
  </button>`;
}
$('#levels-back').addEventListener('click', () => showScreen('home'));

/* ---------------------------------------------------------------- deck: today */
function openDeck(key) { deckKey = key; view = 'today'; showScreen('deck'); showView('today'); }
document.querySelectorAll('[data-back-levels]').forEach(b => b.addEventListener('click', () => { deckKey = null; showScreen('levels'); }));
const deckTitle = () => `${I.es('secVocab')} · ${deckKey === 'MIX' ? I.es('lvMIX') : deckKey}`;
const INTERVAL_ES = ['', 'cada día', '2 días', '4 días', '8 días', '16 días'];

function renderToday() {
  if (!deckKey) { showScreen('levels'); return; }
  document.querySelectorAll('[data-back-levels]').forEach(b => { b.innerHTML = ICON.back + label('levels'); });
  $('#h-today').innerHTML = `<span dir="ltr">${esc(deckTitle())}</span>`;
  $('#today-sub').innerHTML = deckKey === 'MIX' ? label('lvMIXsub') : label('lv' + deckKey);
  $('#today-date').textContent = new Intl.DateTimeFormat('es-ES', { weekday: 'long', day: 'numeric', month: 'long' }).format(new Date());
  const sm = summarize(deckKey);
  $('#due-count').textContent = sm.today;
  $('#due-label').innerHTML = label('cardsToday');
  const start = $('#start-btn'), more = $('#more-new-btn');
  if (sm.today > 0) {
    const parts = [];
    if (sm.due) parts.push(`${sm.due} ${I.es('toReview')}`);
    if (sm.fresh) parts.push(`${sm.fresh} ${I.es('newOnes')}`);
    $('#due-sub').innerHTML = `<span dir="ltr">${esc(parts.join(' · '))}</span>`;
    start.disabled = false; start.innerHTML = label('startReview');
    more.classList.add('hidden');
  } else {
    const nx = nextDueInfo(deckKey);
    let msg = I.t('nothingLeft');
    if (nx) msg += ' ' + (nx.inDays === 1 ? I.t('nextTomorrow', { n: nx.count, cards: nx.count }) : I.t('nextIn', { d: nx.inDays, n: nx.count, days: nx.inDays, cards: nx.count }));
    $('#due-sub').innerHTML = `<span class="l1" lang="${L1()}">${esc(msg)}</span>`;
    start.disabled = true; start.innerHTML = label('doneToday');
    const pool = sm.counts[0];
    if (pool) { more.innerHTML = label('moreNew', { n: Math.min(10, pool) }); more.classList.remove('hidden'); }
    else more.classList.add('hidden');
  }
  $('#boxes-title').innerHTML = label('boxes');
  const due = dueIds(deckKey), dueByBox = Array(6).fill(0);
  due.forEach(id => dueByBox[boxOf(id)]++);
  const c = sm.counts, maxCount = Math.max(10, ...c.slice(1, 6));
  $('#tray').innerHTML = [1, 2, 3, 4, 5].map(b => {
    const h = c[b] ? Math.max(6, Math.round((c[b] / maxCount) * 120)) : 4;
    return `<div class="slot" style="--bx:${BOX_COLORS[b]}" aria-label="${esc(I.es('box', { n: b }))}: ${c[b]}">
      ${dueByBox[b] ? `<span class="due-dot" dir="ltr">${dueByBox[b]} hoy</span>` : ''}
      <div class="n">${c[b]}</div><div class="stack" style="height:${h}px"></div></div>`;
  }).join('');
  $('#tray-labels').innerHTML = [1, 2, 3, 4, 5].map(b => `<div><b>${esc(I.es('box', { n: b }))}</b>${INTERVAL_ES[b]}</div>`).join('');
  $('#lbl-notstarted').textContent = I.es('notStarted');
  $('#lbl-mastered').textContent = I.es('mastered');
  $('#new-total').textContent = c[0];
  $('#mastered-total').textContent = c[MASTERED];
  const d = V().days[today()] || { r: 0, ok: 0 };
  $('#st-today').textContent = d.r;
  $('#st-acc').textContent = d.r ? Math.round(d.ok / d.r * 100) + '%' : '–';
  $('#st-streak').textContent = streak();
  $('#lbl-st-today').innerHTML = label('stToday');
  $('#lbl-st-acc').innerHTML = label('stAcc');
  $('#lbl-st-streak').innerHTML = label('stStreak');
}
$('#start-btn').addEventListener('click', () => startSession(0));
$('#more-new-btn').addEventListener('click', () => startSession(Math.min(10, newPool(deckKey).length)));

/* ---------------------------------------------------------------- review session */
let S = null;
function startSession(extraNew) {
  const v = V(), t = today();
  if (extraNew) { v.bonus[t] = (v.bonus[t] || 0) + extraNew; save(); }
  const fresh = newPool(deckKey).slice(0, allowanceToday());
  const queue = dueIds(deckKey).concat(fresh);
  if (!queue.length) { toast(I.t('noCards')); return; }
  S = { queue, i: 0, correct: 0, wrong: 0, firstSeen: new Set(), retry: new Set(), undo: [], dirs: [], flipped: false, spokeFor: null };
  $('#review').classList.remove('hidden');
  document.body.style.overflow = 'hidden';
  renderReview();
}
function endSession() {
  S = null;
  tts.stop();
  $('#review').classList.add('hidden');
  document.body.style.overflow = '';
  render();
}
function directionFor(i) {
  if (S.dirs[i]) return S.dirs[i];
  const d = V().settings.direction;
  S.dirs[i] = d === 'mixed' ? (Math.random() < 0.5 ? 'fwd' : 'rev') : d;
  return S.dirs[i];
}
function renderReview() {
  const root = $('#review-inner');
  if (!S) return;
  const l = L1() || 'en';
  if (S.i >= S.queue.length) {
    const total = S.correct + S.wrong, pct = total ? Math.round(S.correct / total * 100) : 0, nx = nextDueInfo(deckKey);
    let msg = total ? I.t('accuracy', { p: pct }) : '';
    if (nx) msg += ' ' + (nx.inDays === 1 ? I.t('nextTomorrow', { n: nx.count, cards: nx.count }) : I.t('nextIn', { d: nx.inDays, n: nx.count, days: nx.inDays, cards: nx.count }));
    root.innerHTML = `
      <div class="rv-head"><button class="icon-btn" id="rv-close" aria-label="${esc(I.es('close'))}">${ICON.close}</button></div>
      <div class="done">
        <h2>${label('sessionDone')}</h2>
        <p lang="${l}">${esc(msg)}</p>
        <div class="score"><div><b style="color:var(--good)">${S.correct}</b>${label('knew')}</div><div><b style="color:var(--bad)">${S.wrong}</b>${label('didntKnow')}</div></div>
        <button class="btn btn-primary" id="rv-finish">${label('back')}</button>
      </div>`;
    $('#rv-close').onclick = endSession; $('#rv-finish').onclick = endSession; $('#rv-finish').focus();
    return;
  }
  const id = S.queue[S.i], w = WORDS.get(id);
  if (!w) { S.i++; renderReview(); return; }
  const b = boxOf(id);
  const fwd = directionFor(S.i) === 'fwd';
  const boxTag = b === 0 ? I.es('newCard') : b === MASTERED ? I.es('learnedTag') : I.es('box', { n: b });
  const bx = b >= 1 && b <= 5 ? BOX_COLORS[b] : 'var(--accent)';
  const pron = profile.showIpa ? `<div class="face-ipa ipa">${esc(ipa(w.es))}</div>` : '';
  const termHTML = `<div class="word lat" lang="es">${esc(w.es)}</div>${pron}`;
  const glossHTML = `<div class="gloss" lang="${l}" dir="auto">${esc(gloss(w))}</div><div class="pos" lang="${l}">${esc(posName(w))}</div>`;
  const note = noteOf(w) ? `<div class="fnote" lang="${l}" dir="auto">${esc(noteOf(w))}</div>` : '';
  const speakBtn = `<button class="speak" type="button" data-speak aria-label="${esc(I.es('listen'))}">${ICON.speak}</button>`;
  const front = fwd ? `${speakBtn}${termHTML}` : glossHTML;
  const back = fwd ? `${glossHTML}${note}<div class="small lat" lang="es">${esc(w.es)}</div>`
    : `${speakBtn}${termHTML}<div class="small" lang="${l}" dir="auto">${esc(gloss(w))}</div>${note}`;
  const pct = Math.round((S.i / S.queue.length) * 100);
  root.innerHTML = `
    <div class="rv-head">
      <button class="icon-btn" id="rv-close" aria-label="${esc(I.es('close'))}">${ICON.close}</button>
      <div class="progress" aria-hidden="true"><i style="width:${pct}%"></i></div>
      <button class="icon-btn" id="rv-undo" aria-label="${esc(I.es('undo'))}" ${S.undo.length ? '' : 'disabled'}>${ICON.undo}</button>
    </div>
    <div class="rv-meta"><span dir="ltr">${S.i + 1} / ${S.queue.length}</span><span>${esc(w.lv)}</span></div>
    <div class="card-wrap">
      <div class="flash ${S.flipped ? 'flipped' : ''}" id="flash" style="--bx:${bx}">
        <div class="face front" tabindex="0" role="button" aria-hidden="${S.flipped}">
          <span class="box-tag">${esc(boxTag)}</span>${front}
          <div class="tap">${esc(I.t('tapToFlip'))}</div>
        </div>
        <div class="face back" aria-hidden="${!S.flipped}"><span class="box-tag">${esc(boxTag)}</span>${back}</div>
      </div>
    </div>
    <div id="rv-actions"></div>`;
  const actions = $('#rv-actions');
  if (!S.flipped) { actions.innerHTML = `<button class="btn btn-primary reveal" id="rv-reveal">${label('showAnswer')}</button>`; $('#rv-reveal').onclick = flip; }
  else { actions.innerHTML = answersHTML(); wireAnswers(); }
  const ff = root.querySelector('.face.front');
  ff.addEventListener('click', e => { if (!e.target.closest('[data-speak]')) flip(); });
  ff.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); flip(); } });
  root.querySelectorAll('[data-speak]').forEach(btn => btn.addEventListener('click', e => { e.stopPropagation(); say(w.es); }));
  $('#rv-close').onclick = () => { if (S.i > 0) toast(I.t('progressSaved')); endSession(); };
  $('#rv-undo').onclick = undo;
  if (V().settings.autoSpeak && fwd && !S.flipped && S.spokeFor !== id) { S.spokeFor = id; say(w.es); }
}
function answersHTML() {
  return `<div class="answers"><button class="btn btn-bad" id="rv-no">${label('didntKnow')}</button><button class="btn btn-good" id="rv-yes">${label('knew')}</button></div>`;
}
function wireAnswers() { $('#rv-yes').onclick = () => answer(true); $('#rv-no').onclick = () => answer(false); }
function flip() {
  if (!S || S.flipped) return;
  S.flipped = true;
  const id = S.queue[S.i], w = WORDS.get(id);
  $('#flash')?.classList.add('flipped');
  document.querySelector('.face.front')?.setAttribute('aria-hidden', 'true');
  document.querySelector('.face.back')?.setAttribute('aria-hidden', 'false');
  if (V().settings.autoSpeak && directionFor(S.i) === 'rev') say(w.es);
  $('#rv-actions').innerHTML = answersHTML(); wireAnswers();
  $('#rv-yes').focus({ preventScroll: true });
}
function answer(correct) {
  if (!S || !S.flipped) return;
  const v = V(), id = S.queue[S.i], t = today(), first = !S.firstSeen.has(id);
  S.undo.push({ id, prog: clone(v.prog[id]), newLog: v.newLog[t] || 0, day: clone(v.days[t] || { r: 0, ok: 0 }), i: S.i, qlen: S.queue.length, correct: S.correct, wrong: S.wrong, first, retryHad: S.retry.has(id) });
  if (S.undo.length > 30) S.undo.shift();
  if (first) {
    S.firstSeen.add(id);
    const p = v.prog[id] || { b: 0, d: null, r: 0, l: 0, t: null };
    if (p.b === 0) { v.newLog[t] = (v.newLog[t] || 0) + 1; p.b = 1; }
    if (correct) { p.b = p.b >= 5 ? MASTERED : p.b + 1; p.d = p.b === MASTERED ? null : t + INTERVALS[p.b]; S.correct++; }
    else { p.b = 1; p.d = t + INTERVALS[1]; p.l = (p.l || 0) + 1; S.wrong++; }
    p.r = (p.r || 0) + 1; p.t = Date.now();
    v.prog[id] = p;
    const d = v.days[t] || (v.days[t] = { r: 0, ok: 0 });
    d.r++; if (correct) d.ok++;
  }
  if (!correct) { S.queue.push(id); S.retry.add(id); }
  save();
  S.i++; S.flipped = false; S.spokeFor = null;
  renderReview();
}
function undo() {
  if (!S || !S.undo.length) return;
  const u = S.undo.pop(), v = V(), t = today();
  if (u.prog === undefined) delete v.prog[u.id]; else v.prog[u.id] = u.prog;
  v.newLog[t] = u.newLog; v.days[t] = u.day;
  S.queue.length = u.qlen; S.i = u.i; S.correct = u.correct; S.wrong = u.wrong;
  if (u.first) S.firstSeen.delete(u.id);
  if (!u.retryHad) S.retry.delete(u.id);
  S.flipped = true; S.spokeFor = u.id;
  save(); renderReview();
}
document.addEventListener('keydown', e => {
  if (!S || S.i >= S.queue.length || e.target.matches('input, textarea, select')) return;
  const rtl = document.documentElement.dir === 'rtl';
  if (!S.flipped && (e.key === ' ' || e.key === 'Enter')) { e.preventDefault(); flip(); }
  else if (S.flipped && (e.key === (rtl ? 'ArrowLeft' : 'ArrowRight') || e.key === '1')) answer(true);
  else if (S.flipped && (e.key === (rtl ? 'ArrowRight' : 'ArrowLeft') || e.key === '2')) answer(false);
});

/* ---------------------------------------------------------------- deck: cards list */
let filter = 'all';
const LIMIT = 300;
function renderCards() {
  if (!deckKey) { showScreen('levels'); return; }
  document.querySelectorAll('[data-back-levels]').forEach(b => { b.innerHTML = ICON.back + label('levels'); });
  const ids = deckIds(deckKey), sm = summarize(deckKey), l = L1() || 'en';
  $('#h-cards').innerHTML = `<span dir="ltr">${esc(deckTitle())}</span>`;
  $('#cards-total').innerHTML = `<span dir="ltr">${esc(I.es('wordCount', { n: ids.length }))}</span>`;
  $('#search').placeholder = I.t('searchPh');
  $('#search').setAttribute('lang', l);
  const chipDefs = [['all', I.es('fAll'), ids.length], ['0', I.es('fNew'), sm.counts[0]]]
    .concat([1, 2, 3, 4, 5].map(b => [String(b), I.es('box', { n: b }), sm.counts[b]]))
    .concat([['6', I.es('mastered'), sm.counts[MASTERED]]]);
  $('#chips').innerHTML = chipDefs.map(([k, name, n]) => `<button type="button" class="chip" dir="ltr" data-f="${k}" aria-pressed="${filter === k}">${esc(name)} (${n})</button>`).join('');
  $('#chips').querySelectorAll('.chip').forEach(b => b.onclick = () => { filter = b.dataset.f; renderCards(); });
  const q = $('#search').value.trim(), qEs = fold(q), qL = normFa(q);
  const match = w => !q || fold(w.es).includes(qEs) || normFa(gloss(w)).includes(qL);
  const coll = new Intl.Collator('es', { sensitivity: 'base' });
  let list = ids.map(id => WORDS.get(id)).filter(Boolean);
  if (filter !== 'all') list = list.filter(w => boxOf(w.id) === +filter);
  list = list.filter(match).sort((a, b) => coll.compare(bare(a.es), bare(b.es)));
  $('#list-count').innerHTML = q || filter !== 'all' ? `<span dir="ltr">${esc(I.es('results', { n: list.length, results: list.length }))}</span>` : '';
  if (!list.length) { $('#list').innerHTML = `<div class="empty" lang="${l}">${esc(I.t(q ? 'nothingFound' : 'emptyBox'))}</div>`; return; }
  const shown = list.slice(0, LIMIT);
  $('#list').innerHTML = shown.map(w => {
    const b = boxOf(w.id);
    const badge = b === 0 ? '<span class="badge new">·</span>' : b === MASTERED ? '<span class="badge mastered">✓</span>' : `<span class="badge" style="--bx:${BOX_COLORS[b]}">${b}</span>`;
    return `<button type="button" class="item" data-id="${esc(w.id)}"><span class="t"><span class="lat" lang="es">${esc(w.es)}</span><span class="f" lang="${l}" dir="auto">${esc(gloss(w))}</span></span>${deckKey === 'MIX' ? `<span class="badge lv">${w.lv}</span>` : ''}${badge}</button>`;
  }).join('') + (list.length > LIMIT ? `<div class="list-more" lang="${l}">${esc(I.t('moreItems', { n: list.length - LIMIT }))}</div>` : '');
  $('#list').querySelectorAll('.item').forEach(b => b.onclick = () => openWord(b.dataset.id));
}
$('#search').addEventListener('input', renderCards);

function openWord(id) {
  const w = WORDS.get(id), l = L1() || 'en', p = V().prog[id];
  const status = !p || p.b === 0 ? I.t('stNew') : p.b === MASTERED ? I.t('stMastered') : I.t('stBox', { n: p.b });
  const sheet = openSheet(`
    <div class="word-view">
      <button class="speak-inline" type="button" id="w-speak" aria-label="${esc(I.es('listen'))}">${ICON.speak}</button>
      <div style="flex:1;min-width:0">
        <div class="lat big" lang="es">${esc(w.es)}</div>
        <div class="wipa ipa">${esc(ipa(w.es))}</div>
        <div class="wl1" lang="${l}" dir="auto">${esc(gloss(w))}</div>
        <div class="wpos" lang="${l}">${esc(posName(w))} · ${esc(w.lv)}</div>
        ${noteOf(w) ? `<div class="wnote" lang="${l}" dir="auto">${esc(noteOf(w))}</div>` : ''}
      </div>
    </div>
    <p class="prose" lang="${l}">${esc(status)}</p>
    <button type="button" class="btn btn-ghost" id="w-close" style="width:100%">${label('close')}</button>`);
  sheet.querySelector('#w-speak').onclick = () => say(w.es);
  sheet.querySelector('#w-close').onclick = closeSheet;
}

/* ---------------------------------------------------------------- settings */
function renderSettings() {
  $('#settings-back').innerHTML = ICON.back + label(settingsReturn === 'deck' ? 'back' : 'home');
  $('#h-settings').innerHTML = label('settings');
  const st = V().settings, l = L1() || 'en', info = L1_INFO[l];
  const voices = tts.castilianVoices();
  const sel = tts.pickVoice(st.voice);
  const voiceStatus = !tts.supported() ? `<div class="voice-status warn" lang="${l}">${esc(I.t('voiceUnsupported'))}</div>`
    : voices.length ? `<div class="voice-status ok" lang="${l}">${esc(I.t('voiceOk'))}</div>`
      : `<div class="voice-status warn" lang="${l}">${esc(I.t('voiceNone'))}</div>`;
  $('#settings-root').innerHTML = `
    <div class="group">
      <h3>${label('secVocab')}</h3>
      <div class="row"><div class="lbl">${label('sDirection')}
        <div class="seg" id="dir-seg" role="group" style="margin-top:8px">
          <button type="button" data-dir="fwd"><span dir="ltr">Español →</span> ${esc(info.short)}</button>
          <button type="button" data-dir="rev">${esc(info.short)} <span dir="ltr">→ Español</span></button>
          <button type="button" data-dir="mixed">${label('dirMixed')}</button>
        </div></div></div>
      <div class="row">
        <div class="lbl">${label('sNewPerDay')}<small lang="${l}">${esc(I.t('sNewHelp'))}</small></div>
        <div class="stepper"><button type="button" id="np-minus" aria-label="−">−</button><output id="np-val">${st.newPerDay}</output><button type="button" id="np-plus" aria-label="+">+</button></div>
      </div>
      <div class="row">
        <div class="lbl">${label('sAutoSpeak')}<small lang="${l}">${esc(I.t('sAutoHelp'))}</small></div>
        <label class="switch"><input type="checkbox" id="auto-speak" ${st.autoSpeak ? 'checked' : ''} aria-label="${esc(I.es('sAutoSpeak'))}"><span></span></label>
      </div>
      <div class="row">
        <div class="lbl">${label('sIpa')}<small lang="${l}">${esc(I.t('sIpaHelp'))} <span class="ipa">${esc(ipa('el cielo'))}</span></small></div>
        <label class="switch"><input type="checkbox" id="show-ipa" ${profile.showIpa ? 'checked' : ''} aria-label="${esc(I.es('sIpa'))}"><span></span></label>
      </div>
      <div class="row"><div class="lbl">${label('sVoice')}
        ${voices.length > 1 ? `<select class="select" id="voice-sel" style="margin-top:8px">${voices.map(v => `<option value="${esc(v.voiceURI)}" ${sel && sel.voiceURI === v.voiceURI ? 'selected' : ''}>${esc(v.name)}</option>`).join('')}</select>` : sel ? `<small dir="ltr">${esc(sel.name)}</small>` : ''}
        ${voiceStatus}</div>
        <button type="button" class="btn btn-ghost btn-small" id="voice-test" style="flex:none">${label('voiceTest')}</button>
      </div>
    </div>

    <div class="group">
      <h3>${label('sL1')}</h3>
      <div class="row"><div class="lbl"><b lang="${l}">${esc(info.name)}</b></div>
        <button type="button" class="btn btn-ghost btn-small" id="change-l1" style="flex:none">${label('change')}</button></div>
      <div class="row">
        <div class="lbl">${label('sHints')}<small lang="${l}">${esc(I.t('sHintsHelp'))}</small></div>
        <label class="switch"><input type="checkbox" id="hints" ${profile.hints !== false ? 'checked' : ''} aria-label="${esc(I.es('sHints'))}"><span></span></label>
      </div>
    </div>

    <div class="group">
      <h3>${label('sAccount')}</h3>
      <div class="row"><div class="lbl">${label('loggedAs', { name: USERS[user].name })}</div>
        <button type="button" class="btn btn-ghost btn-small" id="logout-btn" style="flex:none">${label('logout')}</button></div>
    </div>

    <div class="group">
      <h3>${label('sBackup')}</h3>
      <div class="prose" lang="${l}"><p>${esc(I.t('backupHelp'))}</p></div>
      <div class="btn-row" style="padding-bottom:14px">
        <button class="btn btn-ghost btn-small" id="export-btn" type="button">${label('exportBtn')}</button>
        <button class="btn btn-ghost btn-small" id="import-btn" type="button">${label('importBtn')}</button>
      </div>
      <input type="file" id="import-file" accept="application/json,.json" class="hidden">
    </div>

    <div class="group">
      <h3>${label('sStorage')}</h3>
      <div class="prose" lang="${l}"><p id="persist-help">…</p></div>
    </div>

    <div class="group">
      <h3>${label('sMethod')}</h3>
      <div class="prose" lang="${l}"><p>${esc(I.t('methodText'))}</p></div>
    </div>

    <div class="group">
      <h3>${label('sReset')}</h3>
      <div class="btn-row" style="padding:10px 0 14px"><button class="btn btn-danger btn-small" id="reset-vocab" type="button">${label('resetBtn')}</button></div>
    </div>
    <p class="prose" style="text-align:center">${esc(I.es('version'))} ${APP_VERSION}</p>`;

  const root = $('#settings-root');
  root.querySelectorAll('#dir-seg button').forEach(b => {
    b.setAttribute('aria-pressed', b.dataset.dir === st.direction);
    b.onclick = () => { st.direction = b.dataset.dir; save(); renderSettings(); };
  });
  const step = delta => {
    let idx = NP_STEPS.findIndex(v => v >= st.newPerDay); if (idx < 0) idx = NP_STEPS.length - 1;
    if (NP_STEPS[idx] !== st.newPerDay && delta < 0) idx++;
    idx = Math.min(NP_STEPS.length - 1, Math.max(0, idx + delta));
    st.newPerDay = NP_STEPS[idx]; save(); renderSettings();
  };
  $('#np-minus').onclick = () => step(-1);
  $('#np-plus').onclick = () => step(1);
  $('#auto-speak').onchange = e => { st.autoSpeak = e.target.checked; save(); };
  $('#show-ipa').onchange = e => { profile.showIpa = e.target.checked; save(); };
  $('#hints').onchange = e => { profile.hints = e.target.checked; save(); render(); };
  $('#voice-sel')?.addEventListener('change', e => { st.voice = e.target.value; save(); say('Hola, ¿qué tal?'); });
  $('#voice-test').onclick = () => say('Hola, ¿qué tal? Me llamo Lucía y vivo en Madrid.');
  $('#change-l1').onclick = () => { l1Return = 'settings'; showScreen('l1'); };
  $('#logout-btn').onclick = logout;
  $('#export-btn').onclick = exportBackup;
  $('#import-btn').onclick = () => $('#import-file').click();
  $('#import-file').onchange = importBackup;
  $('#reset-vocab').onclick = () => {
    if (!confirm(I.t('resetConfirm', { name: USERS[user].name }))) return;
    profile.vocab = { ...freshProfile().vocab, settings: V().settings };
    save(); toast(I.t('resetDone')); render();
  };
  checkPersist();
}
$('#settings-back').addEventListener('click', () => showScreen(settingsReturn));
tts.onVoicesChanged(() => { if (screen === 'settings') renderSettings(); });

async function checkPersist() {
  const el = $('#persist-help');
  if (!el) return;
  let p = false;
  try {
    if (navigator.storage && navigator.storage.persisted) {
      p = await navigator.storage.persisted();
      if (!p && navigator.storage.persist) p = await navigator.storage.persist();
    }
  } catch (e) { /* ignore */ }
  el.textContent = I.t(p ? 'persistOk' : 'persistNo');
  el.className = p ? 'ok' : '';
}

async function exportBackup() {
  const d = new Date();
  const stamp = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  const name = `lexia-${USERS[user].name}-${stamp}.json`;
  const blob = new Blob([JSON.stringify({ app: 'lexia', version: 1, user: USERS[user].name, exportedAt: d.toISOString(), profile }, null, 1)], { type: 'application/json' });
  const file = new File([blob], name, { type: 'application/json' });
  try { if (navigator.canShare && navigator.canShare({ files: [file] })) { await navigator.share({ files: [file], title: 'Lexia' }); return; } }
  catch (e) { if (e.name === 'AbortError') return; }
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob); a.download = name;
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 4000);
}
async function importBackup(e) {
  const f = e.target.files[0]; e.target.value = '';
  if (!f) return;
  try {
    const data = JSON.parse(await f.text());
    if (data.app !== 'lexia' || !data.profile || !data.profile.vocab) throw new Error('invalid');
    if (!confirm(I.t('importConfirm', { from: data.user || '?', name: USERS[user].name }))) return;
    profile = normalizeProfile(data.profile);
    profile.legacyChecked = true;
    if (!profile.l1) profile.l1 = L1();
    save(); toast(I.t('importOk')); render();
  } catch (err) { toast(I.t('importBad')); }
}

/* ---------------------------------------------------------------- boot */
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible' && !S && user) render(); });
if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {});
if ('serviceWorker' in navigator && location.protocol.startsWith('http')) {
  window.addEventListener('load', () => navigator.serviceWorker.register('./sw.js').catch(err => console.warn('SW failed', err)));
}
const saved = store.get(KEY.session);
if (saved && USERS[saved]) login(saved, false);
else showScreen('login');
