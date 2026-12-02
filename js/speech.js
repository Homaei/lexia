/* Text to speech with a Spain Spanish (es-ES) voice only.
   If the device has no es-ES voice we do not fall back to another Spanish voice:
   the point of the app is Castilian pronunciation, so silence is better than a
   Latin American accent. */

let voices = [];
const listeners = new Set();

const norm = lang => String(lang || '').replace('_', '-').toLowerCase();
export const supported = () => typeof window !== 'undefined' && 'speechSynthesis' in window;

function load() {
  if (!supported()) return;
  voices = speechSynthesis.getVoices();
  listeners.forEach(fn => fn());
}
if (supported()) {
  load();
  speechSynthesis.addEventListener?.('voiceschanged', load);
}

export const onVoicesChanged = fn => { listeners.add(fn); return () => listeners.delete(fn); };

/* es-ES voices, local ones first (they work offline) */
export function castilianVoices() {
  return voices.filter(v => norm(v.lang) === 'es-es').sort((a, b) => (b.localService === true) - (a.localService === true));
}

export function pickVoice(preferredURI) {
  const list = castilianVoices();
  return list.find(v => v.voiceURI === preferredURI) || list[0] || null;
}

/* returns 'ok' | 'novoice' | 'unsupported' */
export function speak(text, { voiceURI, rate = 0.9 } = {}) {
  if (!supported()) return 'unsupported';
  const v = pickVoice(voiceURI);
  if (!v) return 'novoice';
  speechSynthesis.cancel();
  const clean = String(text).replace(/^el\/la /, 'el ').replace(/[¿¡]/g, '');
  const u = new SpeechSynthesisUtterance(clean);
  u.voice = v;
  u.lang = 'es-ES';
  u.rate = rate;
  speechSynthesis.speak(u);
  return 'ok';
}

export function stop() { if (supported()) speechSynthesis.cancel(); }
