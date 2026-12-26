(() => {
  'use strict';
  const $ = i => document.getElementById(i), SPE = document.body.classList.contains('spe');
  const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
  const COL = {'ABC':'--a-ab','CBS':'--a-cb','NBC':'--a-nb'}, SHORT = {'シンジケーション':'シンジ','Showtime':'SHO','Disney':'DIS'};
  const CATS = ['クリスマス', 'ハロウィーン', '感謝祭', 'イースター', 'バレンタイン', 'その他の記念日', '小説・童話・絵本など', 'シリーズもの・キャラクター', 'その他'];
  const NETS = ['ABC', 'CBS', 'NBC', 'シンジケーション', 'PBS', 'HBO', 'Showtime', 'Disney', 'CBC', 'CTV'], SLOTS = ['ゴールデン', '昼・夕方', '朝', '夜', '局ごと', 'ケーブル'];
  const KINDS = ['シンジケーション（アメリカなど）', 'シンジケーション（日本製）', 'ケーブル・公共放送'];
  const kind = x => x.net !== 'シンジケーション' ? KINDS[2] : x.jp ? KINDS[1] : KINDS[0];
  const ERA = ['50年代以前', '60年代', '70年代', '80年代'], era = x => x.y0 < 1960 ? ERA[0] : String(x.y0)[2] + '0年代';
  const idx = (a, v) => (a.indexOf(v) + 1) || 99;
  // 種類ごとのまとまり（並べ替えていないとき）
  const GROUPS = SPE ? CATS.map(c => [c, x => x.cat === c]) : KINDS.map(k => [k, x => kind(x) === k]);
  // 絞り込み：[キー, 見出し, 値, 並び順（なければ多い順に選択欄で）]
  const F = SPE ? [['c', '題材', x => [x.cat], CATS], ['n', '局', x => [x.net], NETS], ['t', '時間帯', x => [x.slot], SLOTS], ['r', 'シリーズ', x => [x.se]], ['s', '制作会社', x => x.ss]]
    : [['k', '種類', x => [kind(x)], KINDS], ['o', '元になったもの', x => [x.og], ['オリジナル', '玩具・商品', '漫画', '小説・童話など', '劇場用短編', '映画', 'その他']], ['s', '制作会社', x => x.ss]];
  let L = [], sel = {}, so = {k: '', r: 0}, CO = {};
  const day = x => x.d || x.y0 + '-99', cmp = (a, b) => a < b ? -1 : a > b ? 1 : 0, ja = (a, b) => a.localeCompare(b, 'ja');
  // 並べ替え：[見出し, [1回目, 2回目の説明], 値, 比べ方]。値が空なら常に最後
  const SO = {
    y: [SPE ? '放送日' : '放送年', ['古い順', '新しい順'], day],
    ...(SPE ? {n: ['局', ['局ごと', '局ごと（逆順）'], x => idx(NETS, x.net)], t: ['時間帯', ['時間帯ごと', '時間帯ごと（逆順）'], x => idx(SLOTS, x.slot)]} : {}),
    nm: ['題', ['五十音順', '五十音の逆順'], x => x.t, ja],
    s: ['制作会社', ['本数の多い会社から', '本数の少ない会社から'], x => x.ss[0] ? String(1000 - CO[x.ss[0]]) + x.ss[0] : null],
    ...(SPE ? {} : {o: ['元', ['元になったものごと', '元になったものごと（逆順）'], x => x.og ? idx(F[1][3], x.og) : null]}),
    v: ['IMDb', ['評価数の多い順', '評価数の少ない順'], x => x.sv ? -x.sv : null],
  };
  const pass = (x, skip) => {
    const q = $('q').value.normalize('NFKC').trim().toLowerCase();
    return (!sel.era || era(x) === sel.era) && F.every(([k, , f]) => k === skip || !sel[k] || f(x).includes(sel[k])) && (!q || q.split(/\s+/).every(w => (x.t + ' ' + x.en + ' ' + x.studio).normalize('NFKC').toLowerCase().includes(w)));
  };
  const md = d => d ? `${+d.slice(5, 7)}/${+d.slice(8)}` : '';
  const yr = x => x.y0 + (x.y1 && x.y1 != x.y0 ? '–' + String(x.y1).slice(2) : '');
  const vol = v => v >= 10000 ? v / 10000 + '万' : v ? v.toLocaleString() : '';
  const heat = v => !v ? '' : v < 100 ? 'v1' : v < 1000 ? 'v2' : v < 10000 ? 'v3' : 'v4';
  function row(x) {
    const mark = so.k && !SPE && kind(x) !== KINDS[0] ? `<i>${kind(x) === KINDS[1] ? '日本製' : 'ケーブル'}</i>` : '';
    const when = SPE ? `<span class="y">${x.y0}<small>${x.d ? '/' + md(x.d) : ''}</small></span>` : `<span class="y">${yr(x)}</span>`;
    return `<details class="b" data-i="${L.indexOf(x)}"><summary class="r">${when}`
      + (SPE ? `<span class="net" style="background:var(${COL[x.net] || '--a-ot'})" title="${esc(x.net)}"><span>${esc(x.net)}</span><em>${esc(SHORT[x.net] || x.net)}</em></span><span class="x tm">${esc(x.slot)}</span>` : '')
      + `<span class="t">${esc(x.t)}${x.pv ? '＊' : ''}${mark}</span><span class="x co" title="${esc(x.studio)}">${esc(x.studio)}</span>`
      + (SPE ? '' : `<span class="x og">${esc(x.origin)}</span>`)
      + `<span class="v ${heat(x.sv)}">${vol(x.v)}</span><span class="o" aria-hidden="true"></span></summary><div class="d"></div></details>`;
  }
  function body(x) {
    const r = (k, v) => v ? `<dt>${k}</dt><dd>${v}</dd>` : '';
    return '<dl>' + r('原題', esc(x.en))
      + (SPE ? r('最初の放送', `${x.y0}年${x.d ? `${+x.d.slice(5, 7)}月${+x.d.slice(8)}日` : ''}${x.w ? `（${x.w}）` : ''}${x.s ? ` ${x.s}${x.e ? '–' + x.e : ''}` : ''}　${esc(x.net)}`) + r('題材', esc(x.cat)) + r('シリーズ', esc(x.se))
             : r('放送年', x.y0 + '年' + (x.y1 && x.y1 != x.y0 ? `〜${x.y1}年` : '')) + r('放送', x.net === 'シンジケーション' ? 'シンジケーション' + (x.jp ? '（日本の番組の英語版）' : '') : esc(x.net)) + r('元', esc(x.origin)))
      + r('制作会社', esc(x.studio))
      + r('IMDb', x.imdb ? `<a href="https://www.imdb.com/title/${x.imdb}/" target="_blank" rel="noopener">${x.v ? `評価数 約${x.v.toLocaleString()}` : '作品ページ'}</a>` : '')
      + r('備考', esc(x.note)) + (SPE && x.pg ? r('出典', `ウーラリー（1989）${esc(x.pg)}頁`) : '') + '</dl>';
  }
  function heads() {
    $('head').innerHTML = Object.entries(SO).map(([k, [n, t]]) => {
      const on = so.k === k;
      return `<button type="button" class="h-${k}" data-s="${k}" aria-pressed="${on}" title="${on ? '今は' + t[so.r] : '押すと' + t[0]}">${n}<svg viewBox="0 0 8 12" aria-hidden="true"><path class="${on && so.r ? 'on' : ''}" d="M4 0 8 5H0z"/><path class="${on && !so.r ? 'on' : ''}" d="M4 12 0 7h8z"/></svg></button>`;
    }).join('') + '<span></span>';
    $('sinfo').innerHTML = so.k ? `<b>${SO[so.k][1][so.r]}</b><button type="button" id="undo">元の並びに戻す</button>` : '見出しを押すと並べ替え';
  }
  function filt() {
    const on = F.filter(([k]) => sel[k]);
    $('fb').innerHTML = '絞り込み' + (on.length ? `<b>${on.length}</b>` : '');
    $('picked').innerHTML = on.map(([k]) => `<button type="button" data-x="${k}" aria-label="${esc(sel[k])}を外す">${esc(sel[k])} ×</button>`).join('') + (on.length > 1 ? '<button type="button" class="all" data-x="">すべて外す</button>' : '');
    $('panel').innerHTML = F.map(([k, h, f, order]) => {
      const n = {}; L.filter(x => pass(x, k)).forEach(x => f(x).forEach(v => v && (n[v] = (n[v] || 0) + 1)));
      if (sel[k]) n[sel[k]] ||= 0;
      const vs = Object.keys(n).sort((a, b) => order ? idx(order, a) - idx(order, b) : n[b] - n[a] || ja(a, b));
      return `<div class="fr"><span>${h}</span><div>${order
        ? vs.map(v => `<button type="button" data-f="${k}" data-v="${esc(v)}" aria-pressed="${sel[k] === v}">${esc(v)}<small>${n[v]}</small></button>`).join('')
        : `<select data-f="${k}" aria-label="${h}"><option value="">指定なし</option>${vs.map(v => `<option value="${esc(v)}"${sel[k] === v ? ' selected' : ''}>${esc(v)}（${n[v]}）</option>`).join('')}</select>`}</div></div>`;
    }).join('');
  }
  function draw() {
    const A = L.filter(x => pass(x)).sort((a, b) => cmp(day(a), day(b)));
    let h = '';
    if (so.k) {
      const [, , f, c = cmp] = SO[so.k], d = so.r ? -1 : 1;
      A.sort((a, b) => { const x = f(a), y = f(b); return x === y ? 0 : x === null ? 1 : y === null ? -1 : c(x, y) * d; });
      h = A.map(row).join('');
    } else for (const [n, f] of GROUPS) {
      const a = A.filter(f); if (a.length) h += `<details class="g" open><summary>${n}<small>${a.length}本</small></summary>${a.map(row).join('')}</details>`;
    }
    $('sum').textContent = A.length === L.length ? `全${L.length}本` : `${A.length}本（全${L.length}本中）`;
    $('head').hidden = !A.length;
    $('list').innerHTML = h || '<p class="nohit">条件に合うものはありません。</p>';
    const p = new URLSearchParams(); ['era', ...F.map(z => z[0])].forEach(k => sel[k] && p.set(k, sel[k]));
    const q = $('q').value.trim(); if (q) p.set('q', q); if (so.k) p.set('sort', so.k + so.r);
    history.replaceState(null, '', location.pathname + location.search + (String(p) ? '#' + p : ''));
  }
  const all = () => { heads(); filt(); draw(); };
  const setF = (k, v) => { sel[k] = sel[k] === v ? '' : v; filt(); draw(); };
  $('era').onchange = e => { sel.era = e.target.value; filt(); draw(); };
  $('fb').onclick = () => { const h = $('panel').hidden; $('panel').hidden = !h; $('fb').setAttribute('aria-expanded', h); };
  $('picked').onclick = e => { const b = e.target.closest('button'); if (!b) return; if (b.dataset.x) sel[b.dataset.x] = ''; else sel = {era: sel.era}; filt(); draw(); };
  $('panel').onclick = e => { const b = e.target.closest('button'); if (b) setF(b.dataset.f, b.dataset.v); };
  $('panel').onchange = e => { sel[e.target.dataset.f] = e.target.value; filt(); draw(); };
  $('head').onclick = e => { const b = e.target.closest('button'); if (!b) return; const k = b.dataset.s; so = so.k !== k ? {k, r: 0} : so.r ? {k: '', r: 0} : {k, r: 1}; heads(); draw(); };
  $('sinfo').onclick = e => { if (e.target.id === 'undo') { so = {k: '', r: 0}; heads(); draw(); } };
  $('q').oninput = () => { filt(); draw(); };
  $('list').addEventListener('toggle', e => { const d = e.target; if (!d.matches?.('.b') || !d.open) return; const c = d.querySelector('.d'); if (!c.innerHTML) c.innerHTML = body(L[d.dataset.i]); }, true);
  // 見出しを、上に残る帯のすぐ下に止める
  const mh = () => document.documentElement.style.setProperty('--mh', document.querySelector('.masthead').offsetHeight + 'px');
  addEventListener('resize', mh); mh();
  const cp = document.querySelector('.seg [aria-current]'); cp.parentNode.scrollLeft = cp.offsetLeft - cp.parentNode.offsetLeft - 20;
  fetch('lists.json?v=' + document.documentElement.dataset.v).then(r => r.json()).then(j => {
    L = SPE ? j.specials : j.syndication; $('gen').textContent = j.generated;
    L.forEach(x => x.ss.forEach(s => CO[s] = (CO[s] || 0) + 1));
    const h = new URLSearchParams(location.hash.slice(1)); ['era', ...F.map(z => z[0])].forEach(k => { sel[k] = h.get(k) || ''; });
    $('q').value = h.get('q') || ''; const s = h.get('sort') || ''; if (SO[s.slice(0, -1)]) so = {k: s.slice(0, -1), r: +s.slice(-1)};
    $('era').innerHTML = `<option value="">すべての年代（${L.length}本）</option>` + ERA.map(e => `<option value="${e}"${sel.era === e ? ' selected' : ''}>${e}（${L.filter(x => era(x) === e).length}本）</option>`).join('');
    all();
  });
})();
