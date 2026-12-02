"""Curate the A1 word list.

Source: ELELex A1 (frequency ordered, with Persian meanings from the original
Leitner project). ELELex is a lemma list built from textbooks, so it has gaps
that matter for a beginner (numbers, most days and months, several pronouns,
"gracias") and some entries that do not (lemma artefacts such as "la mira",
Latin American variants such as "el carro", very specialised words).

This script:
  1. drops the entries listed in EXCLUDE,
  2. rewrites some entries (gender pairs, reflexive verbs, question words),
  3. adds essential A1 items that ELELex lists at a higher level or not at all,
and writes tools/work/a1_base.tsv (key, term, pos, fa, source).

Run: python3 tools/curate_a1.py
"""
import json
import os
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
SRC = os.path.join(HERE, 'src', 'elelex-es-fa.json')
OUT = os.path.join(HERE, 'work', 'a1_base.tsv')
TARGET = 1000

# ---------------------------------------------------------------- exclusions
EXCLUDE = set('''
sólo dios embargo san mira llama don santo virgen tomo hacienda notario fax gaucho corrido maya inca
panamericana cocaína cobre pionero gusano privar botar apurar enojar carro saco lindo mate colonial nene
paladar metropolitano peatonal arqueológico gótico glaciar sinagoga monasterio mezquita templo argentino
mexicano estadounidense colombiano chileno cubano peruano catalán gallego madrileño holandés sueco belga
latino latinoamericano hispano romano griego mediterráneo americano flamenco jazz rock ritual indígena
tesoro paraíso ruina cordillera volcán bahía selva palma cacao gallo tortuga oliva huerto telenovela
taco empanada bombón bodega cuidador jardinero bailarín pianista detective inmigrante habitante
visitante amante concentrar equilibrar situar rodear exportar filmar componer extender consumir unir
variar dividir declarar dirigir invertir provocar destacar analizar abandonar sufrir publicar luchar
formar matar realizar mantener hábito pausa fabricación característica alimentación equilibrio violento
secundario nocturno tropical ecológico inolvidable fascinante recomendable empresarial frecuente intenso
tremendo intensivo numeroso exótico bajito riquísimo picar comunicar extrañar atravesar guiar pescar
acercar alejar alojar pasajero mango infusión póster senderismo enterar animar intercambiar muralla
sorprender fabricar escultura esconder gastronomía separar especialidad atracción conectar ligero
gratuito colega estatua ave harina conservar reunir marcar pensión maravilla comentar crema alimento
atractivo rincón encanto casco señalar amar ocupar fruto dólar dificultad muchacho mover cristal
casualidad salsa galería emoción dato bravo bello suave orgulloso desierto pacífico dieta universitario
instrumento deportivo religioso observar detener urbano prima fama postura existir duración cubrir
batería arquitectura socio impresionante escolar continente muro documental intercambio sierra
residencia espectáculo regla físico puro electrónico rural producir activo ritmo pasión musical extremo
personalidad alcohol actuación reconocer ideal mezcla límite entero infantil sentimiento actuar agencia
montón método hermoso colección valle capítulo liga etapa disco actualidad utilizar presentación aspecto
identidad documento cadena secretario objeto figura altura velocidad quizá personaje directo misión
golpe expresión diseño comercial contacto producto miembro comercio riesgo motivo destino confianza
venta material profesional negocio asunto cultural canal origen importancia encuentro sangre título
época comunicación puerto oro estilo interior compañía popular alrededor acá vivo valor espacio común
comunidad región vista político allá propio oficial fuerza habla relación población mundial base
personal demás puesto orden sentido paso frente muerte social ante vamos guerra punto sistema sino
nacional caso contra gran territorio revolución fiscal fundación dictadura impuesto asociación especie
viajero estrecho '''.split())

