(() => {
const { C, AB3, br, mmss, hms, hm, sec, fmtS, dbr, iso, hoje, ritmo, dist, el, tip, mov, load } = AB;
const st = { aba: 'provas', mais: false, sel: null, esp: '', hm: '365', per: 'semana', de: '', ate: '', lim: 40, tesp: '', aberto: null };
let A = [], P = [], SPL = {}, VOL = {};

AB.nav(); AB.reveal(); AB.countdown('#meta'); AB.socials(document.getElementById('hero-socials'));

// ---------- abas genéricas ----------
const tabs = (id, key, cb) => {
  const g = document.getElementById(id);
  const sync = () => g.querySelectorAll('.tab').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.v === String(st[key]))));
  g.addEventListener('click', e => { const b = e.target.closest('.tab'); if (!b) return; st[key] = b.dataset.v; sync(); cb(); });
  sync();
};

// ---------- filtro de período (treinos) ----------
const filtro = () => {
  const M = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez'];
  const fm = document.getElementById('f-mes'), fa = document.getElementById('f-ano'), fd = document.getElementById('f-de'), ft = document.getElementById('f-ate');
  const meses = [...new Set(A.map(r => r.data.slice(0, 7)))].sort().reverse(), anos = [...new Set(meses.map(m => m.slice(0, 4)))];
  meses.forEach(m => { const o = el('option', null, M[+m.slice(5) - 1] + '/' + m.slice(0, 4), fm); o.value = m; });
  anos.forEach(y => { const o = el('option', null, y, fa); o.value = y; });
  fd.min = ft.min = A[0].data; fd.max = ft.max = iso(hoje());
  const tabsPer = document.getElementById('tabs-per');
  const aplicar = (de, ate) => { st.per = 'custom'; st.de = de; st.ate = ate; st.lim = 40; tabsPer.querySelectorAll('.tab').forEach(b => b.setAttribute('aria-pressed', 'false')); recentes(); };
  fm.addEventListener('change', () => { if (!fm.value) return; fa.value = ''; const [y, m] = fm.value.split('-').map(Number); const fim = iso(new Date(y, m, 0, 12)); fd.value = fm.value + '-01'; ft.value = fim; aplicar(fm.value + '-01', fim); });
  fa.addEventListener('change', () => { if (!fa.value) return; fm.value = ''; fd.value = fa.value + '-01-01'; ft.value = fa.value + '-12-31'; aplicar(fa.value + '-01-01', fa.value + '-12-31'); });
  [fd, ft].forEach(i => i.addEventListener('change', () => { fm.value = ''; fa.value = ''; if (fd.value || ft.value) aplicar(fd.value, ft.value); }));
  tabsPer.addEventListener('click', e => { if (!e.target.closest('.tab')) return; fm.value = fa.value = fd.value = ft.value = ''; st.de = st.ate = ''; st.lim = 40; });
  document.getElementById('r-mais').addEventListener('click', () => { st.lim += 40; recentes(); });
};

// ---------- herói ----------
const heroi = () => {
  const h = hoje(), y = h.getFullYear();
  const doAno = A.filter(r => r.data.startsWith(String(y))), s = doAno.filter(r => r.esporte !== 'Força');
  const km = d3.sum(s, r => r.dist_km), min = d3.sum(s, r => r.tempo_min), elv = d3.sum(s, r => r.elev_m);
  const dias = new Set(A.filter(r => r.data.startsWith(String(y))).map(r => r.data));
  const doy = Math.round((h - new Date(y, 0, 1, 12)) / 864e5) + 1;
  const v = { n: br(doAno.length), anoh: String(y), forca: br(doAno.length - s.length), km: br(km), h: br(min / 60), el: br(elv), descanso: br(doy - dias.size), ano: String(y), terra: br(km / 40075, 2), iss: br(min / 92.68), ev: br(elv / 8849, 1), desde: A[0].data.slice(0, 4), provas: br(P.length) };
  document.querySelectorAll('[data-k]').forEach(e => { if (v[e.dataset.k] != null) e.textContent = v[e.dataset.k]; });
  const box = document.getElementById('sbr');
  if (box) box.innerHTML = `<div class="sbr-h"><span class="sbr-y">Em ${y}</span><span>Atividades</span><span>Km</span><span>Horas</span></div>` + [['Swim', 'Natação'], ['Bike', 'Bike'], ['Run', 'Corrida']].map(([n, e]) => {
    const r = s.filter(x => x.esporte === e);
    return `<div class="sbr-r"><span><i style="background:${C[e]}"></i>${n}</span><b>${br(r.length)}</b><b>${br(d3.sum(r, x => x.dist_km))}</b><b>${br(d3.sum(r, x => x.tempo_min) / 60)}</b></div>`;
  }).join('');
};

// ---------- meta 2027 ----------
const meta = () => {
  const im = P.find(p => p.prova === 'Ironman Brasil 2026');
  const rows = [
    ['Natação', '3,8 km', im.nat, '59:00', '1:33/100m', C['Natação']],
    ['T1', '', im.t1, im.t1, 'mantida', '#5E6772'],
    ['Bike', '180 km', im.bike, '4:50:00', '37,3 km/h', C['Bike']],
    ['T2', '', im.t2, im.t2, 'mantida', '#5E6772'],
    ['Corrida', '42,2 km', im.corr, '3:13:00', '4:34/km', C['Corrida']]
  ];
  const tb = document.getElementById('cmp'); tb.replaceChildren();
  let a = 0, b = 0;
  const ritmo26 = (n, s) => n === 'Natação' ? mmss(s / 38) + '/100m' : n === 'Bike' ? br(180 / (s / 3600), 1) + ' km/h' : n === 'Corrida' ? mmss(s / 42.2) + '/km' : '';
  rows.forEach(([n, d, t26, t27, alvo, c]) => {
    const s26 = sec(t26), s27 = sec(t27); a += s26; b += s27;
    const tr = el('tr', null, null, tb);
    const td = el('td', null, null, tr); const sp = el('span', null, n, td); sp.style.color = c; sp.style.fontWeight = '700'; if (d) el('span', 'sm', d, td);
    const c26 = el('td', null, t26, tr); const r26 = ritmo26(n, s26); if (r26) el('span', 'sm', r26, c26);
    const g = el('td', 'g', t27, tr); el('span', 'sm', alvo, g);
    el('td', 'd', s27 < s26 ? '−' + fmtS(s26 - s27) : '=', tr);
  });
  const tr = el('tr', 'tot', null, tb); el('td', null, 'Total', tr); el('td', null, im.total, tr); el('td', 'g', fmtS(b), tr); el('td', 'd', '−' + fmtS(sec(im.total) - b), tr);
  const bar = document.getElementById('split-bar'), lg = document.getElementById('split-leg'); bar.replaceChildren(); lg.replaceChildren();
  rows.forEach(([n, , , t27, , c]) => { const i = el('i', null, null, bar); i.style.flex = String(sec(t27)); i.style.background = c; if (!n.startsWith('T')) { const s = el('span', null, null, lg); const q = el('i', null, null, s); q.style.background = c; s.append(n + ' ' + Math.round(sec(t27) / b * 100) + '%'); } });
};

