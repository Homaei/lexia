/* Spanish verb conjugation, Castilian (with vosotros), RAE 2010 spelling
   (monosyllables such as rio, crie, hui have no written accent).

   conjugate(infinitive, tense) returns six cells (one per person) or five for
   the imperatives. Each cell is an array of accepted answers; the first one is
   the form shown. Reflexive verbs (levantarse) include their pronoun.

   Tenses: pres, pret (indefinido), impf, fut, cond, subj (presente de subjuntivo),
   impA (imperativo afirmativo), impN (imperativo negativo), perf (pretérito perfecto),
   plus (pluscuamperfecto), irA (ir a + infinitivo), prog (estar + gerundio). */

export const PERSONS = ['yo', 'tú', 'él / ella / usted', 'nosotros / nosotras', 'vosotros / vosotras', 'ellos / ellas / ustedes'];
export const IMP_PERSONS = ['tú', 'usted', 'nosotros / nosotras', 'vosotros / vosotras', 'ustedes'];
const REFL = ['me', 'te', 'se', 'nos', 'os', 'se'];
const IMP_REFL = ['te', 'se', 'nos', 'os', 'se'];
const IMP_FROM_SUBJ = [null, 2, 3, null, 5];          // usted, nosotros, ustedes come from the subjunctive

/* ---------------------------------------------------------------- irregular data */
const STEM_CHANGE = {};
const add = (kind, list) => list.split(' ').forEach(v => { STEM_CHANGE[v] = kind; });
add('ie', 'pensar empezar comenzar entender perder sentir cerrar encerrar despertar recomendar preferir sentar divertir defender mentir convertir confesar encender calentar apretar enterrar temblar hervir negar gobernar tender atender regar requerir querer tropezar tener venir');
add('ue', 'poder volver dormir contar encontrar recordar costar morir soñar probar aprobar comprobar mostrar demostrar acordar acostar devolver envolver resolver llover doler soler almorzar colgar rogar sonar volar cocer moler remover promover apostar');
add('i', 'pedir repetir servir seguir conseguir perseguir vestir elegir corregir despedir impedir medir competir concebir rendir decir predecir');
add('u', 'jugar');
add('ie_i', 'adquirir');                              // adquiero: i -> ie

