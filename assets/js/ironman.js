(() => {
const { C, br, mmss, sec, fmtS, dbr, el, tip, mov, load } = AB;
let P = [];
AB.nav(); AB.reveal(); AB.footer(); AB.countdown('index.html#meta');

const tabela = (id, tipo) => {
  const tb = document.getElementById(id); tb.replaceChildren();
  const rows = P.filter(p => p.ironman && p.tipo === tipo).sort((a, b) => d3.descending(a.data, b.data));
  const best = d3.min(rows.filter(r => r.total), r => sec(r.total));
  rows.forEach(r => {
    const tr = el('tr', null, null, tb);
    const c0 = el('td', null, null, tr); el('div', null, dbr(r.data), c0);
    const c1 = el('td', null, null, tr); const nm = el('div', null, r.prova, c1); nm.style.fontWeight = '600';
    if (r.classif) { const cl = el('div', 'muted', r.classif, c1); cl.style.fontSize = '12px'; }
    if (r.prova === 'Mundial 70.3 Nice') { const a = el('a', null, 'ver página do Mundial →', c1); a.href = 'nice.html'; a.style.cssText = 'font-size:12px;color:var(--acc2)'; }
    const cell = (t, sub, cor) => { const td = el('td', 'n', null, tr); const v = el('div', null, t || '—', td); v.style.fontFamily = 'var(--mono)'; if (cor) v.style.color = cor; if (sub) { const s = el('div', 'muted', sub, td); s.style.fontSize = '11px'; } };
    cell(r.nat, r.nat && r.nat_km ? mmss(sec(r.nat) / (r.nat_km * 10)) + '/100m' : '');
    cell(r.bike, r.bike_kmh ? br(r.bike_kmh, 1) + ' km/h' : '');
    cell(r.corr, r.corr_pace_s ? mmss(r.corr_pace_s) + '/km' : '');
    cell(r.t1 && r.t2 ? fmtS(sec(r.t1) + sec(r.t2)) : '', r.t1 && r.t2 ? 'T1 + T2' : '');
    const tt = el('td', 'n', null, tr); const v = el('div', null, r.total || '—', tt); v.style.cssText = 'font-family:var(--mono);font-weight:700;font-size:16px;color:' + (r.total && sec(r.total) === best ? 'var(--acc2)' : 'var(--tx)');
    if (r.total && sec(r.total) === best) { const s = el('div', 'muted', 'recorde', tt); s.style.fontSize = '11px'; }
  });
};

// ---------- evolução por distância ----------
const evolucao = () => {
  const box = document.getElementById('evo'); box.replaceChildren();
  const grupos = [['Ironman', 'Ironman', 'Meta 2027: 9:10'], ['70.3', 'Ironman 70.3', 'Nice tem 1.359 m de subida no pedal']];
  const draws = [];
  grupos.forEach(([tipo, nome, nota]) => {
    const pts = P.filter(p => p.ironman && p.tipo === tipo && p.total).map(p => ({ d: p.data, s: sec(p.total), n: p.prova, t: p.total })).sort((a, b) => d3.ascending(a.d, b.d));
    if (tipo === 'Ironman') pts.push({ d: '2027-06-13', s: sec('9:10:00'), n: 'Meta 2027', t: '9:10', meta: true });
    if (pts.length < 2) return;
    const c = el('div', 'card reveal in', null, box); el('div', 'lbl', pts.length - (tipo === 'Ironman' ? 1 : 0) + ' provas', c); el('h4', null, nome, c);
    const best = d3.min(pts.filter(p => !p.meta), p => p.s), first = pts[0].s;
    const s = el('div', 'muted', null, c); s.style.fontSize = '12px'; s.textContent = 'Melhor: ' + fmtS(best) + (best < first ? ' · ' + fmtS(first - best) + ' mais rápido que a 1ª' : '');
    const ch = el('div', 'chart', null, c);
    if (nota) { const n2 = el('div', 'muted', nota, c); n2.style.cssText = 'font-size:11px;margin-top:2px'; }
    draws.push(() => { const W = ch.clientWidth || 260, H = 170, m = 22;
    const x = d3.scalePoint().domain(pts.map(p => p.d)).range([m + 10, W - m - 10]), y = d3.scaleLinear().domain(d3.extent(pts, p => p.s)).nice().range([H - 34, 28]);
    const svg = d3.select(ch).append('svg').attr('viewBox', `0 0 ${W} ${H}`).attr('height', H).attr('role', 'img').attr('aria-label', 'Evolução ' + nome);
    const real = pts.filter(p => !p.meta);
    svg.append('path').datum(real).attr('d', d3.line().x(p => x(p.d)).y(p => y(p.s))).attr('fill', 'none').attr('stroke', '#133CA8').attr('stroke-width', 2);
    if (pts.some(p => p.meta)) svg.append('path').datum(pts.slice(-2)).attr('d', d3.line().x(p => x(p.d)).y(p => y(p.s))).attr('fill', 'none').attr('stroke', '#7FA6FF').attr('stroke-width', 1.5).attr('stroke-dasharray', '4 4');
    const t = tip(ch);
    pts.forEach((p, i) => {
      svg.append('circle').attr('cx', x(p.d)).attr('cy', y(p.s)).attr('r', 5).attr('fill', p.meta ? '#07080A' : p.s === best ? '#7FA6FF' : '#133CA8').attr('stroke', p.meta ? '#7FA6FF' : 'none').attr('stroke-width', 2)
        .on('mousemove', ev => mov(ch, t, ev, `${p.n} · ${dbr(p.d)} · ${p.t}`)).on('mouseleave', () => t.hidden = true);
      svg.append('text').attr('x', x(p.d)).attr('y', pts.length > 3 && i % 2 ? y(p.s) + 19 : y(p.s) - 11).attr('text-anchor', i === 0 ? 'start' : i === pts.length - 1 ? 'end' : 'middle').style('fill', '#EDECEA').style('font-size', '11px').text(p.t);
      svg.append('text').attr('x', x(p.d)).attr('y', H - 10).attr('text-anchor', i === 0 ? 'start' : i === pts.length - 1 ? 'end' : 'middle').text(p.meta ? '2027' : "'" + p.d.slice(2, 4));
    });
    });
  });
  draws.forEach(f => f());
};


load('data/provas.json').then(p => {
  P = p;
  const im = P.filter(x => x.ironman && x.tipo === 'Ironman' && x.total), h = P.filter(x => x.ironman && x.tipo === '70.3');
  const bIM = im.sort((a, b) => sec(a.total) - sec(b.total))[0], b70 = h.filter(x => x.total).sort((a, b) => sec(a.total) - sec(b.total))[0];
  const v = { nim: P.filter(x => x.tipo === 'Ironman').length, n70: h.length, rim: bIM.total, r70: b70.total, rimp: bIM.prova, r70p: b70.prova };
  document.querySelectorAll('[data-k]').forEach(e => { if (v[e.dataset.k] != null) e.textContent = v[e.dataset.k]; });
  tabela('t-im', 'Ironman'); tabela('t-70', '70.3'); evolucao();
  let w = window.innerWidth; window.addEventListener('resize', () => { if (Math.abs(window.innerWidth - w) < 40) return; w = window.innerWidth; evolucao(); });
});
})();