// ---------- destaques ----------
const ruaProvas = () => { const tri = new Set(P.filter(p => p.tipo !== 'Maratona').map(p => p.data)); return A.filter(r => r.esporte === 'Corrida' && r.prova && !tri.has(r.data)); };
const notaveis = () => {
  const tri = P.filter(p => p.tipo !== 'Maratona').map(p => ({ k: p.data, data: p.data, tipo: p.tipo, nome: p.prova, tempo: p.total || '—', prova: true }));
  const rua = ruaProvas().map(r => ({ k: 'r:' + r.id, data: r.data, tipo: r.dist_km >= 40 ? 'Maratona' : r.dist_km >= 20 ? 'Meia' : br(r.dist_km, 0) + ' km', nome: r.nome, tempo: hms(r.tempo_min), prova: true }));
  const rows = st.aba === 'tris' ? tri : st.aba === 'rua' ? rua : tri.concat(rua);
  return rows.sort((x, y) => d3.descending(x.data, y.data)).slice(0, 10);
};
const drawNot = () => {
  const tb = document.getElementById('t-not'); tb.replaceChildren();
  notaveis().forEach(r => {
    const tr = el('tr', r.prova ? 'clk' + (r.k === st.sel ? ' sel' : '') : null, null, tb);
    if (r.prova) { tr.tabIndex = 0; const go = () => { st.sel = r.k; drawNot(); drawProva(); }; tr.addEventListener('click', go); tr.addEventListener('keydown', e => { if (e.key === 'Enter') go(); }); }
    el('td', null, dbr(r.data), tr); el('td', 'ty', r.tipo, tr); el('td', null, r.nome, tr); el('td', 'n', r.tempo, tr);
  });
};
const drawProva = () => {
  const box = document.getElementById('c-prova'); box.replaceChildren();
  if (String(st.sel).startsWith('r:')) {
    const q = A.find(x => 'r:' + x.id === st.sel);
    const tg2 = el('span', 'tag', 'Corrida de rua', box); tg2.style.color = 'var(--red)';
    const h2 = el('h3', 'wide', q.nome, box); h2.style.cssText = 'font-size:26px;margin:14px 0 0;display:block;transform:none';
    const ml2 = el('div', 'meta-line', null, box); [dbr(q.data), q.local ? q.local.replace(', Brazil', '') : '', 'Tempo do relógio'].filter(Boolean).forEach(t => el('span', null, t, ml2));
    const row = el('div', 'sp', null, box); const l = el('div', 'lbl', 'Corrida', row); l.style.color = C['Corrida']; const bb = el('div', 'b', null, row); const ii = el('i', null, null, bb); ii.style.width = '100%'; ii.style.background = C['Corrida'];
    const tm = el('div', 'tm', hms(q.tempo_min), row); el('small', null, br(q.dist_km, 2) + ' km', tm);
    const w2 = el('div', 'watch', null, box);
    [['Pace', q.pace_s ? mmss(q.pace_s) + '/km' : '—'], ['FC média', q.fc_media ? q.fc_media + ' bpm' : '—'], ['Distância', br(q.dist_km, 1) + ' km']].forEach(([lb, v]) => { const c = el('div', null, null, w2); el('div', 'lbl', lb, c); el('div', 'v', v, c); });
    const sp = SPL[q.id];
    if (sp && sp.length) {
      const hd = el('div', 'lbl', 'Parciais por km', box); hd.style.margin = '24px 0 6px';
      const t = el('table', 'spl', null, box); const th = el('tr', null, null, el('thead', null, null, t)); ['Km', 'Pace', '', 'Elev.', 'FC'].forEach(x => el('th', null, x, th));
      const tb = el('tbody', null, null, t); const paces = sp.map(x => x.s / x.d * 1000); const fast = d3.min(paces), slow = d3.max(paces);
      sp.forEach((x, i) => { const tr = el('tr', null, null, tb); const p = paces[i];
        el('td', null, x.d < 999 ? br(x.d / 1000, 2) : String(i + 1), tr); const tp = el('td', 'pc', mmss(p), tr); if (p === fast) tp.style.color = 'var(--acc2)';
        const tdb = el('td', 'bw', null, tr); const bar = el('i', null, null, tdb); bar.style.width = (40 + 60 * (slow - p) / Math.max(1, slow - fast)) + '%';
        el('td', 'el', x.el == null ? '—' : (x.el > 0 ? '+' : x.el < 0 ? '−' : '') + br(Math.abs(x.el), 1) + ' m', tr);
        el('td', 'fc', x.fc ? String(x.fc) : '—', tr); });
    }
    return;
  }
  const r = P.find(p => p.data === st.sel) || P.find(p => p.prova === 'Ironman Brasil 2026');
  const tg = el('span', 'tag', r.tipo, box); tg.style.color = 'var(--red)';
  const h = el('h3', 'wide', r.prova, box); h.style.cssText = 'font-size:26px;margin:14px 0 0;display:block;transform:none';
  const ml = el('div', 'meta-line', null, box);
  [dbr(r.data), r.local, r.classif, r.fonte === 'oficial' ? 'Tempos oficiais' : 'Fonte: ' + r.fonte].filter(Boolean).forEach(t => el('span', null, t, ml));
  const segs = [['Corrida 1', sec(r.corr0), r.corr0, C['Corrida'], r.corr0_pace_s ? mmss(r.corr0_pace_s) + '/km' : ''], ['Natação', sec(r.nat), r.nat, C['Natação'], r.nat_km ? mmss(sec(r.nat) / (r.nat_km * 10)) + '/100m' : ''], ['T1', sec(r.t1), r.t1, '#5E6772', ''], ['Bike', sec(r.bike), r.bike, C['Bike'], r.bike_kmh ? br(r.bike_kmh, 1) + ' km/h' : ''], ['T2', sec(r.t2), r.t2, '#5E6772', ''], [r.corr0 ? 'Corrida 2' : 'Corrida', sec(r.corr), r.corr, C['Corrida'], r.corr_pace_s ? mmss(r.corr_pace_s) + '/km' : '']].filter(s => s[1]);
  const tot = sec(r.total) || d3.sum(segs, s => s[1]);
  segs.forEach(([n, s, t, c, rit]) => {
    const row = el('div', 'sp', null, box); const l = el('div', 'lbl', n, row); l.style.color = c;
    const b = el('div', 'b', null, row); const i = el('i', null, null, b); i.style.width = Math.max(1, s / tot * 100) + '%'; i.style.background = c;
    const tm = el('div', 'tm', t, row); if (rit) el('small', null, rit, tm);
  });
  const tr = el('div', 'sp tot', null, box); el('div', 'lbl', 'Total', tr); el('div', null, '', tr); el('div', 'tm', r.total || '—', tr);
  const w = el('div', 'watch', null, box);
  [['Pace corrida', r.corr_pace_s ? mmss(r.corr_pace_s) + '/km' : '—'], ['FC média', r.fc_media ? r.fc_media + ' bpm' : '—'], ['FC máx.', r.fc_max ? r.fc_max + ' bpm' : '—']].forEach(([l, v]) => { const c = el('div', null, null, w); el('div', 'lbl', l, c); el('div', 'v', v, c); });
  if (r.prova === 'Mundial 70.3 Nice') { const a = el('a', 'btn ghost', 'Ver a página do Mundial', box); a.href = 'nice.html'; a.style.marginTop = '18px'; }
};
const prs = () => {
  const box = document.getElementById('prs'); box.replaceChildren();
  const best = t => P.filter(p => p.tipo === t && p.total).sort((a, b) => sec(a.total) - sec(b.total))[0];
  const b70 = best('70.3'), bim = best('Ironman'), bol = best('Olímpico');
  [['Ironman 70.3', b70.total, b70.prova + ' · ' + dbr(b70.data)], ['Ironman', bim.total, bim.prova + ' · oficial']]
    .forEach(([k, v, s]) => { const d = el('div', null, null, box); el('div', 'lbl', 'Recorde · ' + k, d); el('div', 'v', v, d); el('div', 's', s, d); });
};

