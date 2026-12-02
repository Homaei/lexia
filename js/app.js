import { sha256Hex } from './sha256.js';
import { ipa } from './ipa.js';
import * as tts from './speech.js';
import { makeI18n, L1S, L1_INFO, POS } from './i18n.js';
import { conjugate, TENSE_PERSONS, classify, DRILL_EXCLUDE } from './conjugate.js';
import { UNITS, PERSON_HINT, IMP_PERSON_HINT } from './lessons.js';

const APP_VERSION = '0.5.0';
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
const normAnswer = s => String(s || '').toLowerCase().replace(/[¡!¿?.,;:]/g, ' ').replace(/\s+/g, ' ').trim();
/* Persian text often quotes Spanish: isolate each Latin-script run as LTR so the bidi
   algorithm does not reorder it (for example "(ayer، el año pasado، en 2020)") */
const LATIN_RUN = /[-¿¡]?[A-Za-zÀ-ÖØ-öø-ÿ0-9](?:[A-Za-zÀ-ÖØ-öø-ÿ0-9¿¡!?.,;:'’\/+→ -]*[A-Za-zÀ-ÖØ-öø-ÿ0-9!?.])?/g;
function rich(text) {
  const t = String(text ?? '');
  if (L1() !== 'fa' || !/[؀-ۿ]/.test(t)) return esc(t);
  let out = '', last = 0;
  for (const m of t.matchAll(LATIN_RUN)) {
    out += esc(t.slice(last, m.index)) + `<bdi dir="ltr">${esc(m[0])}</bdi>`;
    last = m.index + m[0].length;
  }
  return out + esc(t.slice(last));
}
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
  book: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 5a2 2 0 0 1 2-2h13v16H6a2 2 0 0 0-2 2z"/><path d="M4 21V5M8 7h7"/></svg>',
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
  return `<span class="es" dir="ltr">${esc(es)}</span>${hint && hint !== es ? `<span class="hint" lang="${l}">${rich(hint)}</span>` : ''}`;
}
/* the same for text that is not in the i18n table (unit names) */
const label2 = (es, hint) => `<span class="es" dir="ltr">${esc(es)}</span>${hint && L1() ? `<span class="hint" lang="${L1()}">${rich(hint)}</span>` : ''}`;
const l1text = (key, vars) => `<span class="l1" lang="${L1() || 'en'}">${rich(I.t(key, vars))}</span>`;

function applyLanguage() {
  const l = L1();
  const root = document.documentElement;
  root.dir = l === 'fa' ? 'rtl' : 'ltr';
  if (l) root.dataset.l1 = l; else delete root.dataset.l1;
  if (l === 'fa') root.setAttribute('lang', 'fa'); else root.setAttribute('lang', 'es');
  document.body.classList.toggle('hints-off', !!profile && profile.hints === false);
}

/* ---------------------------------------------------------------- profile */
const freshSection = settings => ({ prog: {}, days: {}, newLog: {}, bonus: {}, settings });
function freshProfile() {
  return {
    v: 1, l1: null, hints: true, showIpa: true, legacyChecked: false, hintDismissed: false, savedAt: null,
    vocab: freshSection({ direction: 'fwd', newPerDay: 10, autoSpeak: false, voice: null }),
    tenses: freshSection({ newPerDay: 8, answerMode: 'type', autoSpeak: false }),
    phrases: freshSection({ newPerDay: 8, answerMode: 'type', autoSpeak: false }),
  };
}
function normalizeSection(cur, fresh) {
  const v = cur || {};
  return { ...fresh, ...v, prog: v.prog || {}, days: v.days || {}, newLog: v.newLog || {}, bonus: v.bonus || {}, settings: { ...fresh.settings, ...(v.settings || {}) } };
}
function normalizeProfile(p) {
  const f = freshProfile();
  if (!p || typeof p !== 'object') return f;
  return { ...f, ...p, l1: L1S.includes(p.l1) ? p.l1 : null, vocab: normalizeSection(p.vocab, f.vocab), tenses: normalizeSection(p.tenses, f.tenses), phrases: normalizeSection(p.phrases, f.phrases) };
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
const VERB_WORD = new Map();      // infinitive as shown (levantarse) -> word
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
        const w = { id, es, pos, fa, en, pt, uk, notes: notes || null, lv, order: i };
        WORDS.set(id, w);
        if (pos === 'v') VERB_WORD.set(es, w);
        ids.push(id);
      });
      LEVEL_IDS[lv] = ids;
      UNIT_IDS.clear();
      return true;
    })
    .catch(err => { console.error(err); delete loading[lv]; toast(I.t('loadFailed')); return false; });
  return loading[lv];
}
/* phrases: one file for all levels */
const PHRASES = new Map();        // id -> phrase
const PHRASE_IDS = {};            // level -> ids
let phrasesLoading = null;
function loadPhrases() {
  if (PHRASE_IDS.A1) return Promise.resolve(true);
  if (phrasesLoading) return phrasesLoading;
  phrasesLoading = fetch(`./vocab/phrases.json?v=${APP_VERSION}`)
    .then(r => { if (!r.ok) throw new Error(r.status); return r.json(); })
    .then(j => {
      for (const [lv, rows] of Object.entries(j.levels)) {
        PHRASE_IDS[lv] = rows.map((r, i) => {
          const [id, phrase, example, fa, en, pt, uk, xfa, xen, xpt, xuk, notes] = r;
          PHRASES.set(id, { id, phrase, example, fa, en, pt, uk, ex: { fa: xfa, en: xen, pt: xpt, uk: xuk }, notes: notes || null, lv, order: i });
          return id;
        });
      }
      return true;
    })
    .catch(err => { console.error(err); phrasesLoading = null; toast(I.t('loadFailed')); return false; });
  return phrasesLoading;
}
const loadAll = () => Promise.all([...LEVELS.filter(l => l.ready).map(l => loadLevel(l.id)), loadPhrases()]);
const readyLevels = () => LEVELS.filter(l => l.ready && LEVEL_IDS[l.id]).map(l => l.id);
const allLoaded = () => LEVELS.filter(l => l.ready).every(l => LEVEL_IDS[l.id]);
const phrasesLoaded = () => !!PHRASE_IDS.A1;
/* phrase helpers: "[tener] hambre" */
const phrasePlain = p => p.replace(/[\[\]]/g, '');
const phraseGap = p => (p.match(/\[([^\]]+)\]/) || [])[1] || '';
const examplePlain = e => e.replace(/[{}]/g, '');