# ------------------------------------------------- rewrites of kept entries
# lemma -> dict(term=..., pos=..., fa=...)
REWRITE = {
    'hermano': dict(term='el hermano, la hermana', fa='برادر، خواهر'),
    'hijo': dict(term='el hijo, la hija', fa='پسر، دختر (فرزند)'),
    'niño': dict(term='el niño, la niña', fa='پسربچه، دختربچه؛ کودک'),
    'chico': dict(term='el chico, la chica', fa='پسر، دختر (جوان)'),
    'abuelo': dict(term='el abuelo, la abuela', fa='پدربزرگ، مادربزرگ'),
    'tío': dict(term='el tío, la tía', fa='عمو یا دایی، عمه یا خاله'),
    'primo': dict(term='el primo, la prima', fa='پسرعمو، دخترعمو (پسرخاله، دخترخاله و...)', pos='n'),
    'novio': dict(term='el novio, la novia', fa='دوست‌پسر، دوست‌دختر؛ داماد، عروس'),
    'amigo': dict(term='el amigo, la amiga', fa='دوست', pos='n'),
    'profesor': dict(term='el profesor, la profesora', fa='معلم؛ استاد'),
    'médico': dict(term='el médico, la médica', fa='پزشک', pos='n'),
    'señor': dict(term='el señor, la señora', fa='آقا، خانم', pos='n'),
    'hombre': dict(term='el hombre', fa='مرد؛ انسان', pos='n'),
    'nieto': dict(term='el nieto, la nieta', fa='نوه'),
    'sobrino': dict(term='el sobrino, la sobrina', fa='برادرزاده یا خواهرزاده'),
    'vecino': dict(term='el vecino, la vecina', fa='همسایه', pos='n'),
    'compañero': dict(term='el compañero, la compañera', fa='همکلاسی؛ همکار؛ هم‌خانه'),
    'alumno': dict(term='el alumno, la alumna', fa='دانش‌آموز؛ شاگرد'),
    'camarero': dict(term='el camarero, la camarera', fa='پیشخدمت'),
    'cocinero': dict(term='el cocinero, la cocinera', fa='آشپز'),
    'vendedor': dict(term='el vendedor, la vendedora', fa='فروشنده'),
    'ingeniero': dict(term='el ingeniero, la ingeniera', fa='مهندس'),
    'abogado': dict(term='el abogado, la abogada', fa='وکیل'),
    'escritor': dict(term='el escritor, la escritora', fa='نویسنده'),
    'director': dict(term='el director, la directora', fa='مدیر؛ کارگردان'),
    'invitado': dict(term='el invitado, la invitada', fa='مهمان'),
    'maestro': dict(term='el maestro, la maestra', fa='معلم (دبستان)', pos='n'),
    'jefe': dict(term='el jefe, la jefa', fa='رئیس'),
    'actor': dict(term='el actor, la actriz', fa='بازیگر (مرد، زن)'),
    'funcionario': dict(term='el funcionario, la funcionaria', fa='کارمند دولت'),
    'trabajador': dict(term='trabajador, trabajadora', fa='سخت‌کوش؛ کارگر', pos='adj'),
    'extranjero': dict(term='extranjero, extranjera', fa='خارجی (el extranjero: خارج از کشور)', pos='adj'),
    'este': dict(term='este, esta', fa='این', pos='det'),
    'ese': dict(term='ese, esa', fa='آن', pos='det'),
    'mucho': dict(term='mucho, mucha', fa='زیاد؛ خیلی', pos='det'),
    'todo': dict(term='todo, toda', fa='همه؛ تمام', pos='det'),
    'otro': dict(term='otro, otra', fa='دیگر؛ یکی دیگر', pos='det'),
    'poco': dict(term='poco, poca', fa='کم', pos='det'),
    'alguno': dict(term='alguno, alguna', fa='یکی؛ بعضی', pos='det'),
    'ninguno': dict(term='ninguno, ninguna', fa='هیچ؛ هیچ‌کدام', pos='det'),
    'mismo': dict(term='mismo, misma', fa='همان؛ خود', pos='adj'),
    'nuestro': dict(term='nuestro, nuestra', fa='...مان؛ مال ما'),
    'vuestro': dict(term='vuestro, vuestra', fa='...تان؛ مال شما (جمع، در اسپانیا)'),
    'varios': dict(term='varios, varias', fa='چند؛ چندین', pos='det'),
    'nosotros': dict(term='nosotros, nosotras', fa='ما'),
    'vosotros': dict(term='vosotros, vosotras', fa='شما (جمع، غیررسمی، در اسپانیا)'),
    'ellos': dict(term='ellos, ellas', fa='آن‌ها'),
    'cuánto': dict(term='¿cuánto?', fa='چقدر؟ چند تا؟', pos='pron'),
    'qué': dict(term='¿qué?', fa='چه؟ چی؟', pos='pron'),
    'quién': dict(term='¿quién?', fa='چه کسی؟ کی؟', pos='pron'),
    'donde': dict(term='¿dónde?', fa='کجا؟', pos='adv'),
    'gana': dict(term='las ganas', fa='میل؛ حوصله (tener ganas de: دل‌خواستن)'),
    'menudo': dict(term='a menudo', fa='اغلب؛ بیشتر وقت‌ها', pos='adv'),
    'junto': dict(term='juntos, juntas', fa='با هم', pos='adj'),
    'gracia': dict(term='gracias', fa='ممنون؛ متشکرم', pos='interj'),
    'acuerdo': dict(term='de acuerdo', fa='موافقم؛ باشه', pos='phr'),
    'móvil': dict(term='el móvil', fa='تلفن همراه (در اسپانیا)', pos='n'),
    'policía': dict(term='la policía', fa='پلیس'),
    'capital': dict(term='la capital', fa='پایتخت'),
    'guía': dict(term='el/la guía', fa='راهنما (فرد)؛ la guía: کتاب راهنما'),
    'despertar': dict(term='despertarse', fa='بیدار شدن'),
    'acostar': dict(term='acostarse', fa='به رختخواب رفتن'),
    'levantar': dict(term='levantarse', fa='بلند شدن؛ از خواب برخاستن'),
    'vestir': dict(term='vestirse', fa='لباس پوشیدن'),
    'casar': dict(term='casarse', fa='ازدواج کردن'),
    'enamorar': dict(term='enamorarse', fa='عاشق شدن'),
    'divertir': dict(term='divertirse', fa='خوش گذراندن'),
    'aburrir': dict(term='aburrirse', fa='حوصله سر رفتن'),
    'cansar': dict(term='cansarse', fa='خسته شدن'),
    'relajar': dict(term='relajarse', fa='آرام شدن؛ استراحت کردن'),
    'bañar': dict(term='bañarse', fa='حمام کردن؛ شنا کردن (در دریا یا استخر)'),
    'preocupar': dict(term='preocuparse', fa='نگران شدن'),
    'sentar': dict(term='sentarse', fa='نشستن'),
    'marchar': dict(term='marcharse', fa='رفتن؛ ترک کردن'),
    'dedicar': dict(term='dedicarse', fa='مشغول بودن به (¿A qué te dedicas?: شغلت چیست؟)'),
    'acordar': dict(term='acordarse', fa='به یاد آوردن (acordarse de)'),
    'algo': dict(pos='pron'),
    'nada': dict(pos='pron'),
    'uno': dict(pos='num'),
    'sí': dict(pos='adv'),
    'hola': dict(pos='interj'),
    'adiós': dict(pos='interj'),
    'bueno': dict(pos='adj'),
    'mañana': dict(pos='adv'),
    'tarde': dict(pos='adv'),
    'bastante': dict(pos='adv'),
    'demasiado': dict(pos='adv'),
    'tanto': dict(pos='adv'),
    'mal': dict(pos='adv'),
    'mejor': dict(pos='adj'),
    'cualquiera': dict(pos='pron'),
    'ser': dict(fa='بودن (ویژگی، هویت، ملیت)'),
    'estar': dict(fa='بودن (حالت، مکان)'),
    'poder': dict(fa='توانستن'),
    'deber': dict(fa='باید؛ بدهکار بودن', pos='v'),
    'haber': dict(fa='فعل کمکی؛ hay: هست، وجود دارد', pos='v'),
    'esperar': dict(pos='v'),
    'parecer': dict(pos='v'),
    'sobre': dict(fa='روی؛ درباره‌ی', pos='prep'),
    'tipo': dict(fa='نوع؛ جور'),
    'paro': dict(fa='بیکاری (در اسپانیا)'),
    'piso': dict(fa='آپارتمان (در اسپانیا)؛ طبقه'),
    'ordenador': dict(fa='رایانه (در اسپانیا)'),
    'despedir': dict(term='despedirse', fa='خداحافظی کردن'),
    'animal': dict(term='el animal', pos='n', fa='حیوان'),
    'horario': dict(term='el horario', pos='n', fa='برنامه زمانی؛ ساعت کاری'),
    'naranja': dict(fa='نارنجی (رنگ)؛ la naranja: پرتقال'),
    'músico': dict(term='el/la músico', fa='نوازنده؛ موسیقی‌دان'),
    'pintor': dict(term='el pintor, la pintora', fa='نقاش'),
    'estudio': dict(fa='مطالعه؛ استودیو؛ آپارتمان یک‌اتاقه'),
    'vuelta': dict(fa='بازگشت؛ دور (dar una vuelta: گشتی زدن)'),
    'general': dict(fa='کلی (en general: به طور کلی)'),
    'tratar': dict(fa='رفتار کردن (tratar de: سعی کردن)'),
    'obra': dict(fa='اثر هنری؛ کار ساختمانی (obra de teatro: نمایشنامه)'),
    'principio': dict(fa='آغاز (al principio: در ابتدا)؛ اصل'),
}