// ---------- estatísticas ----------
const esp = () => A.filter(r => r.esporte !== 'Força' && r.data >= '2025-01-01' && (!st.esp || r.esporte === st.esp));
const anual = () => {
  const box = document.getElementById('ch-anual'); box.replaceChildren();
  const rows = []; d3.rollups(esp(), v => ({ km: d3.sum(v, r => r.dist_km), n: v.length, h: d3.sum(v, r => r.tempo_min) / 60 }), r => r.data.slice(0, 4), r => r.esporte).forEach(([ano, ss]) => ss.forEach(([e, v]) => rows.push({ ano, e, ...v })));
  const anos = [...new Set(rows.map(r => r.ano))].sort(), sp = ['Natação', 'Bike', 'Corrida'].filter(s => rows.some(r => r.e === s));
  const W = box.clientWidth || 600, H = 270, mt = 26, mb = 26;
  const x = d3.scaleBand().domain(anos).range([4, W - 4]).padding(.3), tot = d3.rollup(rows, v => d3.sum(v, r => r.km), r => r.ano);
  const y = d3.scaleLinear().domain([0, d3.max(tot.values()) || 1]).range([H - mb, mt]);
  const svg = d3.select(box).append('svg').attr('viewBox', `0 0 ${W} ${H}`).attr('height', H).attr('role', 'img').attr('aria-label', 'Distância por ano');
  svg.append('g').attr('transform', `translate(0,${H - mb})`).call(d3.axisBottom(x).tickSize(0)).call(g => { g.select('.domain').attr('stroke', '#2A323C'); g.selectAll('text').attr('dy', '1.3em'); });
  const t = tip(box);
  anos.forEach(ano => { let acc = 0; sp.forEach(s => { const r = rows.find(q => q.ano === ano && q.e === s); if (!r) return;
    svg.append('rect').attr('x', x(ano)).attr('width', x.bandwidth()).attr('y', y(acc + r.km)).attr('height', Math.max(0, y(acc) - y(acc + r.km))).attr('fill', C[s])
      .on('mousemove', ev => mov(box, t, ev, `${ano} · ${s}: ${br(r.km)} km · ${r.n} ativ. · ${br(r.h)} h`)).on('mouseleave', () => t.hidden = true); acc += r.km; });
    svg.append('text').attr('x', x(ano) + x.bandwidth() / 2).attr('y', y(acc) - 8).attr('text-anchor', 'middle').style('fill', '#EEF1F4').style('font-size', '11px').text(br(acc)); });
  const lg = el('div', 'legend', null, box); sp.forEach(s => { const it = el('span', null, null, lg); const i = el('i', null, null, it); i.style.background = C[s]; it.append(s); });
};
const radar = (id, rows, lab, val, fmt) => {
  const box = document.getElementById(id); box.replaceChildren(); const cor = C[st.esp] || '#133CA8';
  const W = box.clientWidth || 320, S = Math.min(W, 340), R = S / 2 - 30, cx = W / 2, cy = S / 2, n = rows.length, mx = d3.max(rows, val) || 1;
  const svg = d3.select(box).append('svg').attr('viewBox', `0 0 ${W} ${S}`).attr('height', S).attr('role', 'img');
  [.25, .5, .75, 1].forEach(k => svg.append('circle').attr('cx', cx).attr('cy', cy).attr('r', R * k).attr('fill', 'none').attr('stroke', '#1B222B'));
  const ang = i => i / n * 2 * Math.PI - Math.PI / 2;
  rows.forEach((r, i) => { const a = ang(i); svg.append('line').attr('x1', cx).attr('y1', cy).attr('x2', cx + R * Math.cos(a)).attr('y2', cy + R * Math.sin(a)).attr('stroke', '#1B222B');
    if (n < 10 || i % 3 === 0) svg.append('text').attr('x', cx + (R + 17) * Math.cos(a)).attr('y', cy + (R + 17) * Math.sin(a) + 3).attr('text-anchor', 'middle').text(lab(r)); });
  const pts = rows.map((r, i) => [cx + R * val(r) / mx * Math.cos(ang(i)), cy + R * val(r) / mx * Math.sin(ang(i))]);
  svg.append('path').attr('d', d3.line().curve(d3.curveCardinalClosed.tension(.3))(pts)).attr('fill', cor).attr('fill-opacity', .16).attr('stroke', cor).attr('stroke-width', 2);
  const t = tip(box);
  pts.forEach((p, i) => svg.append('circle').attr('cx', p[0]).attr('cy', p[1]).attr('r', val(rows[i]) ? 4 : 0).attr('fill', cor).on('mousemove', ev => mov(box, t, ev, fmt(rows[i]))).on('mouseleave', () => t.hidden = true));
};
const stats = () => {
  document.getElementById('e-tit').textContent = st.esp ? st.esp.toLowerCase() : 'geral';
  anual();
};