/* ids of a vocabulary deck in the order new cards are introduced; Mixed interleaves the levels */
function deckIds(key, src = LEVEL_IDS) {
  if (key !== 'MIX') return src[key] || [];
  const lists = ['A1', 'A2', 'B1'].filter(lv => src[lv]).map(lv => src[lv]);
  const out = [], max = Math.max(0, ...lists.map(l => l.length));
  for (let i = 0; i < max; i++) for (const l of lists) if (i < l.length) out.push(l[i]);
  return out;
}
const gloss = w => (w ? w[L1() || 'en'] : '');
const noteOf = w => (w.notes && w.notes[L1() || 'en']) || '';
const posName = w => (POS[w.pos] && POS[w.pos][L1() || 'en']) || '';

/* ---------------------------------------------------------------- verb-tense units */
const UNIT = id => UNITS.find(u => u.id === id);
const UNIT_IDS = new Map();       // unit id -> card ids ("presReg|hablar")
const cardId = (u, verb) => `${u}|${verb}`;
const parseCard = id => { const [u, verb] = id.split('|'); return { unit: UNIT(u), verb }; };
function drillVerbs() {
  const out = [];
  for (const lv of readyLevels()) for (const id of LEVEL_IDS[lv]) {
    const w = WORDS.get(id);
    if (w.pos === 'v' && !DRILL_EXCLUDE.has(w.es.replace(/se$/, '')) && !DRILL_EXCLUDE.has(w.es)) out.push(w.es);
  }
  return out;
}
function unitIds(uid) {
  if (uid === 'ALL') return UNITS.flatMap(u => unitIds(u.id));
  if (UNIT_IDS.has(uid)) return UNIT_IDS.get(uid);
  const u = UNIT(uid);
  if (!u || !allLoaded()) return [];
  let verbs = drillVerbs();
  if (u.select !== 'all') verbs = verbs.filter(v => classify(v) === u.select);
  const first = u.priority.split(' ').filter(v => verbs.includes(v));
  const rest = verbs.filter(v => !first.includes(v));
  const ids = [...first, ...rest].map(v => cardId(u.id, v));
  UNIT_IDS.set(uid, ids);
  return ids;
}

