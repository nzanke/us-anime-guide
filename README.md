# アメリカのアニメ番組表

https://nzanke.github.io/us-anime-guide/

- `docs/index.html`：ネットワーク番組の番組表（土日の朝・昼／ゴールデン）
- `docs/syndication.html`：シンジケーション・ケーブルの番組の一覧
- `docs/specials.html`：特番の一覧

## 直し方

`data/` のCSVを直して `python3 scripts/build.py` を動かすと、`docs/` のデータと版番号（`?v=`、`data-v`、`version.txt`）がまとめて新しくなる。HTML・CSS・JSだけを直したときも、公開前に必ず動かす。

| ファイル | 内容 |
|---|---|
| programs.csv | 番組（題・制作会社・元・IMDb）。ja_is_translation=1 は私訳（＊） |
| weekend.csv | 土日の枠（曜日・時刻・始まりと終わりの月。rerun=1 は再放送と判定したもの） |
| primetime.csv | ゴールデンの枠（シーズンの開始年と、秋／春夏）。note が「外」のものは同じ枠のほかの番組を優先 |
| syndication.csv | シンジケーション・ケーブル |
| specials.csv | 特番（最初の放送） |

出典：Shapiro（1989、1992）、Erickson（1995）、Woolery（1989）、ウィキペディア英語版の編成表（CC BY-SA 4.0）、IMDb。