// ---------- progressão ----------
const hmTabs = () => {
  const g = document.getElementById('tabs-hm'); g.replaceChildren();
  const anos = [...new Set(A.map(r => r.data.slice(0, 4)))].sort().reverse();
  [['365', 'Últimos 365']].concat(anos.map(y => [y, y])).forEach(([v, t]) => { const b = el('button', 'tab', t, g); b.type = 'button'; b.dataset.v = v; b.setAttribute('aria-pressed', String(v === st.hm)); b.addEventListener('click', () => { st.hm = v; mensal(); }); });
};
const progressao = () => {
  const h = hoje(); let ini, fim;
  if (st.hm === '365') { fim = new Date(h); ini = new Date(h); ini.setDate(h.getDate() - 364); } else { ini = new Date(+st.hm, 0, 1, 12); fim = new Date(+st.hm, 11, 31, 12); if (fim > h) fim = new Date(h); }
  const m = d3.rollup(A, v => ({ min: d3.sum(v, r => r.tempo_min), n: v.length }), r => r.data); const rows = [];
  for (let d = new Date(ini); d <= fim; d.setDate(d.getDate() + 1)) { const k = iso(d), v = m.get(k); rows.push({ k, min: v ? v.min : 0, n: v ? v.n : 0 }); }
  const at = rows.filter(r => r.n).length; let best = 0, cur = 0; rows.forEach(r => { cur = r.n ? cur + 1 : 0; best = Math.max(best, cur); });
  document.getElementById('hm-a').textContent = br(at); document.getElementById('hm-d').textContent = br(rows.length - at);
  document.getElementById('hm-h').textContent = br(d3.sum(rows, r => r.min) / 60); document.getElementById('hm-s').textContent = best + ' dias';
  mensal();
};
const mensal = () => {
  const box = document.getElementById('ch-mes'); box.replaceChildren();
  const h = hoje(), meses = []; for (let i = 23; i >= 0; i--) { const d = new Date(h.getFullYear(), h.getMonth() - i, 1); meses.push(iso(d).slice(0, 7)); }
  const sp = ['Natação', 'Bike', 'Corrida', 'Força'];
  const by = d3.rollup(A.filter(r => meses.includes(r.data.slice(0, 7))), v => d3.sum(v, r => r.tempo_min) / 60, r => r.data.slice(0, 7), r => r.esporte);
  const W = box.clientWidth || 600, H = 230, mb = 24, mt = 10;
  const x = d3.scaleBand().domain(meses).range([30, W]).padding(.2), y = d3.scaleLinear().domain([0, d3.max(meses, m => d3.sum(sp, s => (by.get(m) || new Map()).get(s) || 0)) || 1]).nice().range([H - mb, mt]);
  const svg = d3.select(box).append('svg').attr('viewBox', `0 0 ${W} ${H}`).attr('height', H).attr('role', 'img').attr('aria-label', 'Horas por mês');
  svg.append('g').attr('transform', 'translate(30,0)').call(d3.axisLeft(y).ticks(4).tickSize(-(W - 30))).call(g => { g.select('.domain').remove(); g.selectAll('line').attr('stroke', '#1B222B'); });
  svg.append('g').attr('transform', `translate(0,${H - mb})`).call(d3.axisBottom(x).tickSize(0).tickFormat((m, i) => i % 3 === 0 ? ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez'][+m.slice(5) - 1] + '/' + m.slice(2, 4) : '')).call(g => { g.select('.domain').attr('stroke', '#2A323C'); g.selectAll('text').attr('dy', '1.3em'); });
  const t = tip(box);
  meses.forEach(m => { let acc = 0; const mm = by.get(m) || new Map(); sp.forEach(s => { const v = mm.get(s) || 0; if (!v) return;
    svg.append('rect').attr('x', x(m)).attr('width', x.bandwidth()).attr('y', y(acc + v)).attr('height', y(acc) - y(acc + v)).attr('fill', C[s]).on('mousemove', ev => mov(box, t, ev, `${m.slice(5)}/${m.slice(0, 4)} · ${s}: ${br(v, 1)} h · total ${br(d3.sum(sp, q => mm.get(q) || 0), 1)} h`)).on('mouseleave', () => t.hidden = true); acc += v; }); });
  const lg = el('div', 'legend', null, box); sp.forEach(s => { const it = el('span', null, null, lg); const i = el('i', null, null, it); i.style.background = C[s]; it.append(s); });
};

// ---------- geografia ----------
const geo = () => {
  const o = A.filter(r => r.local && !r.indoor), v = A.filter(r => r.local && r.indoor);
  const W = { 'Solomon Islands': 'Watopia (Zwift)', 'Papua New Guinea': 'TP Virtual', 'United Kingdom': 'Londres (Zwift)', 'New York': 'Nova York (Zwift)', 'Virginia': 'Richmond (Zwift)', 'Austria': 'Innsbruck (Zwift)', 'France': 'França (Zwift)' };
  document.getElementById('g-l').textContent = br(new Set(o.map(r => r.local)).size);
  document.getElementById('g-p').textContent = br(new Set(o.map(r => r.local.split(', ').pop())).size);
  document.getElementById('g-m').textContent = br(new Set(v.map(r => r.local.split(', ').pop())).size);
  document.getElementById('g-v').textContent = br(v.length);
  const lista = (id, rows) => { const box = document.getElementById(id); box.replaceChildren(); const mx = d3.max(rows, r => r[1]);
    rows.forEach(([l, n], i) => { const row = el('div', 'place', null, box); const a = el('span', 'mono lime', String(i + 1).padStart(2, '0'), row); a.style.fontSize = '12px'; el('span', null, l, row); const c = el('span', 'mono', br(n), row); c.style.textAlign = 'right'; const b = el('div', 'bar2', null, row); el('i', null, null, b).style.width = n / mx * 100 + '%'; }); };
  lista('g-top', d3.rollups(o, x => x.length, r => r.local.replace(', Brazil', '').replace(', France', ' · França')).sort((a, b) => b[1] - a[1]).slice(0, 10));
  lista('g-virt', d3.rollups(v, x => x.length, r => W[r.local.split(', ').pop()] || r.local).sort((a, b) => b[1] - a[1]));
};

// ---------- recentes ----------
const recentes = () => {
  const h = hoje(), dow = (h.getDay() + 6) % 7; let a = new Date(h), b = new Date(h);
  if (st.per === 'semana') a.setDate(h.getDate() - dow); else if (st.per === 'passada') { a.setDate(h.getDate() - dow - 7); b.setDate(h.getDate() - dow - 1); } else if (st.per === 'mes') a.setDate(1); else a.setDate(h.getDate() - 59);
  let i0 = iso(a), i1 = iso(b);
  if (st.per === 'custom') { i0 = st.de || '0000-01-01'; i1 = st.ate || '9999-12-31'; if (i0 > i1) [i0, i1] = [i1, i0]; }
  const info = document.getElementById('f-info'); if (info) info.textContent = st.per === 'custom' ? `Período: ${st.de ? dbr(i0) : 'início'} a ${st.ate ? dbr(i1) : 'hoje'}` : '';
  const rows = A.filter(r => r.data >= i0 && r.data <= i1 && (!st.tesp || r.esporte === st.tesp)).sort((x, y) => d3.descending(x.data + x.hora, y.data + y.hora));
  document.getElementById('r-t').textContent = hm(d3.sum(rows, r => r.tempo_min));
  document.getElementById('r-k').textContent = br(d3.sum(rows, r => r.dist_km), 1) + ' km';
  const donut = (id, key, fmt) => {
    const box = document.getElementById(id); box.replaceChildren();
    const by = d3.rollups(rows, v => ({ min: d3.sum(v, r => r.tempo_min), km: d3.sum(v, r => r.dist_km || 0), n: v.length }), r => r.esporte).map(([e, v]) => ({ e, ...v })).filter(r => r[key] > 0).sort((x, y) => y[key] - x[key]);
    if (!by.length) { el('p', 'muted', 'Nenhum treino no período.', box); return; }
    const S = 200, R = S / 2 - 6, tot = d3.sum(by, r => r[key]), wrap = el('div', null, null, box); wrap.style.cssText = 'display:flex;gap:22px;align-items:center;flex-wrap:wrap';
    const svg = d3.select(wrap).append('svg').attr('viewBox', `0 0 ${S} ${S}`).attr('width', S).attr('height', S).style('width', S + 'px').attr('role', 'img').attr('aria-label', id === 'ch-donut' ? 'Tempo por esporte' : 'Distância por esporte');
    const g = svg.append('g').attr('transform', `translate(${S / 2},${S / 2})`), t = tip(box);
    g.selectAll('path').data(d3.pie().sort(null).value(r => r[key])(by)).join('path').attr('d', d3.arc().innerRadius(R * .68).outerRadius(R).padAngle(.015)).attr('fill', p => C[p.data.e]).on('mousemove', (ev, p) => mov(box, t, ev, `${p.data.e}: ${fmt(p.data[key])} · ${p.data.n} sessões`)).on('mouseleave', () => t.hidden = true);
    g.append('text').attr('text-anchor', 'middle').attr('dy', '.35em').style('fill', '#EEF1F4').style('font-size', '20px').style('font-family', 'var(--display)').text(fmt(tot));
    const lg = el('div', null, null, wrap); lg.style.cssText = 'display:flex;flex-direction:column;gap:8px';
    by.forEach(r => { const it = el('div', 'mono', null, lg); it.style.cssText = 'font-size:11px;color:var(--mu);letter-spacing:.08em'; const ic = el('i', null, null, it); ic.style.cssText = `display:inline-block;width:10px;height:10px;margin-right:8px;background:${C[r.e]}`; it.append(`${r.e} · ${fmt(r[key])} · ${Math.round(r[key] / tot * 100)}%`); });
  };
  donut('ch-donut', 'min', hm);
  donut('ch-donut-km', 'km', v => br(v, v < 100 ? 1 : 0) + ' km');
  const list = document.getElementById('r-list'); list.replaceChildren();
  if (!rows.length) el('p', 'muted', 'Nenhum treino no período.', list);
  const DS = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'];
  document.getElementById('r-n').textContent = br(rows.length);
  const mais = document.getElementById('r-mais'); const resto = rows.length - st.lim; mais.hidden = resto <= 0; mais.style.display = resto > 0 ? '' : 'none'; mais.textContent = `Mostrar mais (${br(Math.max(0, resto))} restantes)`;
  rows.slice(0, st.lim).forEach(r => {
    const row = el('div', 'act', null, list); const ic = el('div', 'ico', AB3[r.esporte] || '—', row); ic.style.color = C[r.esporte];
    const mid = el('div', null, null, row); mid.style.minWidth = '0'; el('div', 'nm', r.nome, mid);
    el('div', 'sb', DS[new Date(r.data + 'T12:00').getDay()] + ' ' + dbr(r.data).slice(0, 5) + (r.hora ? ' · ' + r.hora : '') + (ritmo(r) !== '—' ? ' · ' + ritmo(r) : '') + (r.w ? ' · ' + r.w + ' W' : '') + (r.fc_media ? ' · ' + r.fc_media + ' bpm' : ''), mid);
    const rt = el('div', 'r', null, row); el('div', null, dist(r), rt); const b2 = el('div', null, hms(r.tempo_min), rt); b2.style.color = 'var(--mu)';
    row.classList.add('clk'); row.tabIndex = 0; row.setAttribute('role', 'button'); row.setAttribute('aria-expanded', String(st.aberto === r.id));
    const abrir = () => { st.aberto = st.aberto === r.id ? null : r.id; recentes(); };
    row.addEventListener('click', abrir); row.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); abrir(); } });
    if (st.aberto === r.id) { row.classList.add('open'); detalhe(r, list); }
  });
};
// abre um treino específico na lista de Treinos (usado pelos recordes de calor)
const abrirTreino = (id, data) => {
  st.per = 'custom'; st.de = st.ate = data; st.tesp = ''; st.lim = 40; st.aberto = id;
  ['f-de', 'f-ate'].forEach(k => { const i = document.getElementById(k); if (i) i.value = data; });
  ['f-mes', 'f-ano'].forEach(k => { const i = document.getElementById(k); if (i) i.value = ''; });
  document.querySelectorAll('#tabs-per .tab').forEach(b => b.setAttribute('aria-pressed', 'false'));
  document.querySelectorAll('#tabs-tesp .tab').forEach(b => b.setAttribute('aria-pressed', String(!b.dataset.v)));
  recentes();
  const alvo = document.querySelector('#r-list .act.open') || document.getElementById('treinos');
  alvo.scrollIntoView({ behavior: 'smooth', block: 'center' });
};