/* ---------------------------------------------------------------- scheduling (per section) */
let section = 'vocab';            // 'vocab' | 'tenses'
const SEC = (s = section) => profile[s];
const V = () => profile.vocab;
const idsFor = (key, s = section) => (s === 'vocab' ? deckIds(key) : s === 'phrases' ? deckIds(key, PHRASE_IDS) : unitIds(key));
const boxOf = (id, s = section) => (SEC(s).prog[id] ? SEC(s).prog[id].b : 0);
function allowanceToday(s = section) {
  const t = today(), v = SEC(s);
  return Math.max(0, v.settings.newPerDay + (v.bonus[t] || 0) - (v.newLog[t] || 0));
}
function summarize(key, s = section) {
  const ids = idsFor(key, s), t = today(), counts = Array(7).fill(0), prog = SEC(s).prog;
  let due = 0;
  for (const id of ids) {
    const p = prog[id];
    const b = p ? p.b : 0;
    counts[b]++;
    if (b >= 1 && b <= 5 && p.d <= t) due++;
  }
  const fresh = Math.min(allowanceToday(s), counts[0]);
  return { total: ids.length, counts, due, fresh, today: due + fresh };
}
function dueIds(key, s = section) {
  const t = today(), byBox = {}, prog = SEC(s).prog;
  for (const id of idsFor(key, s)) {
    const p = prog[id];
    if (p && p.b >= 1 && p.b <= 5 && p.d <= t) (byBox[p.b] = byBox[p.b] || []).push(id);
  }
  return [1, 2, 3, 4, 5].flatMap(b => shuffle(byBox[b] || []));
}
const newPool = (key, s = section) => idsFor(key, s).filter(id => !SEC(s).prog[id]);
function nextDueInfo(key, s = section) {
  const t = today(); let min = Infinity, count = 0;
  const prog = SEC(s).prog;
  for (const id of idsFor(key, s)) {
    const p = prog[id];
    if (p && p.b >= 1 && p.b <= 5 && p.d > t) { if (p.d < min) { min = p.d; count = 1; } else if (p.d === min) count++; }
  }
  return min === Infinity ? null : { inDays: min - t, count };
}
function streak(s = section) {
  const days = SEC(s).days;
  let day = today(), n = 0;
  if (!(days[day] && days[day].r)) day--;
  while (days[day] && days[day].r > 0) { n++; day--; }
  return n;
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
  else if (screen === 'units') renderUnits();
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
function sectionCard(sec, nameKey, key, totalLabel) {
  const ready = sec === 'phrases' ? phrasesLoaded() : allLoaded() || (sec === 'vocab' && readyLevels().length);
  const sm = ready ? summarize(key, sec) : null;
  return `<button type="button" class="sec-card" data-sec="${sec}">
      <div class="head">
        <span class="name">${label(nameKey)}</span>
        <span class="due ${sm && !sm.today ? 'zero' : ''}"><b>${sm ? sm.today : '…'}</b><span>${esc(I.es('forToday'))}</span></span>
      </div>
      ${sm ? `<div class="mini" aria-hidden="true">${miniBars(sm.counts)}</div>
      <div class="foot"><span dir="ltr">${esc(totalLabel(sm))}</span><span dir="ltr">${esc(I.es('mastered'))}: <b>${sm.counts[MASTERED]}</b></span></div>` : ''}
    </button>`;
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
  const soonCard = k => `<button type="button" class="sec-card soon" data-sec="${k}">
      <div class="head"><span class="name">${label(k)}</span><span class="pill">${label('soon')}</span></div>
      <p class="soon-line">${l1text('soonMsg')}</p>
    </button>`;
  $('#sections').innerHTML =
    sectionCard('vocab', 'secVocab', 'MIX', sm => I.es('wordCount', { n: sm.total })) +
    sectionCard('phrases', 'secPhrases', 'MIX', sm => I.es('phraseCount', { n: sm.total, phrases: sm.total })) +
    sectionCard('tenses', 'secTenses', 'ALL', sm => `${UNITS.length} temas · ${sm.total} tarjetas`);
  $('#sections').querySelectorAll('.sec-card').forEach(b => b.onclick = () => {
    if (b.dataset.sec === 'vocab') { section = 'vocab'; showScreen('levels'); }
    else if (b.dataset.sec === 'phrases') { section = 'phrases'; showScreen('levels'); }
    else if (b.dataset.sec === 'tenses') { section = 'tenses'; showScreen('units'); }
    else toast(I.t('soonMsg'));
  });
}
$('#home-settings').addEventListener('click', () => openSettings('home'));
$('#hint-close').addEventListener('click', () => { profile.hintDismissed = true; save(); render(); });

/* ---------------------------------------------------------------- vocabulary levels */
function renderLevels() {
  if (section !== 'phrases') section = 'vocab';
  const ph = section === 'phrases';
  const count = key => (ph ? I.es('phraseCount', { n: summarize(key).total, phrases: summarize(key).total }) : I.es('wordCount', { n: summarize(key).total }));
  $('#levels-back').innerHTML = ICON.back + label('home');
  $('#h-levels').innerHTML = label(ph ? 'secPhrases' : 'secVocab');
  $('#levels-sub').innerHTML = label('pickLevel');
  const rows = LEVELS.map(L => {
    if (!L.ready || !LEVEL_IDS[L.id]) {
      return `<button type="button" class="lvl soon" data-lv="${L.id}">
        <span class="code">${L.id}</span>
        <span class="info"><b>${label('lv' + L.id)}</b></span>
        <span class="pill">${label('soon')}</span></button>`;
    }
    return levelRow(L.id, label('lv' + L.id), L.id, '', '', count(L.id));
  });
  if (readyLevels().length) rows.push(levelRow('MIX', label('lvMIX'), '∞', 'mix', `<small>${label('lvMIXsub')}</small>`, count('MIX')));
  $('#level-list').innerHTML = ph && !phrasesLoaded() ? '<div class="empty">…</div>' : rows.join('');
  $('#level-list').querySelectorAll('.lvl').forEach(b => b.onclick = () => {
    if (b.classList.contains('soon')) { toast(I.t('soonMsg')); return; }
    openDeck(section, b.dataset.lv);
  });
  $('#sources').innerHTML = l1text(ph ? 'phrasesNote' : 'sources');
}
function levelRow(key, nameHTML, code, cls, extra, countText) {
  const sm = summarize(key), started = sm.total - sm.counts[0];
  const pS = sm.total ? Math.round(started / sm.total * 100) : 0, pM = sm.total ? Math.round(sm.counts[MASTERED] / sm.total * 100) : 0;
  return `<button type="button" class="lvl ${cls}" data-lv="${esc(key)}">
    <span class="code">${esc(code)}</span>
    <span class="info"><b>${nameHTML}</b>${extra}
      <span class="bar" aria-hidden="true"><i class="s" style="width:${pS}%"></i><i class="m" style="width:${pM}%"></i></span>
      <small><span dir="ltr">${esc(countText)} · ${esc(I.es('mastered'))}: ${sm.counts[MASTERED]}</span></small></span>
    <span class="due ${sm.today ? '' : 'zero'}"><b>${sm.today}</b><small>${esc(I.es('forToday'))}</small></span>
  </button>`;
}
$('#levels-back').addEventListener('click', () => showScreen('home'));

/* ---------------------------------------------------------------- verb-tense units */
function renderUnits() {
  section = 'tenses';
  $('#units-back').innerHTML = ICON.back + label('home');
  $('#h-units').innerHTML = label('secTenses');
  $('#units-sub').innerHTML = label('pickUnit');
  if (!allLoaded()) { $('#unit-list').innerHTML = '<div class="empty">…</div>'; return; }
  const l = L1() || 'en';
  let html = '', lv = null;
  for (const u of UNITS) {
    if (u.lv !== lv) { lv = u.lv; html += `<h2 class="lv-head" dir="ltr">${lv}</h2>`; }
    html += levelRow(u.id, label2(u.name.es, u.name[l]), u.code, 'unit', '', I.es('verbCount', { n: unitIds(u.id).length, verbs: unitIds(u.id).length }));
  }
  $('#unit-list').innerHTML = html;
  $('#unit-list').querySelectorAll('.lvl').forEach(b => b.onclick = () => openDeck('tenses', b.dataset.lv));
  $('#units-note').innerHTML = l1text('conjNote');
}
$('#units-back').addEventListener('click', () => showScreen('home'));

/* ---------------------------------------------------------------- deck: today */
function openDeck(sec, key) { section = sec; deckKey = key; view = 'today'; showScreen('deck'); showView('today'); }
document.querySelectorAll('[data-back-levels]').forEach(b => b.addEventListener('click', () => {
  deckKey = null; showScreen(section === 'tenses' ? 'units' : 'levels');
}));
function deckTitle() {
  if (section === 'tenses') return UNIT(deckKey).name.es;
  return `${I.es(section === 'phrases' ? 'secPhrases' : 'secVocab')} · ${deckKey === 'MIX' ? I.es('lvMIX') : deckKey}`;
}
function deckSub() {
  if (section === 'tenses') { const u = UNIT(deckKey); return `${u.name[L1() || 'en'] ? `<span class="l1" lang="${L1()}">${rich(u.name[L1() || 'en'])}</span> · ` : ''}<span dir="ltr">${u.lv}</span>`; }
  return deckKey === 'MIX' ? label('lvMIXsub') : label('lv' + deckKey);
}
const INTERVAL_ES = ['', 'cada día', '2 días', '4 días', '8 días', '16 días'];

function renderToday() {
  if (!deckKey) { showScreen(section === 'tenses' ? 'units' : 'levels'); return; }
  document.querySelectorAll('[data-back-levels]').forEach(b => { b.innerHTML = ICON.back + label(section === 'tenses' ? 'secTenses' : 'levels'); });
  $('#h-today').innerHTML = `<span dir="ltr">${esc(deckTitle())}</span>`;
  $('#today-sub').innerHTML = deckSub();
  $('#today-date').textContent = new Intl.DateTimeFormat('es-ES', { weekday: 'long', day: 'numeric', month: 'long' }).format(new Date());
  const lessonBtn = $('#lesson-btn');
  lessonBtn.classList.toggle('hidden', section !== 'tenses');
  lessonBtn.innerHTML = `${ICON.book}<span>${label('lesson')}</span>`;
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
  const d = SEC().days[today()] || { r: 0, ok: 0 };
  $('#st-today').textContent = d.r;
  $('#st-acc').textContent = d.r ? Math.round(d.ok / d.r * 100) + '%' : '–';
  $('#st-streak').textContent = streak();
  $('#lbl-st-today').innerHTML = label('stToday');
  $('#lbl-st-acc').innerHTML = label('stAcc');
  $('#lbl-st-streak').innerHTML = label('stStreak');
}
$('#start-btn').addEventListener('click', () => startSession(0));
$('#more-new-btn').addEventListener('click', () => startSession(Math.min(10, newPool(deckKey).length)));
$('#lesson-btn').addEventListener('click', () => openLesson(deckKey));

/* a conjugation table; highlight = person index */
function paradigmHTML(verb, tense, highlight = -1) {
  const cells = conjugate(verb, tense), persons = TENSE_PERSONS(tense);
  return `<table class="paradigm" dir="ltr">${cells.map((c, p) => `<tr class="${p === highlight ? 'hl' : ''}"><th>${esc(persons[p])}</th><td>${esc(c[0])}${c.length > 1 ? `<small> / ${esc(c.slice(1).join(' / '))}</small>` : ''}</td></tr>`).join('')}</table>`;
}
function openLesson(uid) {
  const u = UNIT(uid), l = L1() || 'en', L = u.lesson[l] || u.lesson.en;
  const list = arr => `<ul lang="${l}">${arr.map(x => `<li>${rich(x)}</li>`).join('')}</ul>`;
  const sheet = openSheet(`
    <div class="lesson">
      <h2><span dir="ltr">${esc(u.name.es)}</span><small lang="${l}">${rich(u.name[l])}</small></h2>
      <h3>${label('lUse')}</h3>${list(L.use)}
      <h3>${label('lForm')}</h3>${list(L.form)}
      <h3>${label('lModels')}</h3>
      <div class="models">${u.models.map(v => `<div class="model"><b class="lat" dir="ltr">${esc(v)}</b>${paradigmHTML(v, u.tense)}</div>`).join('')}</div>
      <h3>${label('lExamples')}</h3>
      ${u.examples.map(([es, tr]) => `<div class="ex"><button type="button" class="speak-inline" data-say="${esc(es)}" aria-label="${esc(I.es('listen'))}">${ICON.speak}</button><div><div class="lat" dir="ltr">${esc(es)}</div><div class="ex-tr" lang="${l}">${rich(tr[l] || tr.en)}</div></div></div>`).join('')}
      <h3>${label('lTip')}</h3><p class="tip" lang="${l}">${rich(L.tip)}</p>
      <button type="button" class="btn btn-ghost" id="lesson-close" style="width:100%">${label('close')}</button>
    </div>`);
  sheet.querySelectorAll('[data-say]').forEach(b => b.onclick = () => say(b.dataset.say));
  sheet.querySelector('#lesson-close').onclick = closeSheet;
}

/* ---------------------------------------------------------------- review session */
let S = null;
function startSession(extraNew) {
  const v = SEC(), t = today();
  if (extraNew) { v.bonus[t] = (v.bonus[t] || 0) + extraNew; save(); }
  const fresh = newPool(deckKey).slice(0, allowanceToday());
  const queue = dueIds(deckKey).concat(fresh);
  if (!queue.length) { toast(I.t('noCards')); return; }
  S = { queue, i: 0, correct: 0, wrong: 0, firstSeen: new Set(), retry: new Set(), undo: [], dirs: [], persons: [], flipped: false, spokeFor: null, typed: null };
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
function personFor(i, tense) {
  if (S.persons[i] == null) S.persons[i] = Math.floor(Math.random() * TENSE_PERSONS(tense).length);
  return S.persons[i];
}
function sessionDoneHTML() {
  const total = S.correct + S.wrong, pct = total ? Math.round(S.correct / total * 100) : 0, nx = nextDueInfo(deckKey);
  let msg = total ? I.t('accuracy', { p: pct }) : '';
  if (nx) msg += ' ' + (nx.inDays === 1 ? I.t('nextTomorrow', { n: nx.count, cards: nx.count }) : I.t('nextIn', { d: nx.inDays, n: nx.count, days: nx.inDays, cards: nx.count }));
  return `
    <div class="rv-head"><button class="icon-btn" id="rv-close" aria-label="${esc(I.es('close'))}">${ICON.close}</button></div>
    <div class="done">
      <h2>${label('sessionDone')}</h2>
      <p lang="${L1() || 'en'}">${esc(msg)}</p>
      <div class="score"><div><b style="color:var(--good)">${S.correct}</b>${label('knew')}</div><div><b style="color:var(--bad)">${S.wrong}</b>${label('didntKnow')}</div></div>
      <button class="btn btn-primary" id="rv-finish">${label('back')}</button>
    </div>`;
}
function reviewShell(id, boxTag, bx, metaRight, front, back) {
  const pct = Math.round((S.i / S.queue.length) * 100);
  return `
    <div class="rv-head">
      <button class="icon-btn" id="rv-close" aria-label="${esc(I.es('close'))}">${ICON.close}</button>
      <div class="progress" aria-hidden="true"><i style="width:${pct}%"></i></div>
      <button class="icon-btn" id="rv-undo" aria-label="${esc(I.es('undo'))}" ${S.undo.length ? '' : 'disabled'}>${ICON.undo}</button>
    </div>
    <div class="rv-meta"><span dir="ltr">${S.i + 1} / ${S.queue.length}</span><span dir="ltr">${esc(metaRight)}</span></div>
    <div class="card-wrap">
      <div class="flash ${S.flipped ? 'flipped' : ''}" id="flash" style="--bx:${bx}">
        <div class="face front" tabindex="0" role="button" aria-hidden="${S.flipped}">
          <span class="box-tag">${esc(boxTag)}</span>${front}
        </div>
        <div class="face back" aria-hidden="${!S.flipped}"><span class="box-tag">${esc(boxTag)}</span>${back}</div>
      </div>
    </div>
    <div id="rv-actions"></div>`;
}
function renderReview() {
  const root = $('#review-inner');
  if (!S) return;
  if (S.i >= S.queue.length) {
    root.innerHTML = sessionDoneHTML();
    $('#rv-close').onclick = endSession; $('#rv-finish').onclick = endSession; $('#rv-finish').focus();
    return;
  }
  const id = S.queue[S.i], b = boxOf(id);
  const boxTag = b === 0 ? I.es('newCard') : b === MASTERED ? I.es('learnedTag') : I.es('box', { n: b });
  const bx = b >= 1 && b <= 5 ? BOX_COLORS[b] : 'var(--accent)';
  if (section === 'tenses') renderTenseCard(root, id, boxTag, bx);
  else if (section === 'phrases') renderPhraseCard(root, id, boxTag, bx);
  else renderWordCard(root, id, boxTag, bx);
  $('#rv-close').onclick = () => { if (S.i > 0) toast(I.t('progressSaved')); endSession(); };
  $('#rv-undo').onclick = undo;
}

function renderWordCard(root, id, boxTag, bx) {
  const l = L1() || 'en';
  const w = WORDS.get(id);
  if (!w) { S.i++; renderReview(); return; }
  const fwd = directionFor(S.i) === 'fwd';
  const pron = profile.showIpa ? `<div class="face-ipa ipa">${esc(ipa(w.es))}</div>` : '';
  const termHTML = `<div class="word lat" lang="es">${esc(w.es)}</div>${pron}`;
  const glossHTML = `<div class="gloss" lang="${l}" dir="auto">${rich(gloss(w))}</div><div class="pos" lang="${l}">${esc(posName(w))}</div>`;
  const note = noteOf(w) ? `<div class="fnote" lang="${l}" dir="auto">${rich(noteOf(w))}</div>` : '';
  const speakBtn = `<button class="speak" type="button" data-speak aria-label="${esc(I.es('listen'))}">${ICON.speak}</button>`;
  const front = (fwd ? `${speakBtn}${termHTML}` : glossHTML) + `<div class="tap">${esc(I.t('tapToFlip'))}</div>`;
  const back = fwd ? `${glossHTML}${note}<div class="small lat" lang="es">${esc(w.es)}</div>`
    : `${speakBtn}${termHTML}<div class="small" lang="${l}" dir="auto">${rich(gloss(w))}</div>${note}`;
  root.innerHTML = reviewShell(id, boxTag, bx, w.lv, front, back);
  wireCard(() => say(w.es));
  if (V().settings.autoSpeak && fwd && !S.flipped && S.spokeFor !== id) { S.spokeFor = id; say(w.es); }
}

/* a pronoun for reading a form aloud ("él" for the third person) */
const SPOKEN_PRONOUN = ['yo', 'tú', 'él', 'nosotros', 'vosotros', 'ellos'];
function spokenForm(tense, p, form) {
  return tense === 'impA' || tense === 'impN' ? form : `${SPOKEN_PRONOUN[p]} ${form}`;
}
function renderTenseCard(root, id, boxTag, bx) {
  const l = L1() || 'en';
  const { unit: u, verb } = parseCard(id);
  if (!u) { S.i++; renderReview(); return; }
  const p = personFor(S.i, u.tense);
  const cells = conjugate(verb, u.tense);
  const answer = cells[p];
  const persons = TENSE_PERSONS(u.tense);
  const hints = (u.tense === 'impA' || u.tense === 'impN' ? IMP_PERSON_HINT : PERSON_HINT)[l] || [];
  const w = VERB_WORD.get(verb);
  const typeMode = SEC().settings.answerMode === 'type';
  const front = `
    <div class="tense-chip" dir="ltr">${esc(u.name.es)}</div>
    <div class="word lat" lang="es">${esc(verb)}</div>
    ${w ? `<div class="small" lang="${l}" dir="auto">${rich(gloss(w))}</div>` : ''}
    <div class="person"><b dir="ltr">${esc(persons[p])}</b>${hints[p] ? `<span lang="${l}">${rich(hints[p])}</span>` : ''}</div>
    ${typeMode ? '' : `<div class="tap">${esc(I.t('tapToFlip'))}</div>`}`;
  let result = '';
  if (S.typed) {
    const t = S.typed;
    result = t.res === 'ok' ? `<div class="res ok">${label('resOk')}</div>`
      : t.res === 'accent' ? `<div class="res warn" lang="${l}">${esc(I.t('resAccent'))} <s dir="ltr">${esc(t.val)}</s></div>`
        : `<div class="res bad" lang="${l}">${esc(I.t('resWrong', { x: '' }))}<s dir="ltr">${esc(t.val || '—')}</s></div>`;
  }
  const back = `
    <div class="tense-chip" dir="ltr">${esc(u.name.es)}</div>
    <div class="answer lat" lang="es">${esc(answer[0])}</div>
    ${answer.length > 1 ? `<div class="small" dir="ltr">${esc(I.es('alsoOk', { x: answer.slice(1).join(' / ') }))}</div>` : ''}
    ${result}
    <button class="speak" type="button" data-speak aria-label="${esc(I.es('listen'))}">${ICON.speak}</button>
    ${paradigmHTML(verb, u.tense, p)}`;
  root.innerHTML = reviewShell(id, boxTag, bx, u.lv, front, back);
  const speakText = spokenForm(u.tense, p, answer[0]);
  wireCard(() => say(speakText), typeMode);
  if (typeMode && !S.flipped) {
    $('#rv-actions').innerHTML = `
      <div class="col-input"><input id="conj-ans" class="lat" lang="es" dir="ltr" autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false" placeholder="${esc(I.t('typePh'))}" aria-label="${esc(I.t('typePh'))}">
      <button type="button" class="btn btn-primary" id="conj-check">${label('check')}</button></div>
      <button type="button" class="btn btn-ghost btn-small reveal" id="rv-reveal" style="width:100%">${label('showAnswer')}</button>`;
    const input = $('#conj-ans');
    const check = () => {
      const val = input.value.trim();
      const got = normAnswer(val), forms = answer.map(normAnswer);
      const res = forms.includes(got) ? 'ok' : forms.map(fold).includes(fold(got)) && got ? 'accent' : 'wrong';
      S.typed = { val, res };
      flip();
    };
    $('#conj-check').onclick = check;
    input.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); check(); } });
    $('#rv-reveal').onclick = () => { S.typed = null; flip(); };
    setTimeout(() => input.focus({ preventScroll: true }), 50);
  }
  if (SEC().settings.autoSpeak && S.flipped && S.spokeFor !== id) { S.spokeFor = id; say(speakText); }
}

