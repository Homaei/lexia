"""Build vocab/phrases.json from tools/data/phrases_<level>.tsv and phrases_notes.tsv.

Each line: phrase|example|fa|en|pt|uk|ex_fa|ex_en|ex_pt|ex_uk
  phrase: the collocation with the word to recall in [brackets], e.g. [tener] hambre
  example: a sentence with the collocation in {braces}
Run: python3 tools/build_phrases.py
"""
import json
import os
import re
import sys
import unicodedata

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)
LANGS = ('fa', 'en', 'pt', 'uk')


def plain(phrase):
    return re.sub(r'[\[\]]', '', phrase)


def slug(phrase):
    s = unicodedata.normalize('NFD', plain(phrase).lower())
    s = ''.join(c for c in s if unicodedata.category(c) != 'Mn')
    return re.sub(r'[^a-z0-9]+', '-', s).strip('-')


def interleave(rows):
    """Order new cards round-robin by the gap word, so the same answer never comes twice
    in a row and rivals (tengo frío / hace frío) are introduced apart."""
    groups = {}
    for r in rows:
        groups.setdefault(re.search(r'\[([^\]]+)\]', r[1]).group(1), []).append(r)
    out, lists = [], list(groups.values())
    while any(lists):
        for g in lists:
            if g:
                out.append(g.pop(0))
    return out


def main():
    notes = {}
    with open(os.path.join(HERE, 'data', 'phrases_notes.tsv'), encoding='utf-8') as f:
        for n, line in enumerate(f, 1):
            line = line.rstrip('\n')
            if not line:
                continue
            key, lang, text = line.split('|', 2)
            if lang not in LANGS:
                sys.exit(f'notes:{n}: unknown language {lang}')
            notes.setdefault(key, {})[lang] = text
    levels, ids, seen_plain = {}, set(), set()
    for lv in ('A1', 'A2', 'B1'):
        rows = []
        path = os.path.join(HERE, 'data', f'phrases_{lv.lower()}.tsv')
        with open(path, encoding='utf-8') as f:
            for n, line in enumerate(f, 1):
                line = line.rstrip('\n')
                if not line:
                    continue
                parts = line.split('|')
                if len(parts) != 10 or not all(p.strip() for p in parts):
                    sys.exit(f'{path}:{n}: expected 10 non-empty fields, got {len(parts)}')
                phrase, example = parts[0], parts[1]
                if len(re.findall(r'\[[^\]]+\]', phrase)) != 1:
                    sys.exit(f'{path}:{n}: the phrase needs exactly one [gap]: {phrase}')
                if len(re.findall(r'\{[^}]+\}', example)) != 1:
                    sys.exit(f'{path}:{n}: the example needs exactly one {{highlight}}: {example}')
                pid = slug(phrase)
                if pid in ids:
                    sys.exit(f'{path}:{n}: duplicate phrase {plain(phrase)}')
                ids.add(pid)
                seen_plain.add(plain(phrase))
                row = [pid, phrase, example, *parts[2:6], *parts[6:10]]
                if plain(phrase) in notes:
                    row.append(notes[plain(phrase)])
                rows.append(row)
        levels[lv] = interleave(rows)
    unknown = [k for k in notes if k not in seen_plain]
    if unknown:
        sys.exit(f'notes for unknown phrases: {unknown}')
    out = {'fields': ['id', 'phrase', 'example', 'fa', 'en', 'pt', 'uk', 'ex_fa', 'ex_en', 'ex_pt', 'ex_uk', 'notes?'], 'levels': levels}
    with open(os.path.join(ROOT, 'vocab', 'phrases.json'), 'w', encoding='utf-8') as f:
        json.dump(out, f, ensure_ascii=False, separators=(',', ':'))
    print(', '.join(f'{lv}: {len(r)}' for lv, r in levels.items()), f'| notes for {len(notes)} phrases')


if __name__ == '__main__':
    main()
