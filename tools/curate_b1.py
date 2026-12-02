"""Curate the B1 word list (same approach as curate_a2.py).

Source: ELELex B1, minus words already in A1 or A2. ELELex B1 is smaller than
A1 and A2, so B1 ends up with fewer than 1000 words; it is not padded with B2
words, because that would mislabel their level. Output: tools/work/b1_base.tsv

Run after curate_a1.py and curate_a2.py: python3 tools/curate_b1.py
"""
import json
import os
import sys

from curate_a1 import SRC, pos_of, with_feminine

HERE = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.join(HERE, 'work', 'b1_base.tsv')

EXCLUDE = set('''
son pasa hija papa auto computador estacionar cuadra boliche porteño uruguayo ecuatoriano mapuche yerba
valija ají mozo prender valenciano irlandés moro catolicismo pagano cofradía convento misa altar rezar
sagrado devoto diablo ángel comunista mafia asesinato asesino arma pistola tiro delito traficante maltratar
tropa sargento soldado espada explosivo atacar invadir cautiverio conquistador clandestino congreso diputado
comisión antropología hemeroteca surrealismo ensayista comparsa carroza cabaret aguardiente señorito iguana
acordeón bolero merengue ovni paranormal astrología erupción laberinto calavera esqueleto dragón sirena peña
vaina judía asado hobby whisky arqueólogo iberoamericano colonia oriental mando tropa
'''.split())

REWRITE = {
    'favor': dict(term='el favor', pos='n', fa='لطف (hacer un favor: لطف کردن)'),
    'cabo': dict(term='llevar a cabo', pos='phr', fa='انجام دادن؛ به اجرا درآوردن'),
    'siquiera': dict(term='ni siquiera', pos='phr', fa='حتی ... هم نه'),
    'partir': dict(term='a partir de', pos='phr', fa='از ... به بعد'),
    'como': dict(pos='conj', fa='مثلِ؛ مانندِ؛ چون'),
    'esto': dict(pos='pron', fa='این (خنثی)'),
    'quejar': dict(term='quejarse', fa='شکایت کردن؛ گلایه کردن'),
    'izquierdo': dict(term='izquierdo, izquierda', pos='adj', fa='چپ'),
    'candidato': dict(term='el candidato, la candidata', fa='نامزد؛ داوطلب'),
    'capitán': dict(term='el capitán, la capitana', fa='کاپیتان'),
    'investigador': dict(term='el investigador, la investigadora', fa='پژوهشگر'),
    'historiador': dict(term='el historiador, la historiadora', fa='تاریخ‌دان'),
    'arquitecto': dict(term='el arquitecto, la arquitecta', fa='معمار'),
    'diseñador': dict(term='el diseñador, la diseñadora', fa='طراح'),
    'defensor': dict(term='el defensor, la defensora', fa='مدافع'),
    'creador': dict(term='el creador, la creadora', fa='خالق؛ پدیدآورنده'),
    'testigo': dict(term='el/la testigo', fa='شاهد'),
    'psicólogo': dict(term='el psicólogo, la psicóloga', fa='روان‌شناس'),
    'novelista': dict(term='el/la novelista', fa='رمان‌نویس'),
    'cineasta': dict(term='el/la cineasta', fa='فیلم‌ساز'),
    'intérprete': dict(term='el/la intérprete', fa='مترجم شفاهی؛ اجراکننده'),
    'anfitrión': dict(term='el anfitrión, la anfitriona', fa='میزبان'),
    'cartero': dict(term='el cartero, la cartera', fa='نامه‌رسان'),
    'recepcionista': dict(term='el/la recepcionista', fa='مسئول پذیرش'),
    'portero': dict(term='el portero, la portera', fa='دربان؛ دروازه‌بان'),
    'delantero': dict(term='el delantero, la delantera', fa='مهاجم (فوتبال)', pos='n'),
    'mensajero': dict(term='el mensajero, la mensajera', fa='پیک'),
    'cazador': dict(term='el cazador, la cazadora', fa='شکارچی'),
    'filósofo': dict(term='el filósofo, la filósofa', fa='فیلسوف'),
    'biólogo': dict(term='el biólogo, la bióloga', fa='زیست‌شناس'),
    'campeón': dict(term='el campeón, la campeona', fa='قهرمان (ورزشی)'),
    'fabricante': dict(term='el/la fabricante', fa='سازنده؛ تولیدکننده'),
    'pastor': dict(term='el pastor, la pastora', fa='چوپان؛ کشیش'),
    'chófer': dict(term='el/la chófer', fa='راننده (شخصی)'),
    'individuo': dict(term='el individuo', fa='فرد'),
    'oración': dict(fa='جمله (دستور زبان)؛ دعا'),
    'pico': dict(fa='قله؛ نوک (y pico: و خرده‌ای)'),
    'rollo': dict(fa='رول؛ چیز خسته‌کننده (¡qué rollo!، در اسپانیا)'),
    'majo': dict(fa='نازنین؛ خوش‌برخورد (در اسپانیا)'),
    'chiringuito': dict(fa='کافه کنار ساحل (در اسپانیا)'),
    'perrito': dict(fa='توله‌سگ (perrito caliente: هات‌داگ)'),
}


def main():
    data = json.load(open(SRC, encoding='utf-8'))
    lower = set()
    for name in ('a1_base.tsv', 'a2_base.tsv'):
        lower |= {line.split('\t', 1)[0] for line in open(os.path.join(HERE, 'work', name), encoding='utf-8')}
    known = {w[0] for lv in data.values() for w in lv}
    for e in EXCLUDE:
        if e not in known:
            sys.exit(f'EXCLUDE entry not in source: {e}')
    for k in REWRITE:
        if k not in known:
            sys.exit(f'REWRITE entry not in source: {k}')
    rows, skipped = [], 0
    for rank, (lemma, term, fa, labels) in enumerate(data['B1']):
        if lemma in lower:
            skipped += 1
            continue
        if lemma in EXCLUDE:
            continue
        rw = REWRITE.get(lemma, {})
        t = rw.get('term', term)
        p = rw.get('pos') or pos_of(t, labels)
        t = with_feminine(t, p)
        rows.append((lemma, t, p, rw.get('fa', fa), 'ELELex B1'))
    with open(OUT, 'w', encoding='utf-8') as f:
        for r in rows:
            f.write('\t'.join(r) + '\n')
    print(f'{len(rows)} rows; already in A1/A2: {skipped}; excluded {len(EXCLUDE)}')


if __name__ == '__main__':
    main()