const detalhe = (r, list) => {
  const box = el('div', 'act-det', null, list);
  const dia = new Date(r.data + 'T12:00').toLocaleDateString('pt-BR', { weekday: 'long', day: '2-digit', month: 'long', year: 'numeric' });
  el('div', 'act-t', r.nome, box);
  el('div', 'act-s', dia + (r.hora ? ' · ' + r.hora : '') + (r.local ? ' · ' + r.local.replace(', Brazil', '') : '') + (r.indoor ? ' · indoor' : ''), box);
  const vel = r.esporte === 'Corrida' ? ['Ritmo médio', r.pace_s ? mmss(r.pace_s) + '/km' : '—'] : r.esporte === 'Natação' ? ['Ritmo médio', r.pace_s ? mmss(r.pace_s) + '/100m' : '—'] : ['Velocidade média', r.vel_kmh ? br(r.vel_kmh, 1) + ' km/h' : '—'];
  const kv = [['Esporte', r.esporte + (r.tipo && r.tipo !== 'Run' && r.tipo !== 'Ride' && r.tipo !== 'Swim' ? ' · ' + r.tipo : '')], ['Distância', r.esporte === 'Força' ? '—' : r.esporte === 'Natação' ? br(r.dist_km * 1000, 0) + ' m' : br(r.dist_km, 2) + ' km'], ['Tempo em movimento', hms(r.tempo_min)], vel, ...(r.w ? [['Potência média', r.w + ' W']] : []), ...(r.indoor && !r.elev_m && r.w ? [] : [['Elevação', r.elev_m ? br(r.elev_m, 0) + ' m' : '—']]), ['FC média', r.fc_media ? r.fc_media + ' bpm' : '—']];
  const g = el('div', 'act-g', null, box);
  kv.forEach(([k, v]) => { const c = el('div', null, null, g); el('div', 'lbl', k, c); el('div', 'v', v, c); });
  const sp = SPL[r.id];
  if (sp && sp.length) {
    el('div', 'lbl', 'Parciais por km', box).style.marginTop = '16px';
    const t = el('table', 'spl', null, box), tb = el('tbody', null, null, t);
    sp.forEach((s, i) => { const tr = el('tr', null, null, tb); el('td', null, 'km ' + (i + 1), tr); el('td', null, mmss(s.s / ((s.d || 1000) / 1000)) + '/km', tr); el('td', null, s.fc ? s.fc + ' bpm' : '', tr); });
  }
  const vl = VOL[r.id];
  if (vl && vl.length) {
    el('div', 'lbl', 'Blocos do treino', box).style.marginTop = '16px';
    const fmtT = s => { const h = Math.floor(s / 3600), m = Math.floor(s % 3600 / 60), x = s % 60; return (h ? h + 'h' + String(m).padStart(2, '0') + "'" : m + "'") + (x ? String(x).padStart(2, '0') + '"' : ''); };
    const t = el('table', 'vol', null, box), th = el('tr', null, null, el('thead', null, null, t)), tb = el('tbody', null, null, t);
    ['#', 'Tempo', 'Potência', 'Velocidade'].forEach(x => el('th', null, x, th));
    const wmax = Math.max(...vl.map(x => x.w || 0));
    vl.forEach((x, i) => { const tr = el('tr', null, null, tb); el('td', 'n', String(i + 1).padStart(2, '0'), tr); el('td', 't', fmtT(x.t), tr);
      const tw = el('td', 'w' + (x.w && x.w >= wmax * 0.9 ? ' hi' : ''), x.w ? x.w + ' W' : '—', tr); el('td', 'v', x.v ? br(x.v, 1) + ' km/h' : '—', tr); });
  }
  const a = el('a', 'act-lk', 'Ver no Strava →', box); a.href = 'https://www.strava.com/activities/' + r.id; a.target = '_blank'; a.rel = 'noopener';
};