# ----------------------------------------------------------------- additions
# (term, pos, fa, where ELELex has it: 'A2', 'B1', ... or '' when absent)
ADD = [
    # numbers
    ('cero', 'num', 'صفر', ''), ('dos', 'num', 'دو', ''), ('tres', 'num', 'سه', ''),
    ('cuatro', 'num', 'چهار', ''), ('cinco', 'num', 'پنج', ''), ('seis', 'num', 'شش', ''),
    ('siete', 'num', 'هفت', ''), ('ocho', 'num', 'هشت', ''), ('nueve', 'num', 'نه', ''),
    ('diez', 'num', 'ده', ''), ('once', 'num', 'یازده', ''), ('doce', 'num', 'دوازده', ''),
    ('trece', 'num', 'سیزده', ''), ('catorce', 'num', 'چهارده', ''), ('quince', 'num', 'پانزده', ''),
    ('dieciséis', 'num', 'شانزده', ''), ('diecisiete', 'num', 'هفده', ''), ('dieciocho', 'num', 'هجده', ''),
    ('diecinueve', 'num', 'نوزده', ''), ('veinte', 'num', 'بیست', ''), ('treinta', 'num', 'سی', ''),
    ('cuarenta', 'num', 'چهل', ''), ('cincuenta', 'num', 'پنجاه', ''), ('sesenta', 'num', 'شصت', ''),
    ('setenta', 'num', 'هفتاد', ''), ('ochenta', 'num', 'هشتاد', ''), ('noventa', 'num', 'نود', ''),
    ('cien', 'num', 'صد', ''), ('mil', 'num', 'هزار', 'A2'),
    # days, months, seasons
    ('el lunes', 'n', 'دوشنبه', ''), ('el martes', 'n', 'سه‌شنبه', ''), ('el miércoles', 'n', 'چهارشنبه', ''),
    ('el jueves', 'n', 'پنجشنبه', ''), ('el viernes', 'n', 'جمعه', ''), ('el domingo', 'n', 'یکشنبه', 'A2'),
    ('enero', 'n', 'ژانویه', ''), ('febrero', 'n', 'فوریه', ''), ('abril', 'n', 'آوریل', ''),
    ('mayo', 'n', 'مه', ''), ('junio', 'n', 'ژوئن', ''), ('julio', 'n', 'ژوئیه', ''),
    ('agosto', 'n', 'اوت', ''), ('septiembre', 'n', 'سپتامبر', ''), ('octubre', 'n', 'اکتبر', ''),
    ('noviembre', 'n', 'نوامبر', ''), ('diciembre', 'n', 'دسامبر', ''), ('el otoño', 'n', 'پاییز', 'A2'),
    ('el fin de semana', 'n', 'آخر هفته', ''),
    # pronouns and question words
    ('ella', 'pron', 'او (زن)', ''), ('ustedes', 'pron', 'شما (جمع، رسمی)', ''),
    ('te', 'pron', 'تو را؛ به تو', 'B1'), ('le', 'pron', 'به او؛ به شما (رسمی)', 'A2'),
    ('nos', 'pron', 'ما را؛ به ما', ''), ('os', 'pron', 'شما را؛ به شما (جمع، در اسپانیا)', ''),
    ('les', 'pron', 'به آن‌ها؛ به شما (جمع، رسمی)', ''),
    ('¿cómo?', 'adv', 'چطور؟ چگونه؟', 'A2'), ('¿cuándo?', 'adv', 'کی؟ چه وقت؟', ''),
    ('¿cuál?', 'pron', 'کدام؟', ''), ('¿por qué?', 'adv', 'چرا؟', ''),
    # courtesy
    ('por favor', 'phr', 'لطفاً', ''), ('perdón', 'interj', 'ببخشید', 'A2'), ('de nada', 'phr', 'خواهش می‌کنم (در جواب ممنون)', ''),
    ('buenos días', 'phr', 'صبح بخیر؛ سلام (تا ظهر)', ''), ('buenas noches', 'phr', 'شب بخیر', ''),
    ('hasta luego', 'phr', 'خداحافظ؛ بعداً می‌بینمت', ''), ('llamarse', 'v', 'نام داشتن (Me llamo Ana: اسمم آنا است)', ''),
    # colours, places, time
    ('amarillo', 'adj', 'زرد', 'A2'), ('marrón', 'adj', 'قهوه‌ای', 'A2'),
    ('la izquierda', 'n', 'چپ (a la izquierda: سمت چپ)', 'A2'), ('la derecha', 'n', 'راست (a la derecha: سمت راست)', 'A2'),
    ('delante', 'adv', 'جلو (delante de: جلوی)', 'A2'), ('detrás', 'adv', 'پشت (detrás de: پشتِ)', 'A2'),
    ('dentro', 'adv', 'داخل (dentro de: داخلِ)', 'A2'), ('ayer', 'adv', 'دیروز', 'A2'),
    ('temprano', 'adv', 'زود', 'A2'), ('el cumpleaños', 'n', 'تولد (جشن)', 'A2'),
    # states, people
    ('cansado', 'adj', 'خسته', ''), ('enfermo', 'adj', 'بیمار', 'A2'), ('la sed', 'n', 'تشنگی (tener sed: تشنه بودن)', 'B1'),
    ('casado', 'adj', 'متأهل', ''), ('iraní', 'adj', 'ایرانی', ''), ('ucraniano', 'adj', 'اوکراینی', ''),
    # home, objects
    ('la ducha', 'n', 'دوش', 'A2'), ('el dormitorio', 'n', 'اتاق خواب', 'A2'), ('la nevera', 'n', 'یخچال', 'A2'),
    ('el sofá', 'n', 'کاناپه', 'A2'), ('el armario', 'n', 'کمد', 'A2'), ('el reloj', 'n', 'ساعت (مچی یا دیواری)', 'A2'),
    ('la taza', 'n', 'فنجان', 'A2'), ('la moto', 'n', 'موتورسیکلت', 'A2'), ('el bolígrafo', 'n', 'خودکار', 'A2'),
    ('el diccionario', 'n', 'فرهنگ لغت', 'A2'), ('el lápiz', 'n', 'مداد', 'B1'), ('el cuaderno', 'n', 'دفتر', 'B1'),
    ('el euro', 'n', 'یورو', 'A2'),
    # clothes, body
    ('la camisa', 'n', 'پیراهن', 'A2'), ('la falda', 'n', 'دامن', 'A2'), ('el vestido', 'n', 'لباس زنانه (پیراهن بلند)', 'A2'),
    ('el abrigo', 'n', 'پالتو', 'B1'), ('la pierna', 'n', 'پا (ساق)', 'A2'), ('la oreja', 'n', 'گوش', 'A2'),
    ('el diente', 'n', 'دندان', 'A2'), ('el estómago', 'n', 'معده؛ شکم', 'A2'), ('la nariz', 'n', 'بینی', 'B1'),
    # food
    ('la manzana', 'n', 'سیب', 'A2'), ('el zumo', 'n', 'آب‌میوه (در اسپانیا)', 'A2'), ('la fruta', 'n', 'میوه', ''),
    ('el limón', 'n', 'لیمو', 'A2'), ('el té', 'n', 'چای', 'A2'), ('el almuerzo', 'n', 'ناهار؛ میان‌وعده ظهر', 'A2'),
    ('el plátano', 'n', 'موز', 'B1'), ('la cebolla', 'n', 'پیاز', 'A2'), ('el pastel', 'n', 'کیک؛ شیرینی', 'A2'),
]

