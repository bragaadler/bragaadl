// Calcula o clima real de cada treino (média do início ao fim e no final),
// usando o histórico hora a hora do Open-Meteo. Lê data/calor-base.json e grava data/calor.json.
// Roda no GitHub Actions (.github/workflows/clima.yml).
import { readFile, writeFile } from 'node:fs/promises';

const LOCAIS = {
  'Ananindeua': [-1.3656, -48.3722], 'Belém': [-1.4558, -48.4902], 'Florianópolis': [-27.5954, -48.548],
  'Nice': [43.7102, 7.262], 'Salinópolis': [-0.6136, -47.3561]
};
const base = JSON.parse(await readFile(new URL('../data/calor-base.json', import.meta.url), 'utf8'));
// Agrupa por local conhecido; sem nome, usa as coordenadas do GPS arredondadas.
const chaveLocal = r => (r.loc && LOCAIS[r.loc]) ? r.loc : (r.lat != null ? `${r.lat.toFixed(2)},${r.lng.toFixed(2)}` : r.loc);
const porLocal = {};
base.forEach(r => (porLocal[chaveLocal(r)] ||= []).push(r));

const serie = {};
for (const [loc, rows] of Object.entries(porLocal)) {
  const c = LOCAIS[loc] || (/^-?\d/.test(loc) ? loc.split(',').map(Number) : null); if (!c) { console.warn('Local sem coordenadas:', loc); continue; }
  const datas = rows.map(r => r.data).sort();
  const url = `https://historical-forecast-api.open-meteo.com/v1/forecast?latitude=${c[0]}&longitude=${c[1]}&start_date=${datas[0]}&end_date=${datas[datas.length - 1]}&hourly=temperature_2m,relative_humidity_2m,apparent_temperature&timezone=auto`;
  const r = await fetch(url);
  if (!r.ok) throw new Error(loc + ': ' + r.status + ' ' + await r.text());
  const j = await r.json();
  const m = new Map();
  j.hourly.time.forEach((t, i) => m.set(t, { t: j.hourly.temperature_2m[i], u: j.hourly.relative_humidity_2m[i], s: j.hourly.apparent_temperature[i] }));
  serie[loc] = m;
  console.log(loc, rows.length, 'treinos,', m.size, 'horas');
}

const p2 = n => String(n).padStart(2, '0');
const chave = d => `${d.getUTCFullYear()}-${p2(d.getUTCMonth() + 1)}-${p2(d.getUTCDate())}T${p2(d.getUTCHours())}:00`;
// valor interpolado entre as duas horas cheias (hora local tratada como UTC só para a conta)
const em = (m, d) => {
  const h0 = new Date(d); h0.setUTCMinutes(0, 0, 0);
  const h1 = new Date(h0.getTime() + 3600e3);
  const a = m.get(chave(h0)), b = m.get(chave(h1));
  if (!a || !b) return a || b || null;
  const f = (d - h0) / 3600e3;
  const L = k => (a[k] == null || b[k] == null ? (a[k] ?? b[k]) : a[k] + (b[k] - a[k]) * f);
  return { t: L('t'), u: L('u'), s: L('s') };
};
const r1 = x => (x == null ? null : Math.round(x * 10) / 10);

const out = base.map(r => {
  const m = serie[chaveLocal(r)]; const o = { ...r };
  if (!m) return o;
  const ini = new Date(r.data + 'T' + r.hora + ':00Z');
  const fim = new Date(ini.getTime() + r.dur * 60e3);
  const pts = [];
  for (let t = ini.getTime(); t <= fim.getTime(); t += 5 * 60e3) { const v = em(m, new Date(t)); if (v) pts.push(v); }
  const vf = em(m, fim), vi = em(m, ini);
  if (!pts.length || !vf || !vi) return o;
  const avg = k => pts.reduce((s, p) => s + p[k], 0) / pts.length;
  Object.assign(o, {
    t_ini: r1(vi.t), s_ini: r1(vi.s), u_ini: Math.round(vi.u),
    t_med: r1(avg('t')), s_med: r1(avg('s')), u_med: Math.round(avg('u')),
    t_fim: r1(vf.t), s_fim: r1(vf.s), u_fim: Math.round(vf.u),
    s_max: r1(Math.max(...pts.map(p => p.s)))
  });
  return o;
});
await writeFile(new URL('../data/calor.json', import.meta.url), JSON.stringify(out));
console.log('ok:', out.filter(r => r.s_med != null).length, 'de', out.length, 'treinos com clima calculado');
