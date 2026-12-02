"""Curate the A2 word list (same approach as curate_a1.py).

Source: ELELex A2. Words already in the A1 list are skipped (several A1
essentials were moved down from A2). Latin American variants, lemma artefacts
and specialised words are dropped. Output: tools/work/a2_base.tsv

Run after curate_a1.py: python3 tools/curate_a2.py
"""
import json
import os
import sys

from curate_a1 import SRC, pos_of, with_feminine

HERE = os.path.dirname(os.path.abspath(__file__))
A1_BASE = os.path.join(HERE, 'work', 'a1_base.tsv')
OUT = os.path.join(HERE, 'work', 'a2_base.tsv')
TARGET = 1000

EXCLUDE = set('''
titular gringo
una cuanto ello vos república aun ejército ex militar plata ministerio corte violencia vía constitución
marcha muerto régimen ataque reino voto cruz líder ciento honor batalla período municipal sede estatal
terreno municipio patria celular crimen foro industrial representación porqué abuela disposición punta
escucha imperio  mina bomba gloria extensión venezolano pleno corona correspondiente terror
manejar comunicado obispo periodismo rumbo cristiano nave droga paja canto patrón cumbre combatir culto
indio pinta coca falla revolucionario conquista cuenca desaparición milagro invasión maldito suicidio
tumba bloqueo sacrificio agrícola digno península flota fomentar margarita vasco municipalidad respaldo
pilar tejido secuestro afirmación marqués norteamericano expediente jugo católico ferrocarril pata
subida tribu rebelde atlético exilio ron recinto ejemplar intervenir orquesta barro coco delincuencia
divino emitir trigo ironía denominación republicano heredero conquistar disponer inspector canadiense
delincuente esclavo poblado auxiliar corporal indispensable serrano acogida béisbol administrar vientre
africano seda viña boliviano chip comunitario elevar asesinar renacimiento rastro azteca tango andaluz
catedrático derrotar procesión rocío bajada contemplar fluido pasivo altitud biológico cabaña campesino
fundar monje posada musulmán hábitat lienzo casita rosado multinacional vigilante callejero fotográfico
andino criollo llanura soda compadre quechua descender secuestrar costarricense materno disimular mítico
publicitario ofrenda compás porvenir puma ibérico ómnibus surrealista taberna balneario abertura
multimillonario impartir chicha pisco cóndor destinar vengar alcohólico aventurero pesquero altiplano
vicuña moraleja canoa cantautor mestizo abolir precipicio tejer agitar poncho referir confidente desatar
orquídea anfiteatro salina caribeño fichero barriada basar despectivo afectivo papaya telecomunicación
adecuar rosal suicidar obeso calentito consolar verbena diminutivo equipar transcurrir actriz
'''.split())