/* a phrase card: meaning in the learner's language, the phrase with a gap to fill */
const exampleHTML = ex => esc(ex).replace(/\{([^}]+)\}/, '<mark>$1</mark>');
function phraseGapHTML(phrase, reveal) {
  const m = phrase.match(/^(.*?)\[([^\]]+)\](.*)$/);
  if (!m) return esc(phrase);
  return `${esc(m[1])}${reveal ? `<mark>${esc(m[2])}</mark>` : `<span class="gap">${' '.repeat(Math.max(4, m[2].length + 2))}</span>`}${esc(m[3])}`;
}
function renderPhraseCard(root, id, boxTag, bx) {
  const l = L1() || 'en';
  const x = PHRASES.get(id);
  if (!x) { S.i++; renderReview(); return; }
  const typeMode = SEC().settings.answerMode === 'type';
  const note = x.notes && x.notes[l] ? `<div class="fnote" lang="${l}">${rich(x.notes[l])}</div>` : '';
  const front = `
    <div class="gloss" lang="${l}" dir="auto">${rich(x[l])}</div>
    <div class="col-chunk lat" lang="es" dir="ltr">${phraseGapHTML(x.phrase, false)}</div>
    ${typeMode ? '' : `<div class="tap">${esc(I.t('tapToFlip'))}</div>`}`;
  let result = '';
  if (S.typed) {
    const t = S.typed;
    result = t.res === 'ok' ? `<div class="res ok">${label('resOk')}</div>`
      : t.res === 'accent' ? `<div class="res warn" lang="${l}">${esc(I.t('resAccent'))} <s dir="ltr">${esc(t.val)}</s></div>`
        : `<div class="res bad" lang="${l}">${esc(I.t('resWrong', { x: '' }))}<s dir="ltr">${esc(t.val || '—')}</s></div>`;
  }
  const back = `
    <button class="speak" type="button" data-speak aria-label="${esc(I.es('listen'))}">${ICON.speak}</button>
    <div class="col-chunk lat" lang="es" dir="ltr">${phraseGapHTML(x.phrase, true)}</div>
    <div class="small" lang="${l}">${rich(x[l])}</div>
    ${result}
    <div class="col-sent lat" lang="es" dir="ltr">${exampleHTML(x.example)}</div>
    <div class="col-tr" lang="${l}">${rich(x.ex[l])}</div>
    ${note}`;
  root.innerHTML = reviewShell(id, boxTag, bx, x.lv, front, back);
  const speakText = examplePlain(x.example);
  wireCard(() => say(speakText), typeMode);
  if (typeMode && !S.flipped) {
    $('#rv-actions').innerHTML = `
      <div class="col-input"><input id="conj-ans" class="lat" lang="es" dir="ltr" autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false" placeholder="${esc(I.t('gapPh'))}" aria-label="${esc(I.t('gapPh'))}">
      <button type="button" class="btn btn-primary" id="conj-check">${label('check')}</button></div>
      <button type="button" class="btn btn-ghost btn-small reveal" id="rv-reveal" style="width:100%">${label('showAnswer')}</button>`;
    const input = $('#conj-ans'), want = normAnswer(phraseGap(x.phrase));
    const check = () => {
      const val = input.value.trim(), got = normAnswer(val);
      S.typed = { val, res: got === want ? 'ok' : got && fold(got) === fold(want) ? 'accent' : 'wrong' };
      flip();
    };
    $('#conj-check').onclick = check;
    input.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); check(); } });
    $('#rv-reveal').onclick = () => { S.typed = null; flip(); };
    setTimeout(() => input.focus({ preventScroll: true }), 50);
  }
  if (SEC().settings.autoSpeak && S.flipped && S.spokeFor !== id) { S.spokeFor = id; say(speakText); }
}

