# Builds release/: story feed plus a merged vocabulary feed (café test words + podcast words + story words).
import io, json, os, shutil, urllib.request
B = 'https://pub-15a6c44f3f82412f8d22ce0e8574c441.r2.dev'
TEST = 'release/test/story-001/v1'
def get(url): return json.load(urllib.request.urlopen(urllib.request.Request(url, headers={'user-agent': 'story-release/1'}), timeout=30))
def put(path, value):
    os.makedirs(os.path.dirname(path), exist_ok=True)
    json.dump(value, io.open(path, 'w', encoding='utf-8'), ensure_ascii=False, indent=2)
story = json.load(io.open('story.json', encoding='utf-8'))
for i, c in enumerate(story['chapters'], 1):
    c['recording'] = json.load(io.open('.work/recording-%d.json' % i, encoding='utf-8'))
mystery = {'id': 'mystery', 'title': {'en': 'Mystery & Everyday Life', 'ar': 'الغموض والحياة اليومية'}, 'cover': story['cover']}
categories, words = [], {}
for root in ('/test/speak/cafe-001/v1', ''):
    feed = get(B + root + '/libraries/vocabulary/latest.json')
    categories += [c for c in feed['categories'] if c['id'] not in [x['id'] for x in categories]]
    for page in range(1, feed['pages'] + 1):
        for w in get('%s%s/libraries/vocabulary/v%d/%d.json' % (B, root, feed['version'], page)): words.setdefault(w['id'], w)
for w in json.load(io.open('vocabulary.json', encoding='utf-8')): words.setdefault(w['id'], w)
rows = list(words.values()); categories.append(mystery)
pages = [rows[i:i + 50] for i in range(0, len(rows), 50)]
put(TEST + '/libraries/vocabulary/latest.json', {'schema': 1, 'stream': 'vocabulary', 'version': 1, 'categories': categories, 'pages': len(pages)})
for n, page in enumerate(pages, 1): put(TEST + '/libraries/vocabulary/v1/%d.json' % n, page)
put(TEST + '/libraries/stories/latest.json', {'schema': 1, 'stream': 'stories', 'version': 1, 'categories': [mystery], 'pages': 1})
put(TEST + '/libraries/stories/v1/1.json', [story])
media = 'release/media/stories/story-001/v1'
os.makedirs(media, exist_ok=True)
for name in ('cover.webp', 'thumb.webp', 'chapter-1.mp3', 'chapter-2.mp3', 'chapter-3.mp3', 'chapter-4.mp3'):
    shutil.copy('media/' + name, media + '/' + name)
# Existing café media is only copied so the local validator can resolve it; it is not uploaded again.
def walk(v):
    if isinstance(v, dict):
        for k, x in v.items():
            if k in ('audio', 'cover') and isinstance(x, str) and x.startswith('media/'):
                for base in ('release', TEST):
                    target = base + '/' + x
                    if not os.path.exists(target):
                        source = '../speak/cafe-001/v1/' + x
                        if not os.path.exists(source): source = 'release/' + x
                        os.makedirs(os.path.dirname(target), exist_ok=True); shutil.copy(source, target)
            walk(x)
    elif isinstance(v, list):
        for x in v: walk(x)
walk(rows); walk(categories); walk(story)
print('words', len(rows), 'pages', len(pages))
