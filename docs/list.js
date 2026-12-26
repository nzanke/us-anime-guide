(() => {
  'use strict';
  const $ = s => document.querySelector(s), SPE = document.body.classList.contains('spe');
  const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
  const COL = {'ABC':'--a-ab','CBS':'--a-cb','NBC':'--a-nb'};
  const dec = x => x.y0 < 1960 ? '50年代以前' : String(x.y0).slice(2, 3) + '0年代';
  // 絞り込みの項目：[キー, 見出し, 値の取り出し方, 並び順（なければ多い順）, 選び方]
  const F = SPE ? [
    ['d', '年代', x => [dec(x)], ['50年代以前', '60年代', '70年代', '80年代']],
    ['c', '題材', x => [x.cat], ['クリスマス', 'ハロウィーン', '感謝祭', 'イースター', 'バレンタイン', 'その他の記念日', '小説・童話・絵本など', 'シリーズもの・キャラクター', 'その他']],
    ['n', '放送局', x => [x.net], ['ABC', 'CBS', 'NBC', 'シンジケーション', 'PBS', 'HBO']],
    ['t', '時間帯', x => [x.slot], ['ゴールデン', '昼・夕方', '朝', '夜', '局ごと', 'ケーブル']],
    ['r', 'シリーズ', x => [x.se], null, 'select'],
    ['s', '制作会社', x => x.ss, null, 'select'],
  ] : [
    ['d', '年代', x => [dec(x)], ['50年代以前', '60年代', '70年代', '80年代']],
    ['n', '放送', x => [x.net === 'シンジケーション' ? 'シンジケーション' : 'ケーブル・公共放送'], ['シンジケーション', 'ケーブル・公共放送']],
    ['o', '元になったもの', x => [x.og], ['オリジナル', '玩具・商品', '漫画', '小説・童話など', '劇場用短編', '映画', 'その他']],
    ['j', '日本製', x => [x.jp ? '日本製' : ''], ['日本製']],
    ['s', '制作会社', x => x.ss, null, 'select'],
  ];
  let L = [], sel = {}, sort = 'y';
  const q = $('#q');
  const text = x => (x.t + ' ' + x.en + ' ' + x.studio).toLowerCase();
  const pass = (x, skip) => F.every(([k, , f]) => k === skip || !sel[k] || f(x).includes(sel[k])) && (!q.value.trim() || text(x).includes(q.value.trim().toLowerCase()));
  function panel() {
    $('#panel').innerHTML = F.map(([k, h, f, order, kind]) => {
      const n = {}; L.filter(x => pass(x, k)).forEach(x => f(x).forEach(v => v && (n[v] = (n[v] || 0) + 1)));
      if (sel[k] && !n[sel[k]]) n[sel[k]] = 0;
      const rank = v => { const i = (order || []).indexOf(v); return i < 0 ? 99 : i; };
      const vs = Object.keys(n).sort((a, b) => rank(a) - rank(b) || n[b] - n[a] || a.localeCompare(b, 'ja'));
      return `<h3>${h}</h3>` + (kind === 'select'
        ? `<div><select data-k="${k}" aria-label="${h}"><option value="">すべて</option>${vs.map(v => `<option value="${esc(v)}"${sel[k] === v ? ' selected' : ''}>${esc(v)}（${n[v]}）</option>`).join('')}</select></div>`
        : `<div class="chips">${vs.map(v => `<button data-k="${k}" data-v="${esc(v)}" aria-pressed="${sel[k] === v}">${esc(v)}<small>${n[v]}</small></button>`).join('')}</div>`);
    }).join('');
  }
  const md = d => d ? `${Number(d.slice(5, 7))}月${Number(d.slice(8))}日` : '';
  const yr = x => x.y0 + (x.y1 && x.y1 != x.y0 ? '–' + String(x.y1).slice(2) : '');
  const vo = x => x.v ? '約' + x.v.toLocaleString() : '';
  const star = x => x.pv ? '＊' : '';
  function row(x) {
    const i = L.indexOf(x), when = sort === 'v' ? x.y0 + '年' : md(x.d);
    return SPE
      ? `<button class="lrow" data-i="${i}"><span class="sub">${when}</span><span class="net" style="background:var(${COL[x.net] || '--a-ot'})">${esc(x.net)}</span><span class="ti">${esc(x.t)}${star(x)}</span><span class="sub stu">${esc(x.studio)}</span><span class="vo">${vo(x)}</span></button>`
      : `<button class="lrow" data-i="${i}"><span class="sub">${yr(x)}</span><span class="ti">${esc(x.t)}${star(x)}</span><span class="sub stu">${esc(x.studio)}</span><span class="sub og">${esc(x.origin)}</span><span class="vo">${vo(x)}</span></button>`;
  }
  function render() {
    panel();
    const A = L.filter(x => pass(x));
    A.sort(sort === 'v' ? (a, b) => b.sv - a.sv || a.y0 - b.y0 : (a, b) => a.y0 - b.y0 || (a.d || '9').localeCompare(b.d || '9'));
    const on = Object.values(sel).some(Boolean) || q.value.trim();
    $('#clear').hidden = !on;
    $('#summary').innerHTML = `<h2>${SPE ? '特番' : 'シンジケーション・ケーブル'}</h2><span class="count">${on ? `${L.length} 本のうち ` : ''}${A.length} 本</span>`;
    let H = SPE ? '<div class="lrow lhead"><span>最初の放送</span><span>放送局</span><span>題</span><span>制作会社</span><span class="vo">IMDb評価数</span></div>'
                : '<div class="lrow lhead"><span>放送年</span><span>題</span><span>制作会社</span><span>元になったもの</span><span class="vo">IMDb評価数</span></div>', y = null;
    for (const x of A) {
      if (sort === 'y' && SPE && x.y0 !== y) { y = x.y0; H += `<div class="lyear">${y}年</div>`; }
      H += row(x);
    }
    $('#list').innerHTML = A.length ? H : '<div class="nohit">あてはまるものがありません</div>';
    const h = new URLSearchParams(); F.forEach(([k]) => sel[k] && h.set(k, sel[k])); if (q.value.trim()) h.set('q', q.value.trim()); if (sort === 'v') h.set('sort', 'v');
    history.replaceState(null, '', location.pathname + location.search + (String(h) ? '#' + h : ''));
  }
  $('#panel').addEventListener('click', e => { const b = e.target.closest('.chips button'); if (!b) return; sel[b.dataset.k] = sel[b.dataset.k] === b.dataset.v ? '' : b.dataset.v; render(); });
  $('#panel').addEventListener('change', e => { sel[e.target.dataset.k] = e.target.value; render(); });
  $('#sort').addEventListener('click', e => { const b = e.target.closest('button'); if (b) { setSort(b.dataset.s); render(); } });
  const setSort = s => { sort = s; document.querySelectorAll('#sort button').forEach(b => b.setAttribute('aria-checked', b.dataset.s === s)); };
  $('#clear').addEventListener('click', () => { sel = {}; q.value = ''; render(); });
  $('#fbtn').addEventListener('click', () => $('#fbtn').setAttribute('aria-expanded', $('#panel').classList.toggle('open')));
  q.addEventListener('input', render);
  document.addEventListener('click', e => {
    const b = e.target.closest('.lrow[data-i]'); if (b) open(L[b.dataset.i]);
    if (e.target.closest('[data-close]')) $('#sheet').hidden = true;
  });
  document.addEventListener('keydown', e => { if (e.key === 'Escape') $('#sheet').hidden = true; });
  function open(x) {
    const st = $('#sheetStation'); st.textContent = x.net; st.style.background = `var(${COL[x.net] || '--a-ot'})`;
    $('#sheetTitle').textContent = x.t + star(x);
    const r = (k, v) => v ? `<dt>${k}</dt><dd>${v}</dd>` : '';
    $('#sheetBody').innerHTML = r('原題', esc(x.en)) +
      (SPE ? r('最初の放送', `${x.y0}年${md(x.d)}${x.w ? `（${x.w}）` : ''}${x.s ? ` ${x.s}${x.e ? '–' + x.e : ''}` : ''}`) + r('題材', esc(x.cat)) + r('シリーズ', esc(x.se))
           : r('放送年', x.y0 + '年' + (x.y1 && x.y1 != x.y0 ? '〜' + x.y1 + '年' : '')) + r('元', esc(x.origin)) + r('日本製', x.jp ? '日本の番組の英語版' : '')) +
      r('制作会社', esc(x.studio)) +
      r('IMDb', x.imdb ? `<a href="https://www.imdb.com/title/${x.imdb}/" target="_blank" rel="noopener">評価数 ${vo(x) || 'なし'}</a>` : '') +
      r('備考', esc(x.note)) + (SPE ? r('出典', x.pg ? `ウーラリー（1989）${x.pg}頁` : '') : '');
    $('#sheet').hidden = false; $('.sheet-close').focus();
  }
  // 年の見出しを、上に残る帯のすぐ下に止める
  const mh = () => document.documentElement.style.setProperty('--mh', $('.masthead').offsetHeight + 'px');
  addEventListener('resize', mh); mh();
  const cp = document.querySelector('.seg [aria-current]'); cp.parentNode.scrollLeft = cp.offsetLeft - cp.parentNode.offsetLeft - 20;
  fetch('lists.json?v=' + document.documentElement.dataset.v).then(r => r.json()).then(j => {
    L = SPE ? j.specials : j.syndication; $('#gen').textContent = j.generated;
    const h = new URLSearchParams(location.hash.slice(1)); F.forEach(([k]) => { sel[k] = h.get(k) || ''; }); q.value = h.get('q') || ''; if (h.get('sort')) setSort('v');
    render();
  });
})();