# Where additions enter the learning order (ELELex entries keep their frequency
# rank 0..1248). Courtesy words, pronouns and question words come very early,
# numbers and calendar words spread over the first few hundred cards.
def _spread(terms, start, step):
    return {t: start + i * step for i, t in enumerate(terms)}


RANK = {}
RANK.update(_spread(['por favor', 'perdón', 'de nada', 'buenos días', 'buenas noches', 'hasta luego', 'llamarse',
                     'ella', '¿cómo?', '¿por qué?', '¿cuándo?', '¿cuál?', 'ustedes', 'te', 'le', 'nos', 'os', 'les'],
                    3.5, 3))
RANK.update(_spread(['cero', 'dos', 'tres', 'cuatro', 'cinco', 'seis', 'siete', 'ocho', 'nueve', 'diez'], 60.5, 2))
RANK.update(_spread(['el lunes', 'el martes', 'el miércoles', 'el jueves', 'el viernes', 'el domingo', 'el fin de semana'], 100.5, 2))
RANK.update(_spread(['once', 'doce', 'trece', 'catorce', 'quince', 'dieciséis', 'diecisiete', 'dieciocho', 'diecinueve', 'veinte'], 150.5, 3))
RANK.update(_spread(['amarillo', 'marrón', 'la izquierda', 'la derecha', 'delante', 'detrás', 'dentro', 'ayer', 'temprano',
                     'el cumpleaños', 'cansado', 'enfermo', 'la sed', 'casado', 'iraní', 'ucraniano'], 190.5, 4))