// ---------- treinando no calor ----------
// Clima de cada treino do início ao fim (Open-Meteo, hora a hora); sem esse cálculo, usa o clima da largada (Strava).
const calor = cal => {
  const kvb = document.getElementById('c-kv'); if (!kvb || !cal.length) return;
  const ano = cal[cal.length - 1].data.slice(0, 4);
  const R = cal.filter(r => r.data.startsWith(ano)).map(r => ({ ...r, sm: r.s_med ?? r.sens, um: r.u_med ?? r.umid, sf: r.s_fim ?? null, si: r.s_ini ?? r.sens, sx: r.s_max ?? r.sens }));
  document.querySelectorAll('[data-c="ano"]').forEach(e => e.textContent = ano);
  const m = (arr, k) => d3.mean(arr, r => r[k]);
  const comFim = R.filter(r => r.sf != null);
  const kv = [['Sensação térmica média nos treinos', br(m(R, 'sm'), 1) + ' °C'], ['Sensação média no fim dos treinos', comFim.length ? br(m(comFim, 'sf'), 1) + ' °C' : '—'], ['Umidade média', br(m(R, 'um'), 0) + '%'], ['Treinos ao ar livre', br(R.length, 0)]];
  kvb.replaceChildren(); kv.forEach(([k, v]) => { const c = el('div', null, null, kvb); el('div', 'lbl', k, c); el('div', 'v', v, c); });
  const eb = document.getElementById('c-esp');
  if (eb) { eb.replaceChildren(); ['Corrida', 'Bike', 'Natação'].forEach(e => { const x = R.filter(r => r.esporte === e); if (!x.length) return; const c = el('div', null, null, eb); el('div', 'lbl', `${e} · ${x.length} treinos`, c); el('div', 'v', br(m(x, 'sm'), 1) + ' °C · ' + br(m(x, 'um'), 0) + '%', c); }); }
  const MS = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez'];
  const mes = d3.rollups(R, v => ({ s: m(v, 'sm'), u: m(v, 'um') }), r => +r.data.slice(5, 7)).sort((x, y) => x[0] - y[0]);
  const box = document.getElementById('c-mes'); box.replaceChildren();
  const smin = 22, smax = 34;
  mes.forEach(([mm, v]) => {
    const row = el('div', 'cm', null, box); el('span', 'cm-m', MS[mm - 1], row);
    const bar = el('span', 'cm-b', null, row); const f = el('i', null, null, bar); f.style.width = Math.max(4, Math.min(100, (v.s - smin) / (smax - smin) * 100)) + '%';
    el('span', 'cm-s', br(v.s, 1) + ' °C', row); el('span', 'cm-u', br(v.u, 0) + '%', row);
  });
  const hot = document.getElementById('c-hot'); hot.replaceChildren();
  const card = (t, v, sb, r) => { const c = el('div', null, null, hot); el('div', 'lbl', t, c); el('div', 'v', v, c); el('div', 'sb', sb, c);
    if (r) { const a = el('a', 'hot-lk', 'Ver dados do treino →', c); a.href = '#treinos'; a.addEventListener('click', e => { e.preventDefault(); abrirTreino(r.id, r.data); }); } };
  const desc = r => `${r.esporte} de ${br(r.km, r.km < 10 ? 1 : 0)} km · ${dbr(r.data)} · ${r.hora}`;
  const longos = comFim.filter(r => r.esporte === 'Corrida' && r.km >= 15);
  if (longos.length) card('Longões de corrida (15 km ou mais)', `${br(m(longos, 'si'), 1)} °C na largada → ${br(m(longos, 'sf'), 1)} °C no fim`, `Sensação térmica média em ${longos.length} longões`);
  const pico = R.filter(r => r.km >= 5).reduce((a, b) => (b.sx > a.sx ? b : a));
  card('Treino mais quente', br(pico.sx, 1) + ' °C de sensação no pico', desc(pico), pico);
  const lq = R.filter(r => r.esporte === 'Corrida' && r.km >= 15);
  if (lq.length) { const x = lq.reduce((a, b) => (b.sm > a.sm ? b : a)); card('Longão mais quente', br(x.sm, 1) + ' °C de sensação média', desc(x), x); }
};