/* first person singular of the present, when it is irregular */
const YO = {
  ser: 'soy', estar: 'estoy', ir: 'voy', haber: 'he', dar: 'doy', ver: 'veo', saber: 'sé', caber: 'quepo',
  hacer: 'hago', poner: 'pongo', salir: 'salgo', valer: 'valgo', traer: 'traigo', caer: 'caigo', tener: 'tengo',
  venir: 'vengo', decir: 'digo', oír: 'oigo', oler: 'huelo', predecir: 'predigo',
};
const PRES_FULL = {
  ser: ['soy', 'eres', 'es', 'somos', 'sois', 'son'],
  estar: ['estoy', 'estás', 'está', 'estamos', 'estáis', 'están'],
  ir: ['voy', 'vas', 'va', 'vamos', 'vais', 'van'],
  haber: ['he', 'has', 'ha', 'hemos', 'habéis', 'han'],
  dar: ['doy', 'das', 'da', 'damos', 'dais', 'dan'],
  ver: ['veo', 'ves', 've', 'vemos', 'veis', 'ven'],
  oír: ['oigo', 'oyes', 'oye', 'oímos', 'oís', 'oyen'],
  oler: ['huelo', 'hueles', 'huele', 'olemos', 'oléis', 'huelen'],
  reír: ['río', 'ríes', 'ríe', 'reímos', 'reís', 'ríen'],
  sonreír: ['sonrío', 'sonríes', 'sonríe', 'sonreímos', 'sonreís', 'sonríen'],
  freír: ['frío', 'fríes', 'fríe', 'freímos', 'freís', 'fríen'],
  prever: ['preveo', 'prevés', 'prevé', 'prevemos', 'prevéis', 'prevén'],
};
/* strong preterites: stem + -e -iste -o -imos -isteis -ieron (-eron after j) */
const PRET_STRONG = {
  estar: 'estuv', tener: 'tuv', andar: 'anduv', poder: 'pud', poner: 'pus', saber: 'sup', caber: 'cup',
  querer: 'quis', venir: 'vin', decir: 'dij', traer: 'traj', hacer: 'hic', haber: 'hub', predecir: 'predij',
};
const PRET_FULL = {
  ser: ['fui', 'fuiste', 'fue', 'fuimos', 'fuisteis', 'fueron'],
  ir: ['fui', 'fuiste', 'fue', 'fuimos', 'fuisteis', 'fueron'],
  dar: ['di', 'diste', 'dio', 'dimos', 'disteis', 'dieron'],
  ver: ['vi', 'viste', 'vio', 'vimos', 'visteis', 'vieron'],
  prever: ['preví', 'previste', 'previó', 'previmos', 'previsteis', 'previeron'],
  reír: ['reí', 'reíste', 'rio', 'reímos', 'reísteis', 'rieron'],
  sonreír: ['sonreí', 'sonreíste', 'sonrió', 'sonreímos', 'sonreísteis', 'sonrieron'],
  freír: ['freí', 'freíste', 'frio', 'freímos', 'freísteis', 'frieron'],
};
const IMPF_FULL = {
  ser: ['era', 'eras', 'era', 'éramos', 'erais', 'eran'],
  ir: ['iba', 'ibas', 'iba', 'íbamos', 'ibais', 'iban'],
  ver: ['veía', 'veías', 'veía', 'veíamos', 'veíais', 'veían'],
  prever: ['preveía', 'preveías', 'preveía', 'preveíamos', 'preveíais', 'preveían'],
};
const FUT_STEM = {
  tener: 'tendr', poner: 'pondr', salir: 'saldr', venir: 'vendr', valer: 'valdr', poder: 'podr', saber: 'sabr',
  caber: 'cabr', haber: 'habr', querer: 'querr', hacer: 'har', decir: 'dir', predecir: ['predir', 'predecir'],
};
const SUBJ_FULL = {
  ser: ['sea', 'seas', 'sea', 'seamos', 'seáis', 'sean'],
  estar: ['esté', 'estés', 'esté', 'estemos', 'estéis', 'estén'],
  ir: ['vaya', 'vayas', 'vaya', 'vayamos', 'vayáis', 'vayan'],
  saber: ['sepa', 'sepas', 'sepa', 'sepamos', 'sepáis', 'sepan'],
  haber: ['haya', 'hayas', 'haya', 'hayamos', 'hayáis', 'hayan'],
  dar: ['dé', 'des', 'dé', 'demos', 'deis', 'den'],
  reír: ['ría', 'rías', 'ría', 'riamos', 'riais', 'rían'],
  sonreír: ['sonría', 'sonrías', 'sonría', 'sonriamos', 'sonriáis', 'sonrían'],
  freír: ['fría', 'frías', 'fría', 'friamos', 'friais', 'frían'],
  oler: ['huela', 'huelas', 'huela', 'olamos', 'oláis', 'huelan'],
};
const TU_IMP = {
  decir: 'di', hacer: 'haz', ir: 've', poner: 'pon', salir: 'sal', ser: 'sé', tener: 'ten', venir: 'ven',
  predecir: 'predice', prever: 'prevé',
};
const PART = {
  abrir: 'abierto', cubrir: 'cubierto', descubrir: 'descubierto', decir: 'dicho', predecir: 'predicho',
  escribir: 'escrito', describir: 'descrito', inscribir: 'inscrito', hacer: 'hecho', morir: 'muerto',
  poner: 'puesto', resolver: 'resuelto', romper: 'roto', ver: 'visto', prever: 'previsto', volver: 'vuelto',
  devolver: 'devuelto', envolver: 'envuelto', freír: ['frito', 'freído'], imprimir: ['impreso', 'imprimido'],
};
const GER = { ir: 'yendo', poder: 'pudiendo', reír: 'riendo', sonreír: 'sonriendo', freír: 'friendo' };
/* stems that carry a written accent where the stress falls on them (envío, continúo, prohíbo, aíslo) */
const ACC_STEM = {
  enviar: 'enví', confiar: 'confí', desconfiar: 'desconfí', ampliar: 'amplí', enfriar: 'enfrí', vaciar: 'vací',
  criar: 'crí', continuar: 'continú', prohibir: 'prohíb', aislar: 'aísl',
};
/* derived verbs conjugate like their base */
const DERIVED = {
  obtener: ['ob', 'tener'], contener: ['con', 'tener'], mantener: ['man', 'tener'], detener: ['de', 'tener'],
  proponer: ['pro', 'poner'], suponer: ['su', 'poner'], imponer: ['im', 'poner'], exponer: ['ex', 'poner'],
  componer: ['com', 'poner'], atraer: ['a', 'traer'], extraer: ['ex', 'traer'], provenir: ['pro', 'venir'],
};
const DUCIR = /ducir$/;
const NO_ZC = new Set(['hacer', 'decir', 'cocer', 'mecer', 'predecir']);   // c -> z, never zc