RANK.update(_spread(['enero', 'febrero', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre',
                     'noviembre', 'diciembre', 'el otoño'], 260.5, 3))
RANK.update(_spread(['treinta', 'cuarenta', 'cincuenta', 'sesenta', 'setenta', 'ochenta', 'noventa', 'cien', 'mil'], 330.5, 4))
RANK.update(_spread(['la ducha', 'el dormitorio', 'la nevera', 'el sofá', 'el armario', 'el reloj', 'la taza', 'la moto',
                     'el bolígrafo', 'el diccionario', 'el lápiz', 'el cuaderno', 'el euro', 'la camisa', 'la falda',
                     'el vestido', 'el abrigo', 'la pierna', 'la oreja', 'el diente', 'el estómago', 'la nariz',
                     'la manzana', 'el zumo', 'la fruta', 'el limón', 'el té', 'el almuerzo', 'el plátano', 'la cebolla',
                     'el pastel'], 380.5, 11))

# a few ELELex entries that a beginner needs on day one
RANK_LEMMA = {'hola': 2.5, 'gracia': 4.2, 'adiós': 8.5, 'sí': 5.5}

PRIORITY = ['v', 'adj', 'det', 'prep', 'conj', 'pron', 'adv', 'interj', 'num', 'n']
FA_POS = {'اسم': 'n', 'فعل': 'v', 'صفت': 'adj', 'قید': 'adv', 'حرف اضافه': 'prep', 'حرف ربط': 'conj',
          'ضمیر': 'pron', 'معرف': 'det', 'صوت': 'interj', 'عدد': 'num'}