// ---------- diário rumo a 2027 ----------
const segunda = d => { const x = new Date(d); x.setHours(12, 0, 0, 0); x.setDate(x.getDate() - (x.getDay() + 6) % 7); return x; };
const diario = () => {
  const ini = segunda(new Date('2026-06-01T12:00')), h = hoje(), fim = segunda(h), sem = [];
  for (let d = new Date(ini); d <= fim; d.setDate(d.getDate() + 7)) sem.push(iso(d));
  const by = d3.rollup(A.filter(r => r.data >= sem[0]), v => d3.sum(v, r => r.tempo_min) / 60, r => iso(segunda(new Date(r.data + 'T12:00'))));
  const rows = sem.map(k => ({ k, h: by.get(k) || 0 }));
  const prova = new Date(AB.PROVA.data);
  document.getElementById('d-sem').textContent = Math.ceil((prova - Date.now()) / 6048e5);
  document.getElementById('d-atual').textContent = hm(rows[rows.length - 1].h * 60);
  document.getElementById('d-m4').textContent = hm(d3.mean(rows.slice(-5, -1), r => r.h) * 60);
  document.getElementById('d-tot').textContent = br(d3.sum(rows, r => r.h)) + ' h';
  const box = document.getElementById('ch-diario'); box.replaceChildren();
  const W = box.clientWidth || 600, H = 230, mb = 24, ml = 30;
  const x = d3.scaleBand().domain(rows.map(r => r.k)).range([ml, W]).padding(.18), y = d3.scaleLinear().domain([0, d3.max(rows, r => r.h) || 1]).nice().range([H - mb, 10]);
  const svg = d3.select(box).append('svg').attr('viewBox', `0 0 ${W} ${H}`).attr('height', H).attr('role', 'img').attr('aria-label', 'Horas por semana');
  svg.append('g').attr('transform', `translate(${ml},0)`).call(d3.axisLeft(y).ticks(4).tickSize(-(W - ml)).tickFormat(d => d + 'h')).call(g => { g.select('.domain').remove(); g.selectAll('line').attr('stroke', '#1C1F23'); });
  const M = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez'];
  svg.append('g').attr('transform', `translate(0,${H - mb})`).call(d3.axisBottom(x).tickSize(0).tickFormat(k => +k.slice(8) <= 7 ? M[+k.slice(5, 7) - 1] : '')).call(g => { g.select('.domain').attr('stroke', '#2B2F34'); g.selectAll('text').attr('dy', '1.3em'); });
  const t = tip(box), last = rows.length - 1;
  rows.forEach((r, i) => svg.append('rect').attr('x', x(r.k)).attr('width', x.bandwidth()).attr('y', y(r.h)).attr('height', y(0) - y(r.h)).attr('rx', 2)
    .attr('fill', i === last ? '#7FA6FF' : r.k === '2026-09-07' ? '#E3262B' : '#133CA8')
    .on('mousemove', ev => mov(box, t, ev, `semana de ${dbr(r.k).slice(0, 5)}: ${br(r.h, 1)} h${r.k === '2026-09-07' ? ' · Mundial de Nice' : ''}${i === last ? ' · em andamento' : ''}`)).on('mouseleave', () => t.hidden = true));
  const lg = el('div', 'legend', null, box);
  [['#133CA8', 'Semana'], ['#E3262B', 'Semana do Mundial'], ['#7FA6FF', 'Semana atual']].forEach(([c, n]) => { const it = el('span', null, null, lg); el('i', null, null, it).style.background = c; it.append(n); });
};