/* ---------------------------------------------------------------- helpers */
const ACC = { a: 'á', e: 'é', i: 'í', o: 'ó', u: 'ú' };
const UNACC = { á: 'a', é: 'e', í: 'i', ó: 'o', ú: 'u' };
const isV = c => !!c && 'aeiouáéíóúü'.includes(c);
const strongV = c => !!c && 'aeoáéóíú'.includes(c);           // accented weak vowels behave as strong (hiatus)

/* vowel nuclei of a written word: [{start, end}] */
function nuclei(w) {
  const out = [];
  for (let i = 0; i < w.length; i++) {
    let c = w[i];
    if (c === 'u' && (w[i - 1] === 'q' || (w[i - 1] === 'g' && 'eiéí'.includes(w[i + 1] || '')))) continue;   // silent u
    if (c === 'y' && i === w.length - 1 && i > 0) c = 'i';
    if (!isV(c)) continue;
    const last = out[out.length - 1];
    const prevPos = last ? last.end : -2;
    let joined = false;
    if (last && (prevPos === i - 1 || (prevPos === i - 2 && w[i - 1] === 'h'))) {
      const a = w[prevPos], b = c;
      const weakPair = 'iuü'.includes(UNACC[a] || a) && 'iuü'.includes(UNACC[b] || b);
      if (weakPair) joined = true;                                // ui, iu: always a diphthong in writing
      else if (!(strongV(a) && strongV(b))) joined = true;        // strong + unaccented weak
    }
    if (joined) last.end = i; else out.push({ start: i, end: i });
  }
  return out;
}
const DIACRITIC = new Set(['sé', 'dé', 'té', 'más', 'él', 'tú', 'mí', 'sí']);
/* RAE 2010: monosyllables take no written accent (crie, rio, hui, criais) */
function tidy(w) {
  if (DIACRITIC.has(w) || !/[áéíóú]/.test(w)) return w;
  return nuclei(w).length === 1 ? w.replace(/[áéíóú]/g, c => UNACC[c]) : w;
}
/* index of the stressed vowel letter */
function stressedVowel(w) {
  const acc = w.search(/[áéíóú]/);
  if (acc >= 0) return acc;
  const ns = nuclei(w);
  if (!ns.length) return -1;
  const last = w[w.length - 1];
  const n = ns.length === 1 ? ns[0] : /[aeiouns]/.test(last) ? ns[ns.length - 2] : ns[ns.length - 1];
  for (let i = n.start; i <= n.end; i++) if ('aeo'.includes(w[i])) return i;
  return n.end;                                                    // ui / iu: the second vowel
}
/* add enclitic pronouns and write the accent the result needs:
   levanta + te = levántate, levantad - d + os = levantaos, vestid - d + os = vestíos,
   levantemos - s + nos = levantémonos. The stress is taken from the full form. */
function enclitic(form, clitic, drop = 0) {
  const plain = form.replace(/[áéíóú]/g, c => UNACC[c]);
  const sv = stressedVowel(form);
  const word = plain.slice(0, plain.length - drop) + clitic;
  const ns = nuclei(word);
  const defaultN = /[aeiouns]/.test(word[word.length - 1]) ? ns[ns.length - 2] : ns[ns.length - 1];
  if (defaultN && sv >= defaultN.start && sv <= defaultN.end) {
    const nucleus = word.slice(defaultN.start, defaultN.end + 1);
    // inside the default nucleus the stress falls on a strong vowel; a stressed weak vowel needs the accent
    if ('aeo'.includes(word[sv]) || !/[aeo]/.test(nucleus)) return word;
  }
  return word.slice(0, sv) + ACC[word[sv]] + word.slice(sv + 1);
}