function wireCard(speakFn, typeMode = false) {
  const root = $('#review-inner');
  if (!typeMode || S.flipped) {
    const actions = $('#rv-actions');
    if (!S.flipped) { actions.innerHTML = `<button class="btn btn-primary reveal" id="rv-reveal">${label('showAnswer')}</button>`; $('#rv-reveal').onclick = flip; }
    else { actions.innerHTML = answersHTML(); wireAnswers(); }
  }
  const ff = root.querySelector('.face.front');
  if (!typeMode) {
    ff.addEventListener('click', e => { if (!e.target.closest('[data-speak]')) flip(); });
    ff.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); flip(); } });
  }
  root.querySelectorAll('[data-speak]').forEach(btn => btn.addEventListener('click', e => { e.stopPropagation(); speakFn(); }));
  root._speak = speakFn;
}
function answersHTML() {
  return `<div class="answers"><button class="btn btn-bad" id="rv-no">${label('didntKnow')}</button><button class="btn btn-good" id="rv-yes">${label('knew')}</button></div>`;
}
function wireAnswers() { $('#rv-yes').onclick = () => answer(true); $('#rv-no').onclick = () => answer(false); }
function flip() {
  if (!S || S.flipped) return;
  S.flipped = true;
  if (section === 'tenses' || section === 'phrases') {   // re-render to show the typing result on the back
    renderReview();
    $('#flash')?.classList.remove('flipped');
    requestAnimationFrame(() => $('#flash')?.classList.add('flipped'));
    const sug = S.typed ? (S.typed.res === 'ok' ? '#rv-yes' : '#rv-no') : '#rv-yes';
    $(sug)?.classList.add('suggest'); $(sug)?.focus({ preventScroll: true });
    return;
  }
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
  const v = SEC(), id = S.queue[S.i], t = today(), first = !S.firstSeen.has(id);
  S.undo.push({ id, prog: clone(v.prog[id]), newLog: v.newLog[t] || 0, day: clone(v.days[t] || { r: 0, ok: 0 }), i: S.i, qlen: S.queue.length, correct: S.correct, wrong: S.wrong, first, retryHad: S.retry.has(id), person: S.persons[S.i] });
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
  S.i++; S.flipped = false; S.spokeFor = null; S.typed = null;
  renderReview();
}
function undo() {
  if (!S || !S.undo.length) return;
  const u = S.undo.pop(), v = SEC(), t = today();
  if (u.prog === undefined) delete v.prog[u.id]; else v.prog[u.id] = u.prog;
  v.newLog[t] = u.newLog; v.days[t] = u.day;
  S.queue.length = u.qlen; S.i = u.i; S.correct = u.correct; S.wrong = u.wrong;
  S.persons.length = u.i; S.persons[u.i] = u.person;
  if (u.first) S.firstSeen.delete(u.id);
  if (!u.retryHad) S.retry.delete(u.id);
  S.flipped = true; S.spokeFor = u.id; S.typed = null;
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
  if (!deckKey) { showScreen(section === 'tenses' ? 'units' : 'levels'); return; }
  document.querySelectorAll('[data-back-levels]').forEach(b => { b.innerHTML = ICON.back + label(section === 'tenses' ? 'secTenses' : 'levels'); });
  const ids = idsFor(deckKey), sm = summarize(deckKey), l = L1() || 'en';
  $('#h-cards').innerHTML = `<span dir="ltr">${esc(deckTitle())}</span>`;
  $('#cards-total').innerHTML = `<span dir="ltr">${esc(section === 'tenses' ? I.es('verbCount', { n: ids.length, verbs: ids.length }) : section === 'phrases' ? I.es('phraseCount', { n: ids.length, phrases: ids.length }) : I.es('wordCount', { n: ids.length }))}</span>`;
  $('#search').placeholder = I.t('searchPh');
  $('#search').setAttribute('lang', l);
  const chipDefs = [['all', I.es('fAll'), ids.length], ['0', I.es('fNew'), sm.counts[0]]]
    .concat([1, 2, 3, 4, 5].map(b => [String(b), I.es('box', { n: b }), sm.counts[b]]))
    .concat([['6', I.es('mastered'), sm.counts[MASTERED]]]);
  $('#chips').innerHTML = chipDefs.map(([k, name, n]) => `<button type="button" class="chip" dir="ltr" data-f="${k}" aria-pressed="${filter === k}">${esc(name)} (${n})</button>`).join('');
  $('#chips').querySelectorAll('.chip').forEach(b => b.onclick = () => { filter = b.dataset.f; renderCards(); });
  const q = $('#search').value.trim(), qEs = fold(q), qL = normFa(q);
  const coll = new Intl.Collator('es', { sensitivity: 'base' });
  // one row per card: a word, or a verb in this tense
  let rows = ids.map(id => {
    if (section === 'tenses') { const { verb } = parseCard(id); return { id, es: verb, w: VERB_WORD.get(verb) }; }
    if (section === 'phrases') { const x = PHRASES.get(id); return x ? { id, es: phrasePlain(x.phrase), w: x } : null; }
    const w = WORDS.get(id); return w ? { id, es: w.es, w } : null;
  }).filter(Boolean);
  if (filter !== 'all') rows = rows.filter(r => boxOf(r.id) === +filter);
  rows = rows.filter(r => !q || fold(r.es).includes(qEs) || normFa(gloss(r.w)).includes(qL)).sort((a, b) => coll.compare(bare(a.es), bare(b.es)));
  $('#list-count').innerHTML = q || filter !== 'all' ? `<span dir="ltr">${esc(I.es('results', { n: rows.length, results: rows.length }))}</span>` : '';
  if (!rows.length) { $('#list').innerHTML = `<div class="empty" lang="${l}">${esc(I.t(q ? 'nothingFound' : 'emptyBox'))}</div>`; return; }
  const shown = rows.slice(0, LIMIT);
  $('#list').innerHTML = shown.map(r => {
    const b = boxOf(r.id);
    const badge = b === 0 ? '<span class="badge new">·</span>' : b === MASTERED ? '<span class="badge mastered">✓</span>' : `<span class="badge" style="--bx:${BOX_COLORS[b]}">${b}</span>`;
    return `<button type="button" class="item" data-id="${esc(r.id)}"><span class="t"><span class="lat" lang="es">${esc(r.es)}</span><span class="f" lang="${l}" dir="auto">${rich(gloss(r.w))}</span></span>${section !== 'tenses' && deckKey === 'MIX' ? `<span class="badge lv">${r.w.lv}</span>` : ''}${badge}</button>`;
  }).join('') + (rows.length > LIMIT ? `<div class="list-more" lang="${l}">${esc(I.t('moreItems', { n: rows.length - LIMIT }))}</div>` : '');
  $('#list').querySelectorAll('.item').forEach(b => b.onclick = () => (section === 'tenses' ? openVerb(b.dataset.id) : section === 'phrases' ? openPhrase(b.dataset.id) : openWord(b.dataset.id)));
}
$('#search').addEventListener('input', renderCards);