REWRITE = {
    'esposo': dict(term='el esposo, la esposa', fa='همسر (شوهر، زن)'),
    'empleado': dict(term='el empleado, la empleada', fa='کارمند'),
    'jugador': dict(term='el jugador, la jugadora', fa='بازیکن'),
    'doctor': dict(term='el doctor, la doctora', fa='دکتر'),
    'autor': dict(term='el autor, la autora', fa='نویسنده؛ پدیدآورنده'),
    'dueño': dict(term='el dueño, la dueña', fa='صاحب؛ مالک'),
    'enfermero': dict(term='el enfermero, la enfermera', fa='پرستار'),
    'experto': dict(term='el experto, la experta', fa='کارشناس؛ متخصص'),
    'ladrón': dict(term='el ladrón, la ladrona', fa='دزد'),
    'poeta': dict(term='el/la poeta', fa='شاعر'),
    'lector': dict(term='el lector, la lectora', fa='خواننده (کتاب)'),
    'conductor': dict(term='el conductor, la conductora', fa='راننده'),
    'empresario': dict(term='el empresario, la empresaria', fa='کارآفرین؛ تاجر'),
    'alcalde': dict(term='el alcalde, la alcaldesa', fa='شهردار'),
    'anciano': dict(term='el anciano, la anciana', fa='سالمند', pos='n'),
    'aficionado': dict(term='el aficionado, la aficionada', fa='طرفدار؛ علاقه‌مند', pos='n'),
    'fotógrafo': dict(term='el fotógrafo, la fotógrafa', fa='عکاس'),
    'pescador': dict(term='el pescador, la pescadora', fa='ماهیگیر'),
    'jubilado': dict(term='el jubilado, la jubilada', fa='بازنشسته', pos='n'),
    'bombero': dict(term='el bombero, la bombera', fa='آتش‌نشان'),
    'héroe': dict(term='el héroe, la heroína', fa='قهرمان (داستان)'),
    'ciudadano': dict(term='el ciudadano, la ciudadana', fa='شهروند', pos='n'),
    'parado': dict(term='el parado, la parada', fa='بیکار (در اسپانیا)', pos='n'),
    'propietario': dict(term='el propietario, la propietaria', fa='مالک', pos='n'),
    'espectador': dict(term='el espectador, la espectadora', fa='تماشاگر'),
    'payaso': dict(term='el payaso, la payasa', fa='دلقک'),
    'vaquero': dict(term='los vaqueros', fa='شلوار جین (در اسپانیا)', pos='n'),
    'venga': dict(term='¡venga!', fa='یالا! باشه! (در اسپانیا)', pos='interj'),
    'afeitar': dict(term='afeitarse', fa='اصلاح کردن (ریش)'),
    'disculpar': dict(term='disculparse', fa='عذرخواهی کردن'),
    'alegrar': dict(term='alegrarse', fa='خوشحال شدن (alegrarse de)'),
    'acostumbrar': dict(term='acostumbrarse', fa='عادت کردن (acostumbrarse a)'),
    'mudar': dict(term='mudarse', fa='اسباب‌کشی کردن'),
    'equivocar': dict(term='equivocarse', fa='اشتباه کردن'),
    'pesar': dict(term='a pesar de', fa='با وجودِ؛ علی‌رغمِ', pos='phr'),
    'pena': dict(fa='غم؛ حیف (¡qué pena!: چه حیف!؛ valer la pena: ارزش داشتن)'),
    'hecho': dict(fa='واقعیت؛ رویداد (de hecho: در واقع)'),
    'cuarto': dict(fa='اتاق؛ یک‌چهارم (y cuarto: و ربع)'),
    'media': dict(fa='میانگین؛ نیم (y media: و نیم)'),
    'quien': dict(pos='pron'),
    'aquel': dict(term='aquel, aquella', fa='آن (دور)', pos='det'),
    'ambos': dict(term='ambos, ambas', fa='هر دو', pos='det'),
    'modelo': dict(term='el/la modelo', fa='مدل؛ الگو'),
    'paciente': dict(term='el/la paciente', fa='بیمار (در مطب)؛ صبور', pos='n'),
    'adolescente': dict(term='el/la adolescente', fa='نوجوان', pos='n'),
    'protagonista': dict(term='el/la protagonista', fa='شخصیت اصلی'),
    'piloto': dict(term='el/la piloto', fa='خلبان؛ راننده مسابقه'),
    'especialista': dict(term='el/la especialista', fa='متخصص'),
    'dependiente': dict(term='el dependiente, la dependienta', fa='فروشنده مغازه'),
    'comerciante': dict(term='el/la comerciante', fa='کاسب؛ تاجر'),
    'participante': dict(term='el/la participante', fa='شرکت‌کننده'),
    'taxista': dict(term='el/la taxista', fa='راننده تاکسی'),
    'dentista': dict(term='el/la dentista', fa='دندان‌پزشک'),
    'guitarrista': dict(term='el/la guitarrista', fa='گیتاریست'),
    'fan': dict(term='el/la fan', fa='طرفدار'),
    'gemelo': dict(fa='دوقلو', pos='adj'),
    'derecho': dict(term='el derecho', pos='n', fa='حق؛ رشته حقوق'),
    'futuro': dict(term='el futuro', pos='n', fa='آینده'),
}

RANK_LEMMA = {}


def main():
    data = json.load(open(SRC, encoding='utf-8'))
    a1_keys = {line.split('\t', 1)[0] for line in open(A1_BASE, encoding='utf-8')}
    known = {w[0] for lv in data.values() for w in lv}
    for e in EXCLUDE:
        if e not in known:
            sys.exit(f'EXCLUDE entry not in source: {e}')
    for k in REWRITE:
        if k not in known:
            sys.exit(f'REWRITE entry not in source: {k}')
    rows, skipped_a1 = [], 0
    for rank, (lemma, term, fa, labels) in enumerate(data['A2']):
        if lemma in a1_keys:
            skipped_a1 += 1
            continue
        if lemma in EXCLUDE:
            continue
        rw = REWRITE.get(lemma, {})
        t = rw.get('term', term)
        p = rw.get('pos') or pos_of(t, labels)
        t = with_feminine(t, p)
        rows.append((RANK_LEMMA.get(lemma, rank), (lemma, t, p, rw.get('fa', fa), 'ELELex A2')))
    rows.sort(key=lambda r: r[0])
    rows = [r for _, r in rows]
    with open(OUT, 'w', encoding='utf-8') as f:
        for r in rows:
            f.write('\t'.join(r) + '\n')
    print(f'{len(rows)} rows (target {TARGET}); already in A1: {skipped_a1}; excluded {len(EXCLUDE)}')


if __name__ == '__main__':
    main()