function analyse(inf) {
  const refl = /se$/.test(inf) && /(ar|er|ir|ír)se$/.test(inf);
  const base = refl ? inf.slice(0, -2) : inf;
  const end = base.slice(-2);
  const type = end === 'ír' ? 'ir' : end;
  const stem = base.slice(0, -2);
  return { inf, base, refl, type, stem };
}

function strongChange(stem, kind) {
  if (kind === 'ie_i') { const i = stem.lastIndexOf('i'); return stem.slice(0, i) + 'ie' + stem.slice(i + 1); }
  const target = kind === 'ue' ? 'o' : kind === 'u' ? 'u' : 'e';
  const i = stem.lastIndexOf(target);
  if (i < 0) return stem;
  const rep = kind === 'ie' ? 'ie' : kind === 'ue' ? 'ue' : kind === 'u' ? 'ue' : 'i';
  return stem.slice(0, i) + rep + stem.slice(i + 1);
}
function weakChange(stem, kind) {                                  // -ir verbs: sintió, durmió, pidió
  if (kind === 'ie_i') return stem;
  const target = kind === 'ue' ? 'o' : 'e';
  const i = stem.lastIndexOf(target);
  if (i < 0) return stem;
  return stem.slice(0, i) + (kind === 'ue' ? 'u' : 'i') + stem.slice(i + 1);
}

/* join a stem and an ending, applying spelling rules of the infinitive */
function join(v, stem, ending) {
  const e0 = ending[0];
  const front = 'eé'.includes(e0);
  const back = 'aoáó'.includes(e0);
  if (v.type === 'ar' && front) {
    if (stem.endsWith('gu') && v.base.endsWith('guar')) return stem.slice(0, -2) + 'gü' + ending;
    if (stem.endsWith('c')) return stem.slice(0, -1) + 'qu' + ending;
    if (stem.endsWith('g')) return stem.slice(0, -1) + 'gu' + ending;
    if (stem.endsWith('z')) return stem.slice(0, -1) + 'c' + ending;
  }
  if (v.type !== 'ar' && back) {
    if (stem.endsWith('g') && /g(er|ir)$/.test(v.base)) return stem.slice(0, -1) + 'j' + ending;
    if (stem.endsWith('gu') && v.base.endsWith('guir')) return stem.slice(0, -2) + 'g' + ending;
    if (stem.endsWith('c') && /c(er|ir)$/.test(v.base)) {
      const before = stem[stem.length - 2];
      return stem.slice(0, -1) + (isV(before) && !NO_ZC.has(v.base) ? 'zc' : 'z') + ending;   // conozco, venzo, cuezo
    }
  }
  return stem + ending;
}

const isUir = v => v.base.endsWith('uir') && !v.base.endsWith('guir');
const vowelStem = v => v.type !== 'ar' && /[aeo]$/.test(v.stem);  // leer, caer, oír