// ---------- semana atual ----------
const semTipica = () => {
  const seg = segunda(hoje()), N = ['Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb', 'Dom'], sp = ['Natação', 'Bike', 'Corrida', 'Força'], hj = iso(hoje());
  const dias = N.map((_, i) => { const d = new Date(seg); d.setDate(d.getDate() + i); return iso(d); });
  const by = dias.map((k, i) => { const v = A.filter(r => r.data === k); const hs = v.filter(r => r.hora).map(r => r.hora).sort();
    return { i, k, fut: k > hj, tot: d3.sum(v, r => r.tempo_min) / 60, sp: sp.map(s => d3.sum(v.filter(r => r.esporte === s), r => r.tempo_min) / 60), ini: hs[0] || null, n: v.length }; });
  const mx = Math.max(2, d3.max(by, d => d.tot) || 0), box = document.getElementById('semtip'); box.replaceChildren();
  const tot = d3.sum(by, d => d.tot);
  const s4 = []; for (let w = 1; w <= 4; w++) { const a = new Date(seg); a.setDate(a.getDate() - 7 * w); const b = new Date(a); b.setDate(b.getDate() + 6); s4.push(d3.sum(A.filter(r => r.data >= iso(a) && r.data <= iso(b)), r => r.tempo_min) / 60); }
  const kv = el('div', 'kv', null, box); kv.style.marginBottom = '14px';
  [['Total da semana', hm(tot * 60)], ['Média por dia (até hoje)', hm(tot * 60 / Math.max(1, by.filter(d => !d.fut).length))], ['Média por semana · últimas 4', hm(d3.mean(s4) * 60)]].forEach(([l, v]) => { const d = el('div', null, null, kv); el('div', 'lbl', l, d); el('div', 'v', v, d); });
  by.forEach(d => {
    const row = el('div', 'wk', null, box); const dl = el('div', 'mono', N[d.i], row); if (d.k === hj) dl.style.color = 'var(--acc2)';
    const bars = el('div', 'bars', null, row);
    d.sp.forEach((h, k) => { if (!h) return; const i = el('i', null, null, bars); i.style.width = (h / mx * 100) + '%'; i.style.background = C[sp[k]]; i.title = `${sp[k]}: ${hm(h * 60)}`; });
    el('div', 'h', d.fut ? '—' : hm(d.tot * 60), row);
    el('div', 'ini', d.fut ? (d.k === hj ? '' : 'a fazer') : d.ini ? 'início ' + d.ini : 'descanso', row);
  });
  const lg = document.getElementById('semtip-leg'); lg.replaceChildren(); sp.forEach(s => { const it = el('span', null, null, lg); el('i', null, null, it).style.background = C[s]; it.append(s); });
};

// ---------- corridas de rua ----------
const PROXIMAS_RUA = [{ data: '2026-12-13', nome: 'Prova de 10 km', dist: '10 km' }];
const rua = () => {
  const list = document.getElementById('rua-list'); list.replaceChildren();
  const triDatas = new Set(P.filter(p => p.tipo !== 'Maratona').map(p => p.data));
  const h = iso(hoje());
  PROXIMAS_RUA.filter(p => p.data >= h).forEach(p => {
    const row = el('div', 'race next', null, list); el('div', 'd', dbr(p.data), row);
    const n = el('div', null, null, row); el('b', null, p.nome, n); const sm = el('div', 'muted', 'Próxima prova', n); sm.style.fontSize = '12px';
    const t = el('div', 't', p.dist, row); el('small', null, 'em breve', t);
  });
  const provas = A.filter(r => r.esporte === 'Corrida' && r.prova && !triDatas.has(r.data)).sort((a, b) => d3.descending(a.data, b.data));
  provas.forEach(r => {
    const row = el('div', 'race', null, list); el('div', 'd', dbr(r.data), row);
    const n = el('div', null, null, row); n.style.minWidth = '0'; el('b', null, r.nome, n); const sm = el('div', 'muted', br(r.dist_km, 1) + ' km' + (r.local ? ' · ' + r.local.replace(', Brazil', '') : ''), n); sm.style.fontSize = '12px';
    const t = el('div', 't', hms(r.tempo_min), row); el('small', null, mmss(r.pace_s) + '/km', t);
  });
  const ex = el('p', 'muted', 'Corridas marcadas como "Prova" no Strava entram aqui automaticamente.', list); ex.style.cssText = 'font-size:12px;margin:12px 0 0';
};

// ---------- início ----------
Promise.all([load('data/atividades.json'), load('data/provas.json'), load('data/parciais.json').catch(() => ({})), load('data/calor.json').catch(() => []), load('data/voltas.json').catch(() => ({}))]).then(([a, p, sp, cal, vo]) => {
  A = a; P = p; SPL = sp; VOL = vo || {}; setTimeout(() => calor(cal), 0); st.sel = (P.find(x => x.prova === 'Ironman Brasil 2026') || P[P.length - 1]).data;
  const ultima = A[A.length - 1].data; AB.footer(ultima); AB.syncLabel(ultima);
  st.sel = notaveis()[0].k;
  heroi(); meta(); diario(); drawNot(); drawProva(); recentes();
  filtro(); tabs('tabs-tesp', 'tesp', () => { st.lim = 40; recentes(); }); tabs('tabs-not', 'aba', () => { const l = notaveis(); if (l.length && !l.some(r => r.k === st.sel)) { st.sel = l[0].k; drawProva(); } drawNot(); }); tabs('tabs-per', 'per', recentes);
  if (location.hash.length > 1) { const t = document.getElementById(location.hash.slice(1)); if (t) setTimeout(() => t.scrollIntoView(), 60); }
  let w = window.innerWidth; window.addEventListener('resize', () => { if (Math.abs(window.innerWidth - w) < 40) return; w = window.innerWidth; recentes(); diario(); });
}).catch(err => { console.error(err); document.querySelectorAll('#stats .v').forEach(e => e.textContent = '!'); });
})();