function statusText(p) { return !p || p.b === 0 ? I.t('stNew') : p.b === MASTERED ? I.t('stMastered') : I.t('stBox', { n: p.b }); }
function openWord(id) {
  const w = WORDS.get(id), l = L1() || 'en', p = V().prog[id];
  const sheet = openSheet(`
    <div class="word-view">
      <button class="speak-inline" type="button" id="w-speak" aria-label="${esc(I.es('listen'))}">${ICON.speak}</button>
      <div style="flex:1;min-width:0">
        <div class="lat big" lang="es">${esc(w.es)}</div>
        <div class="wipa ipa">${esc(ipa(w.es))}</div>
        <div class="wl1" lang="${l}" dir="auto">${rich(gloss(w))}</div>
        <div class="wpos" lang="${l}">${esc(posName(w))} · ${esc(w.lv)}</div>
        ${noteOf(w) ? `<div class="wnote" lang="${l}" dir="auto">${rich(noteOf(w))}</div>` : ''}
      </div>
    </div>
    <p class="prose" lang="${l}">${esc(statusText(p))}</p>
    <button type="button" class="btn btn-ghost" id="w-close" style="width:100%">${label('close')}</button>`);
  sheet.querySelector('#w-speak').onclick = () => say(w.es);
  sheet.querySelector('#w-close').onclick = closeSheet;
}
function openPhrase(id) {
  const x = PHRASES.get(id), l = L1() || 'en', p = SEC().prog[id];
  const sheet = openSheet(`
    <div class="word-view">
      <button class="speak-inline" type="button" id="w-speak" aria-label="${esc(I.es('listen'))}">${ICON.speak}</button>
      <div style="flex:1;min-width:0">
        <div class="lat big" lang="es" dir="ltr">${phraseGapHTML(x.phrase, true)}</div>
        <div class="wl1" lang="${l}">${rich(x[l])}</div>
        <div class="wex lat" lang="es" dir="ltr">${exampleHTML(x.example)}</div>
        <div class="wpos" lang="${l}">${rich(x.ex[l])}</div>
        ${x.notes && x.notes[l] ? `<div class="wnote" lang="${l}">${rich(x.notes[l])}</div>` : ''}
      </div>
    </div>
    <p class="prose" lang="${l}">${esc(statusText(p))}</p>
    <button type="button" class="btn btn-ghost" id="w-close" style="width:100%">${label('close')}</button>`);
  sheet.querySelector('#w-speak').onclick = () => say(examplePlain(x.example));
  sheet.querySelector('#w-close').onclick = closeSheet;
}
function openVerb(id) {
  const { unit: u, verb } = parseCard(id), l = L1() || 'en', w = VERB_WORD.get(verb), p = SEC().prog[id];
  const cells = conjugate(verb, u.tense);
  const sheet = openSheet(`
    <div class="word-view">
      <button class="speak-inline" type="button" id="w-speak" aria-label="${esc(I.es('listen'))}">${ICON.speak}</button>
      <div style="flex:1;min-width:0">
        <div class="lat big" lang="es">${esc(verb)}</div>
        ${w ? `<div class="wl1" lang="${l}" dir="auto">${rich(gloss(w))}</div>` : ''}
        <div class="wpos" dir="ltr">${esc(u.name.es)}</div>
      </div>
    </div>
    ${paradigmHTML(verb, u.tense)}
    <p class="prose" lang="${l}">${esc(statusText(p))}</p>
    <button type="button" class="btn btn-ghost" id="w-close" style="width:100%">${label('close')}</button>`);
  sheet.querySelector('#w-speak').onclick = () => say(cells.map((c, i) => spokenForm(u.tense, i, c[0])).join(', '));
  sheet.querySelector('#w-close').onclick = closeSheet;
}