ARTICLES = ('el ', 'la ', 'los ', 'las ', 'el/la ')


def pos_of(term, labels):
    if term.startswith(ARTICLES):
        return 'n'
    codes = [FA_POS[x.strip()] for x in labels.split('،') if x.strip() in FA_POS]
    for p in PRIORITY:
        if p in codes:
            return p
    return 'n'


FEM_NAT = {'español': 'española', 'inglés': 'inglesa', 'francés': 'francesa', 'alemán': 'alemana',
           'portugués': 'portuguesa', 'japonés': 'japonesa', 'ucraniano': 'ucraniana', 'italiano': 'italiana',
           'chino': 'china', 'brasileño': 'brasileña', 'europeo': 'europea'}


def with_feminine(term, pos):
    """Adjectives are shown in both genders: 'nuevo, nueva'."""
    if pos != 'adj' or ',' in term or ' ' in term:
        return term
    if term in FEM_NAT:
        return f'{term}, {FEM_NAT[term]}'
    if term.endswith('o'):
        return f'{term}, {term[:-1]}a'
    return term


def main():
    data = json.load(open(SRC, encoding='utf-8'))
    rows, seen = [], set()
    known = {w[0] for lv in data.values() for w in lv}
    for e in EXCLUDE:
        if e not in known:
            sys.exit(f'EXCLUDE entry not in source: {e}')
    for k in REWRITE:
        if k not in known:
            sys.exit(f'REWRITE entry not in source: {k}')
    for rank, (lemma, term, fa, labels) in enumerate(data['A1']):
        if lemma in EXCLUDE:
            continue
        rw = REWRITE.get(lemma, {})
        t = rw.get('term', term)
        p = rw.get('pos') or pos_of(t, labels)
        t = with_feminine(t, p)
        rows.append((RANK_LEMMA.get(lemma, rank), (lemma, t, p, rw.get('fa', fa), 'ELELex A1')))
        seen.add(lemma)
    for term, p, fa, src in ADD:
        key = term.replace('¿', '').replace('?', '').replace('el ', '', 1).replace('la ', '', 1)
        if key in seen:
            sys.exit(f'duplicate addition: {term}')
        if term not in RANK:
            sys.exit(f'no learning-order rank for addition: {term}')
        seen.add(key)
        rows.append((RANK[term], (key, with_feminine(term, p), p, fa, f'ELELex {src}' if src else 'added')))
    rows.sort(key=lambda r: r[0])     # the file order is the order new cards are introduced
    rows = [r for _, r in rows]
    os.makedirs(os.path.dirname(OUT), exist_ok=True)
    with open(OUT, 'w', encoding='utf-8') as f:
        for r in rows:
            f.write('\t'.join(r) + '\n')
    print(f'{len(rows)} rows (target {TARGET}); excluded {len(EXCLUDE)}; added {len(ADD)}')


if __name__ == '__main__':
    main()