/* ---------------------------------------------------------------- simple tenses (no pronoun) */
function present(v) {
  if (PRES_FULL[v.base]) return PRES_FULL[v.base].slice();
  const end = { ar: ['o', 'as', 'a', 'amos', 'áis', 'an'], er: ['o', 'es', 'e', 'emos', 'éis', 'en'], ir: ['o', 'es', 'e', 'imos', 'ís', 'en'] }[v.type];
  const sc = STEM_CHANGE[v.base];
  return end.map((e, p) => {
    const boot = p !== 3 && p !== 4;
    let st = v.stem;
    if (boot && ACC_STEM[v.base]) st = ACC_STEM[v.base];
    else if (boot && sc) st = strongChange(v.stem, sc);
    if (boot && isUir(v)) st = v.stem + 'y';
    if (p === 0 && YO[v.base]) return YO[v.base];
    return tidy(join(v, st, e));
  });
}
function preterite(v) {
  if (PRET_FULL[v.base]) return PRET_FULL[v.base].slice();
  const strong = PRET_STRONG[v.base] || (DUCIR.test(v.base) ? v.stem.slice(0, -1) + 'j' : null);
  if (strong) {
    const j = strong.endsWith('j');
    const forms = ['e', 'iste', 'o', 'imos', 'isteis', j ? 'eron' : 'ieron'].map(e => strong + e);
    if (v.base === 'hacer') forms[2] = 'hizo';
    return forms;
  }
  const sc = STEM_CHANGE[v.base];
  if (v.type === 'ar') return ['é', 'aste', 'ó', 'amos', 'asteis', 'aron'].map(e => tidy(join(v, v.stem, e)));
  if (vowelStem(v)) return ['í', 'íste', 'yó', 'ímos', 'ísteis', 'yeron'].map(e => tidy(v.stem + e));
  if (isUir(v)) return ['í', 'iste', 'yó', 'imos', 'isteis', 'yeron'].map(e => tidy(v.stem + e));
  return ['í', 'iste', 'ió', 'imos', 'isteis', 'ieron'].map((e, p) => {
    const st = (p === 2 || p === 5) && v.type === 'ir' && sc ? weakChange(v.stem, sc) : v.stem;
    return tidy(st + e);
  });
}
function imperfect(v) {
  if (IMPF_FULL[v.base]) return IMPF_FULL[v.base].slice();
  const end = v.type === 'ar' ? ['aba', 'abas', 'aba', 'ábamos', 'abais', 'aban'] : ['ía', 'ías', 'ía', 'íamos', 'íais', 'ían'];
  return end.map(e => v.stem + e);
}
function futureStems(v) {
  const s = FUT_STEM[v.base];
  if (s) return Array.isArray(s) ? s : [s];
  return [v.base.replace(/ír$/, 'ir')];
}
const future = v => ['é', 'ás', 'á', 'emos', 'éis', 'án'].map(e => futureStems(v).map(s => s + e));
const conditional = v => ['ía', 'ías', 'ía', 'íamos', 'íais', 'ían'].map(e => futureStems(v).map(s => s + e));
function subjunctive(v) {
  if (SUBJ_FULL[v.base]) return SUBJ_FULL[v.base].slice();
  const yo = present(v)[0];
  const yoStem = yo.slice(0, -1);
  const end = v.type === 'ar' ? ['e', 'es', 'e', 'emos', 'éis', 'en'] : ['a', 'as', 'a', 'amos', 'áis', 'an'];
  const sc = STEM_CHANGE[v.base];
  // nosotros / vosotros: no diphthong (pensemos, volvamos), but -ir verbs keep the weak change (sintamos, durmamos)
  let nosStem = yoStem;
  if (sc && sc !== 'i' && !YO[v.base]) nosStem = v.type === 'ir' ? weakChange(v.stem, sc) : v.stem;
  if (ACC_STEM[v.base]) nosStem = v.stem;
  return end.map((e, p) => {
    const st = p === 3 || p === 4 ? nosStem : yoStem;
    // rebuild from the infinitive stem so that join() can apply spelling rules (busque, empecemos, cojamos)
    if (v.type === 'ar' && st === yoStem && /[cgz]$|gu$/.test(st)) return tidy(join(v, st, e));
    if (st === nosStem && st !== yoStem) return tidy(join(v, st, e));
    return tidy(st + e);
  });
}
function participle(v) {
  if (PART[v.base]) return Array.isArray(PART[v.base]) ? PART[v.base] : [PART[v.base]];
  const d = DERIVED[v.base];
  if (d && PART[d[1]]) return [d[0] + PART[d[1]]];
  if (v.base === 'prever') return ['previsto'];
  if (v.type === 'ar') return [v.stem + 'ado'];
  if (vowelStem(v)) return [v.stem + 'ído'];
  return [v.stem + 'ido'];
}
function gerund(v) {
  if (GER[v.base]) return GER[v.base];
  if (DERIVED[v.base]) return DERIVED[v.base][0] + gerund(analyse(DERIVED[v.base][1]));
  if (v.type === 'ar') return v.stem + 'ando';
  if (vowelStem(v) || isUir(v)) return v.stem + 'yendo';
  const sc = STEM_CHANGE[v.base];
  const st = v.type === 'ir' && sc ? weakChange(v.stem, sc) : v.stem;
  return st + 'iendo';
}

