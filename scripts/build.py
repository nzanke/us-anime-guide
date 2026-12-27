#!/usr/bin/env python3
"""data/*.csv からサイトのデータ（docs/*.json）を作り、版番号を付け替える。
使い方：python3 scripts/build.py"""
import csv, json, re, collections, datetime, pathlib
ROOT = pathlib.Path(__file__).resolve().parent.parent
D, OUT = ROOT / 'data', ROOT / 'docs'
R = lambda f: list(csv.DictReader(open(D / f, encoding='utf-8-sig')))
NETS = ['ABC', 'CBS', 'NBC', 'フォックス', 'WB', 'UPN']
P = {r['title_en']: r for r in R('programs.csv')}
progs, ids = {}, {}
def rounded(v):      # 上から2桁目を四捨五入した概数
    v = int(v or 0)
    if v <= 0: return 0
    m = 10 ** (len(str(v)) - 1)
    return (v + m // 2) // m * m
def pid(en, net, re_):
    k = (en, net, bool(re_))
    if k not in ids:
        i = ids[k] = 'p%d' % (len(ids) + 1); r = P[en]
        progs[i] = dict(t=r['title_ja'] + ('（再）' if re_ else ''), en=en.replace('’', "'"), st=net, pv=1 if r['ja_is_translation'] else 0,
                        studio=r['studio'], origin=r['origin'], v=rounded(r['imdb_votes']), imdb=r['imdb_id'], note=r['note'],
                        y0=r['start_year'], y1=r['end_year'], runs=[])
    return ids[k]
num = lambda ym: int(ym[:4]) * 12 + int(ym[5:7]) - 1
def half(m):         # 通し月 → 通しの半期（秋＝9〜12月、春夏＝1〜8月）
    y, k = divmod(m, 12)
    return y * 2 if k >= 8 else (y - 1) * 2 + 1
def hrange(h):
    y = h // 2
    return (y * 12 + 8, y * 12 + 11) if h % 2 == 0 else ((y + 1) * 12, (y + 1) * 12 + 7)
grid = {'土日': collections.defaultdict(list), 'ゴールデン': collections.defaultdict(list)}
hm = lambda s: int(s[:2]) * 60 + int(s[3:5])
tm = lambda m: '%d:%02d' % (m // 60, m % 60)
for r in R('weekend.csv'):
    p = pid(r['title_en'], r['network'], r['rerun']); a, b = num(r['from_ym']), num(r['to_ym'])
    s, n = hm(r['start']), int(r['minutes'])
    progs[p]['runs'].append([r['day'], tm(s), tm(s + n), r['from_ym'], r['to_ym'], r['page']])
    for h in range(half(a), half(b) + 1):
        x, y = hrange(h); mon = min(b, y) - max(a, x) + 1
        for q in range(s, s + n, 30): grid['土日'][(h, r['day'], tm(q), r['network'])].append((mon, p))
pt = collections.defaultdict(list)
for r in R('primetime.csv'):
    p = pid(r['title_en'], r['network'], r['rerun']); h = int(r['season']) * 2 + (r['half'] == '春夏')
    r['time'] = tm(hm(r['time'].zfill(5)) + 720)   # CSVは午後の時刻なので24時間表記に直す
    pt[p, r['day'], r['time']].append(h)
    grid['ゴールデン'][(h, r['day'], r['time'], r['network'])].append((0 if r['note'] == '外' else 9, p))
    if r['note'] not in ('', '外') and r['note'] not in progs[p]['note']: progs[p]['note'] = (progs[p]['note'] + '。' + r['note']).strip('。')
lab = lambda h: '%d年秋' % (h // 2) if h % 2 == 0 else '%d年春夏' % (h // 2 + 1)
for (p, d, t), hs in sorted(pt.items(), key=lambda z: (min(z[1]), z[0])):
    hs = sorted(set(hs)); i = 0
    while i < len(hs):
        j = i
        while j + 1 < len(hs) and hs[j + 1] == hs[j] + 1: j += 1
        progs[p]['runs'].append([d, t, '', lab(hs[i]), lab(hs[j]), '']); i = j + 1
tables = []
def decade(kind, tid, y0, y1, label):
    g = grid[kind]; h0, h1 = y0 * 2, y1 * 2 + 1; rows = {}; placed = set(); seen = set()
    for (h, d, t, n), v in g.items():
        if not h0 <= h <= h1: continue
        # 再放送と新作が同じ枠にあれば新作を先に、次に長く放送されたほうを入れる
        v = sorted(v, key=lambda z: (-z[0], '（再）' in progs[z[1]]['t']))
        seen |= {z[1] for z in v}; rows.setdefault((d, t, n), {})[h] = v[0][1]; placed.add(v[0][1])
    dk = '月火水木金土日'; key = lambda k: (dk.index(k[0]), int(k[1].split(':')[0]) * 60 + int(k[1].split(':')[1]), NETS.index(k[2]))
    out = []
    for k in sorted(rows, key=key):
        cells = []
        for h in range(h0, h1 + 1):
            p = rows[k].get(h)
            if cells and cells[-1]['p'] == p and p: cells[-1]['n'] += 1
            else: cells.append({'p': p, 'n': 1})
        out.append({'day': k[0], 'time': k[1], 'cells': cells})
    tables.append({'id': tid, 'kind': kind, 'label': label, 'y0': y0, 'y1': y1, 'rows': out, 'out': sorted(seen - placed)})
decade('土日', 'w60', 1959, 1969, '60年代'); decade('土日', 'w70', 1970, 1979, '70年代'); decade('土日', 'w80', 1980, 1989, '80年代')
for y in range(1960, 2030, 10): decade('ゴールデン', 'g%02d' % (y % 100), y, min(y + 9, 2026), '%02d年代' % (y % 100))
# 曜日・時刻の記録がない番組は「表に入らなかった番組」へ
have = {k[0] for k in ids}
for en, r in P.items():
    if en in have or not r['network'] or not r['start_year']: continue
    y = int(r['start_year']); p = pid(en, r['network'], '')
    progs[p]['s'] = y
    kind = 'ゴールデン' if en in ('CBS Cartoon Theatre', 'Gerald McBoing-Boing Show', 'This Is America, Charlie Brown') else '土日'
    t = [x for x in tables if x['kind'] == kind and (x['y0'] <= y <= x['y1'] or (y < 1959 and x['label'] == '60年代'))][0]
    t['out'].append(p)
for t in tables: t['out'].sort(key=lambda p: (progs[p]['y0'] or progs[p]['runs'][0][3], p))
today = datetime.date.today()
gen = '%d年%d月%d日' % (today.year, today.month, today.day)
dump = lambda f, o: (OUT / f).write_text(json.dumps(o, ensure_ascii=False, separators=(',', ':')), encoding='utf-8')
dump('data.json', dict(generated=gen, stations=NETS, tables=tables, programs=progs))
# 一覧ページ
split = lambda s: [x for x in re.split(r'、|ほか', s) if x and x != '—']
OG = lambda s: s if s in ('オリジナル', '玩具・商品', '漫画', '小説・童話など', '劇場用短編', '映画', '') else 'その他'
syn = [dict(t=r['title_ja'], en=r['title_en'], pv=1 if '私訳' in r['note'] else 0, y0=int(r['start_year']), y1=r['end_year'], net=r['network'],
            studio=r['studio'].replace('—', ''), ss=split(r['studio']), origin=r['origin'], og=OG(r['origin']), jp=1 if '日本製' in r['group'] else 0,
            v=rounded(r['imdb_votes']), sv=int(r['imdb_votes'] or 0), imdb=r['imdb_id'], note=re.sub(r'題は私訳[。、；; ]*', '', r['note']).strip())
       for r in R('syndication.csv')]
SE = [('チャーリー・ブラウン', 'スヌーピーとチャーリー・ブラウン', 'Charlie Brown|Snoopy'), ('', 'ドクター・スース', 'Dr. Seuss|Grinch'), ('', 'バッグス・バニー', 'Bugs|Daffy|Rabbit in King'), ('', 'ガーフィールド', 'Garfield'),
      ('', 'フリントストーン', 'Flintstone'), ('', 'スマーフ', 'Smurf'), ('', 'ストロベリー・ショートケーキ', 'Strawberry'), ('', 'ベレンスタイン・ベアーズ', 'Berenstain'), ('', 'ピンクパンサー', 'Pink Panther'), ('', 'ディズニーのキャラクター', 'Donald|Mickey|Goofy|Winnie|Disney'), ('', 'デイビーとゴライアス', 'ZZZ')]
def series(r):
    if 'ゴライアス' in r['title_ja']: return 'デイビーとゴライアス'
    if 'プーさん' in r['title_ja']: return 'ディズニーのキャラクター'
    return next((b for a, b, x in SE if (a and a in r['title_ja']) or re.search(x, r['title_en'])), '')
spe = [dict(t=r['title_ja'], en=r['title_en'], pv=1 if r['ja_is_translation'] else 0, y0=int(r['year']), d=r['date'], w=r['day'], net=r['network'],
            s=r['start'], e=r['end'], slot=r['slot'], cat=r['category'], studio=r['studio'], ss=split(r['studio']), se=series(r),
            v=rounded(r['imdb_votes']), sv=int(r['imdb_votes'] or 0), imdb=r['imdb_id'], pg=r['page'], note=r['note']) for r in R('specials.csv')]
dump('lists.json', dict(generated=gen, syndication=syn, specials=spe))
# 版番号：HTML の ?v= と data-v、version.txt をそろえる（古い版を読んだままにしない）
v = datetime.datetime.now(datetime.timezone.utc).strftime('%Y%m%d%H%M%S')
for f in OUT.glob('*.html'):
    s = f.read_text(encoding='utf-8'); s = re.sub(r'\?v=\w*', '?v=' + v, s); s = re.sub(r'data-v="\w*"', 'data-v="%s"' % v, s); f.write_text(s, encoding='utf-8')
(OUT / 'version.txt').write_text(v); (OUT / '.nojekyll').write_text('')
print(v, len(progs), [(t['id'], len(t['rows']), len(t['out'])) for t in tables], len(syn), len(spe))
print('同じ枠に2番組', [(progs[p]['t'], t['id']) for t in tables for p in t['out']])
