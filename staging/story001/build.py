# Builds story.json and vocabulary.json from the supplied text (source/story.txt), verbatim except FIXES.
import io, json, re
from questions import QUESTIONS
FIXES = [  # German review: (old, new) pairs, German and matching English only
    ('Sein Vater arbeitet damals am Bahnhof.', 'Sein Vater hat damals am Bahnhof gearbeitet.'),
    ('His father works at the station back then.', 'His father worked at the station back then.'),
    ('„Dein Zug kommt jetzt!“', '„Ihr Zug kommt jetzt!“'),
    ('تبتسم المرأة وتقول: «', 'تبتسم المرأة.\n\n«'),  # split so Arabic lines up with German
    # Arabic punctuation only: one comma becomes a full stop so each line matches one German sentence.
    ('وشاحًا أحمر،', 'وشاحًا أحمر.'),
    ('التاسعة والربع،', 'التاسعة والربع.'),
    ('على مقعد،', 'على مقعد.'),
    ('للحظة،', 'للحظة.'),
    ('الرجل المسن،', 'الرجل المسن.'),
    ('في الصورة،', 'في الصورة.'),
    ('قطاره متأخر،', 'قطاره متأخر.'),
    ('غرفة المعيشة مضاء،', 'غرفة المعيشة مضاء.'),
    ('فريدريش زوجي،', 'فريدريش زوجي.'),
    ('إلى المنزل،', 'إلى المنزل.'),
    ('يشكر فريدريش لوكاس،', 'يشكر فريدريش لوكاس.'),
    ('إلى القطار،', 'إلى القطار.'),
    ('إلى برلين فحسب،', 'إلى برلين فحسب.'),
    ('تعمل هناك شابة تُدعى إيما.', 'تعمل هناك شابة. تُدعى إيما.'),
]
text = io.open('source/story.txt', encoding='utf-8').read()
for old, new in FIXES:
    assert text.count(old) == 1, old
    text = text.replace(old, new)
NOW = '2026-12-14T00:00:00Z'
ids = {'die Tasche': 'a1-tasche'}
def slug(de):
    s = de.lower()
    for a, b in (('ä', 'ae'), ('ö', 'oe'), ('ü', 'ue'), ('ß', 'ss'), (' ', '-')): s = s.replace(a, b)
    return 's001-' + s
chapters, vocabulary = [], []
parts = re.split(r'^Kapitel (\d) — (.+)$', text, flags=re.M)
for n, name, body in zip(parts[1::3], parts[2::3], parts[3::3]):
    body, table = body.split('\nVocabulary\n')
    head, rest = body.split('\nDEUTSCH\n')
    de, rest = rest.split('\nENGLISH\n'); en, ar = rest.split('\nالعربية\n')
    blocks = [[p.strip() for p in x.strip().split('\n\n')] for x in (de, en, ar)]
    assert len(blocks[0]) == len(blocks[1]) == len(blocks[2]), (n, [len(b) for b in blocks])
    words = []
    for row in table.strip().split('\n')[1:]:
        cells = row.split('\t')
        if len(cells) != 4: break
        word, plural, meaning, arabic = (c.strip() for c in cells)
        wid = ids.get(word) or slug(word); words.append(wid)
        if wid in ids.values(): continue
        m = re.match(r'(der|die|das) (.+)', word)
        entry = {'kind': 'vocabulary', 'id': wid, 'category': 'mystery', 'level': 'A1', 'status': 'published', 'publishedAt': NOW,
                 'de': m.group(2) if m else word, 'en': meaning, 'ar': arabic}
        if m: entry['article'] = m.group(1)
        if plural != '—': entry['plural'] = plural
        vocabulary.append(entry)
    chapters.append({'id': 'kapitel-' + n, 'title': name.strip(),
                     'paragraphs': [dict(de=d, en=e, ar=a) for d, e, a in zip(*blocks)],
                     'wordIds': words, 'questions': QUESTIONS[int(n) - 1]})
assert len(chapters) == 4 and sum(len(c['wordIds']) for c in chapters) == 40
chars = [len(c['title']) + 2 + sum(len(p['de']) + 2 for p in c['paragraphs']) for c in chapters]
count = sum(len(p['de'].split()) for c in chapters for p in c['paragraphs'])
story = {'kind': 'stories', 'id': 'story-001-der-alte-bahnhof', 'category': 'mystery', 'level': 'A1', 'status': 'published',
         'publishedAt': NOW, 'featured': True, 'title': 'Der alte Bahnhof', 'access': 'free',
         'description': {'en': 'Lukas is waiting for a late train when a stranger leaves a black bag beside him. A STIMME Original mystery.',
                         'ar': 'ينتظر لوكاس قطاره المتأخر، فيترك رجل غريب حقيبة سوداء بجانبه. قصة غموض أصلية من STIMME.'},
         'cover': 'media/stories/story-001/v1/cover.webp', 'thumbnail': 'media/stories/story-001/v1/thumb.webp',
         'readingMinutes': max(1, round(count / 70)), 'chapters': chapters}
for name, value in (('story.json', story), ('vocabulary.json', vocabulary)):
    json.dump(value, io.open(name, 'w', encoding='utf-8'), ensure_ascii=False, indent=2)
print('chapters', len(chapters), 'paragraphs', [len(c['paragraphs']) for c in chapters], 'new words', len(vocabulary),
      'German words', count, 'characters per chapter', chars, 'total', sum(chars))
