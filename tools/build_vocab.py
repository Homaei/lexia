"""Build vocab/<level>.json from the curated base list, the gloss files and the notes.

Inputs, per level (a1, a2, ...):
  tools/work/<lv>_base.tsv     key, term, pos, fa, source   (made by curate_<lv>.py)
  tools/data/<lv>_gloss_*.tsv  key|en|pt|uk[|pos]          (pos overrides the base pos)
  tools/data/<lv>_notes.tsv    key|lang|note               (false friends, Spain vs Latin America)

Output: vocab/<lv>.json
Run:    python3 tools/curate_a1.py && python3 tools/curate_a2.py && python3 tools/build_vocab.py
"""
import glob
import json
import os
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)
LANGS = ('fa', 'en', 'pt', 'uk')
POS = {'n', 'v', 'adj', 'adv', 'prep', 'conj', 'pron', 'det', 'interj', 'num', 'phr'}


def build(level):
    lv = level.lower()
    base = []
    with open(os.path.join(HERE, 'work', f'{lv}_base.tsv'), encoding='utf-8') as f:
        for line in f:
            key, term, pos, fa, src = line.rstrip('\n').split('\t')
            base.append(dict(key=key, term=term, pos=pos, fa=fa, src=src))
    gloss = {}
    for path in sorted(glob.glob(os.path.join(HERE, 'data', f'{lv}_gloss_*.tsv'))):
        with open(path, encoding='utf-8') as f:
            for n, line in enumerate(f, 1):
                line = line.rstrip('\n')
                if not line:
                    continue
                parts = line.split('|')
                if len(parts) not in (4, 5) or not all(p.strip() for p in parts):
                    sys.exit(f'{path}:{n}: bad line: {line}')
                if parts[0] in gloss:
                    sys.exit(f'{path}:{n}: duplicate key {parts[0]}')
                gloss[parts[0]] = parts[1:]
    notes = {}
    npath = os.path.join(HERE, 'data', f'{lv}_notes.tsv')
    if os.path.exists(npath):
        with open(npath, encoding='utf-8') as f:
            for n, line in enumerate(f, 1):
                line = line.rstrip('\n')
                if not line:
                    continue
                key, lang, text = line.split('|', 2)
                if lang not in LANGS:
                    sys.exit(f'{npath}:{n}: unknown language {lang}')
                notes.setdefault(key, {})[lang] = text
    keys = [b['key'] for b in base]
    missing = [k for k in keys if k not in gloss]
    extra = [k for k in gloss if k not in set(keys)]
    bad_notes = [k for k in notes if k not in set(keys)]
    if missing or extra or bad_notes:
        sys.exit(f'missing glosses: {missing}\nextra glosses: {extra}\nnotes for unknown keys: {bad_notes}')
    words = []
    for b in base:
        g = gloss[b['key']]
        pos = g[3] if len(g) == 4 else b['pos']
        if pos not in POS:
            sys.exit(f'bad pos {pos} for {b["key"]}')
        row = [b['key'], b['term'], pos, b['fa'], g[0], g[1], g[2]]
        if b['key'] in notes:
            row.append(notes[b['key']])
        words.append(row)
    out = {
        'level': level,
        'fields': ['id', 'es', 'pos', 'fa', 'en', 'pt', 'uk', 'notes?'],
        'words': words,
    }
    os.makedirs(os.path.join(ROOT, 'vocab'), exist_ok=True)
    with open(os.path.join(ROOT, 'vocab', f'{lv}.json'), 'w', encoding='utf-8') as f:
        json.dump(out, f, ensure_ascii=False, separators=(',', ':'))
    print(f'{level}: {len(words)} words, {sum(len(v) for v in notes.values())} notes')


if __name__ == '__main__':
    levels = sys.argv[1:] or [lv for lv in ('A1', 'A2', 'B1') if os.path.exists(os.path.join(HERE, 'work', f'{lv.lower()}_base.tsv'))]
    seen = {}
    for lv in levels:
        build(lv)
    # a word id must belong to one level only: progress is stored per id
    for lv in levels:
        for row in json.load(open(os.path.join(ROOT, 'vocab', f'{lv.lower()}.json'), encoding='utf-8'))['words']:
            if row[0] in seen:
                sys.exit(f'id {row[0]} is in both {seen[row[0]]} and {lv}')
            seen[row[0]] = lv