/* derived verbs: prefix + base forms (obtener = ob + tener) */
function simple(v, tense) {
  const d = DERIVED[v.base];
  if (d) {
    const bv = analyse(d[1]);
    const forms = simple(bv, tense);
    const pre = s => {
      const w = d[0] + s;
      return tense === 'impA' ? w : tidy(w);
    };
    return forms.map(f => (Array.isArray(f) ? f.map(pre) : pre(f)));
  }
  if (tense === 'pres') return present(v);
  if (tense === 'pret') return preterite(v);
  if (tense === 'impf') return imperfect(v);
  if (tense === 'fut') return future(v);
  if (tense === 'cond') return conditional(v);
  if (tense === 'subj') return subjunctive(v);
  if (tense === 'impA') {
    const subj = subjunctive(v);
    const tu = TU_IMP[v.base] || present(v)[2];
    const vos = v.base === 'ir' ? 'id' : v.base.slice(0, -1) + 'd';
    return [tu, subj[2], subj[3], vos, subj[5]];
  }
  throw new Error('unknown tense ' + tense);
}
/* derived tú imperatives carry an accent (obtén, propón); others keep the base form */
function derivedTu(v, form) {
  return DERIVED[v.base] && ['ten', 'pon', 'ven'].includes(form.slice(-3)) ? form.slice(0, -2) + ACC[form.slice(-2, -1)] + form.slice(-1) : form;
}

const asCells = arr => arr.map(f => (Array.isArray(f) ? f : [f]));
const HABER = ['he', 'has', 'ha', 'hemos', 'habéis', 'han'];
const HABIA = ['había', 'habías', 'había', 'habíamos', 'habíais', 'habían'];
const IR_A = ['voy a', 'vas a', 'va a', 'vamos a', 'vais a', 'van a'];
const ESTAR = ['estoy', 'estás', 'está', 'estamos', 'estáis', 'están'];

export function conjugate(inf, tense) {
  const v = analyse(inf);
  const pron = p => (v.refl ? REFL[p] + ' ' : '');
  if (tense === 'perf' || tense === 'plus') {
    const aux = tense === 'perf' ? HABER : HABIA;
    const parts = participle(v);
    return aux.map((a, p) => parts.map(pt => `${pron(p)}${a} ${pt}`));
  }
  if (tense === 'irA') {
    return IR_A.map((a, p) => v.refl ? [`${REFL[p]} ${a} ${v.base}`, `${a} ${v.base}${REFL[p]}`] : [`${a} ${v.base}`]);
  }
  if (tense === 'prog') {
    const g = gerund(v);
    return ESTAR.map((a, p) => v.refl ? [`${REFL[p]} ${a} ${g}`, `${a} ${enclitic(g, REFL[p])}`] : [`${a} ${g}`]);
  }
  if (tense === 'impA') {
    const forms = simple(v, 'impA');
    forms[0] = derivedTu(v, forms[0]);
    if (v.base === 'ir') forms[2] = ['vamos', 'vayamos'];
    if (!v.refl) return asCells(forms);
    return forms.map((f, i) => {
      const cl = IMP_REFL[i];
      if (i === 3) return [v.base === 'ir' ? 'idos' : enclitic(f, 'os', 1)];
      if (i === 2) return [enclitic(f, 'nos', 1)];
      return [enclitic(f, cl)];
    });
  }
  if (tense === 'impN') {
    const s = simple(v, 'subj');
    const idx = [1, 2, 3, 4, 5];
    return idx.map((p, i) => [`no ${v.refl ? IMP_REFL[i] + ' ' : ''}${s[p]}`]);
  }
  const forms = asCells(simple(v, tense));
  return forms.map((cell, p) => cell.map(f => pron(p) + f));
}

export const forms = { participle: inf => participle(analyse(inf)), gerund: inf => gerund(analyse(inf)) };
export const TENSE_PERSONS = t => (t === 'impA' || t === 'impN' ? IMP_PERSONS : PERSONS);

/* Which present-tense unit a verb belongs to: 'refl' (reflexive), 'sc' (stem change only),
   'irr' (irregular or spelling change in the present) or 'reg'. */
export function classify(inf) {
  const v = analyse(inf);
  if (v.refl) return 'refl';
  if (STEM_CHANGE[v.base] && !YO[v.base] && !DERIVED[v.base]) return 'sc';
  if (PRES_FULL[v.base] || YO[v.base] || DERIVED[v.base] || ACC_STEM[v.base] || isUir(v)) return 'irr';
  return present(v)[0] === v.stem + 'o' ? 'reg' : 'irr';
}

/* verbs that are impersonal or nearly always used in one person (llueve, me gusta, suele):
   drilling all persons would teach odd Spanish, so they are left out of the tense units */
export const DRILL_EXCLUDE = new Set(('haber llover doler gustar encantar interesar importar faltar suceder ocurrir ' +
  'soler costar latir significar durar corresponder resultar').split(' '));