/* ---------------------------------------------------------------- settings */
function stepper(id, value) {
  return `<div class="stepper"><button type="button" id="${id}-minus" aria-label="−">−</button><output>${value}</output><button type="button" id="${id}-plus" aria-label="+">+</button></div>`;
}
function wireStepper(id, obj) {
  const step = delta => {
    let idx = NP_STEPS.findIndex(v => v >= obj.newPerDay); if (idx < 0) idx = NP_STEPS.length - 1;
    if (NP_STEPS[idx] !== obj.newPerDay && delta < 0) idx++;
    idx = Math.min(NP_STEPS.length - 1, Math.max(0, idx + delta));
    obj.newPerDay = NP_STEPS[idx]; save(); renderSettings();
  };
  $(`#${id}-minus`).onclick = () => step(-1);
  $(`#${id}-plus`).onclick = () => step(1);
}
function renderSettings() {
  $('#settings-back').innerHTML = ICON.back + label(settingsReturn === 'deck' ? 'back' : 'home');
  $('#h-settings').innerHTML = label('settings');
  const st = V().settings, ts = profile.tenses.settings, ps = profile.phrases.settings, l = L1() || 'en', info = L1_INFO[l];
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
        ${stepper('np', st.newPerDay)}
      </div>
      <div class="row">
        <div class="lbl">${label('sAutoSpeak')}<small lang="${l}">${esc(I.t('sAutoHelp'))}</small></div>
        <label class="switch"><input type="checkbox" id="auto-speak" ${st.autoSpeak ? 'checked' : ''} aria-label="${esc(I.es('sAutoSpeak'))}"><span></span></label>
      </div>
      <div class="row">
        <div class="lbl">${label('sIpa')}<small lang="${l}">${esc(I.t('sIpaHelp'))} <span class="ipa">${esc(ipa('el cielo'))}</span></small></div>
        <label class="switch"><input type="checkbox" id="show-ipa" ${profile.showIpa ? 'checked' : ''} aria-label="${esc(I.es('sIpa'))}"><span></span></label>
      </div>
    </div>

    <div class="group">
      <h3>${label('secPhrases')}</h3>
      <div class="row"><div class="lbl">${label('sAnswerMode')}<small lang="${l}">${esc(I.t('sAnswerHelp'))}</small>
        <div class="seg" id="pmode-seg" role="group" style="margin-top:8px">
          <button type="button" data-mode="type">${label('modeType')}</button>
          <button type="button" data-mode="reveal">${label('showAnswer')}</button>
        </div></div></div>
      <div class="row">
        <div class="lbl">${label('sCardsPerDay')}<small lang="${l}">${esc(I.t('sPhrasesHelp'))}</small></div>
        ${stepper('pp', ps.newPerDay)}
      </div>
      <div class="row">
        <div class="lbl">${label('sAutoSpeak')}<small lang="${l}">${esc(I.t('sAutoHelp'))}</small></div>
        <label class="switch"><input type="checkbox" id="p-auto-speak" ${ps.autoSpeak ? 'checked' : ''} aria-label="${esc(I.es('sAutoSpeak'))}"><span></span></label>
      </div>
    </div>

    <div class="group">
      <h3>${label('secTenses')}</h3>
      <div class="row"><div class="lbl">${label('sAnswerMode')}<small lang="${l}">${esc(I.t('sAnswerHelp'))}</small>
        <div class="seg" id="mode-seg" role="group" style="margin-top:8px">
          <button type="button" data-mode="type">${label('modeType')}</button>
          <button type="button" data-mode="reveal">${label('showAnswer')}</button>
        </div></div></div>
      <div class="row">
        <div class="lbl">${label('sCardsPerDay')}<small lang="${l}">${esc(I.t('sCardsHelp'))}</small></div>
        ${stepper('tp', ts.newPerDay)}
      </div>
      <div class="row">
        <div class="lbl">${label('sAutoSpeak')}<small lang="${l}">${esc(I.t('sAutoHelp'))}</small></div>
        <label class="switch"><input type="checkbox" id="t-auto-speak" ${ts.autoSpeak ? 'checked' : ''} aria-label="${esc(I.es('sAutoSpeak'))}"><span></span></label>
      </div>
    </div>

    <div class="group">
      <h3>${label('sVoice')}</h3>
      <div class="row"><div class="lbl">
        ${voices.length > 1 ? `<select class="select" id="voice-sel">${voices.map(v => `<option value="${esc(v.voiceURI)}" ${sel && sel.voiceURI === v.voiceURI ? 'selected' : ''}>${esc(v.name)}</option>`).join('')}</select>` : sel ? `<small dir="ltr">${esc(sel.name)}</small>` : ''}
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
      <div class="btn-row" style="padding:10px 0 14px;flex-direction:column">
        <button class="btn btn-danger btn-small" id="reset-vocab" type="button">${label('resetBtn')}</button>
        <button class="btn btn-danger btn-small" id="reset-phrases" type="button">${label('resetPhrasesBtn')}</button>
        <button class="btn btn-danger btn-small" id="reset-tenses" type="button">${label('resetTensesBtn')}</button>
      </div>
    </div>
    <p class="prose" style="text-align:center">${esc(I.es('version'))} ${APP_VERSION}</p>`;

  const root = $('#settings-root');
  root.querySelectorAll('#dir-seg button').forEach(b => {
    b.setAttribute('aria-pressed', b.dataset.dir === st.direction);
    b.onclick = () => { st.direction = b.dataset.dir; save(); renderSettings(); };
  });
  root.querySelectorAll('#pmode-seg button').forEach(b => {
    b.setAttribute('aria-pressed', b.dataset.mode === ps.answerMode);
    b.onclick = () => { ps.answerMode = b.dataset.mode; save(); renderSettings(); };
  });
  wireStepper('pp', ps);
  $('#p-auto-speak').onchange = e => { ps.autoSpeak = e.target.checked; save(); };
  root.querySelectorAll('#mode-seg button').forEach(b => {
    b.setAttribute('aria-pressed', b.dataset.mode === ts.answerMode);
    b.onclick = () => { ts.answerMode = b.dataset.mode; save(); renderSettings(); };
  });
  wireStepper('np', st);
  wireStepper('tp', ts);
  $('#auto-speak').onchange = e => { st.autoSpeak = e.target.checked; save(); };
  $('#t-auto-speak').onchange = e => { ts.autoSpeak = e.target.checked; save(); };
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
  $('#reset-phrases').onclick = () => {
    if (!confirm(I.t('resetPhrasesConfirm', { name: USERS[user].name }))) return;
    profile.phrases = { ...freshProfile().phrases, settings: profile.phrases.settings };
    save(); toast(I.t('resetDone')); render();
  };
  $('#reset-tenses').onclick = () => {
    if (!confirm(I.t('resetTensesConfirm', { name: USERS[user].name }))) return;
    profile.tenses = { ...freshProfile().tenses, settings: profile.tenses.settings };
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
