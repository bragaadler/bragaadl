// Busca as atividades novas no Strava e acrescenta em data/atividades.json.
// Roda todo dia pelo GitHub Actions (.github/workflows/sync.yml).
// Precisa dos segredos: STRAVA_CLIENT_ID, STRAVA_CLIENT_SECRET, STRAVA_REFRESH_TOKEN.
import { readFile, writeFile } from 'node:fs/promises';

const FILE = new URL('../data/atividades.json', import.meta.url);
const CALOR = new URL('../data/calor-base.json', import.meta.url);
const PARC = new URL('../data/parciais.json', import.meta.url);
const VOLT = new URL('../data/voltas.json', import.meta.url);
const { STRAVA_CLIENT_ID, STRAVA_CLIENT_SECRET, STRAVA_REFRESH_TOKEN } = process.env;
if (!STRAVA_CLIENT_ID || !STRAVA_CLIENT_SECRET || !STRAVA_REFRESH_TOKEN) {
  console.log('Strava ainda não configurado (faltam os segredos STRAVA_CLIENT_ID, STRAVA_CLIENT_SECRET ou STRAVA_REFRESH_TOKEN). Nada a fazer.');
  process.exit(0);
}

const ESPORTE = {
  Run: 'Corrida', TrailRun: 'Corrida', VirtualRun: 'Corrida',
  Ride: 'Bike', VirtualRide: 'Bike', MountainBikeRide: 'Bike', GravelRide: 'Bike', EBikeRide: 'Bike', EMountainBikeRide: 'Bike',
  Swim: 'Natação',
  WeightTraining: 'Força', Crossfit: 'Força', Workout: 'Força'
};

const token = async () => {
  const r = await fetch('https://www.strava.com/oauth/token', {
    method: 'POST', headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ client_id: STRAVA_CLIENT_ID, client_secret: STRAVA_CLIENT_SECRET, grant_type: 'refresh_token', refresh_token: STRAVA_REFRESH_TOKEN })
  });
  if (!r.ok) throw new Error('Falha ao renovar o token do Strava: ' + r.status + ' ' + await r.text());
  const j = await r.json();
  if (j.refresh_token && j.refresh_token !== STRAVA_REFRESH_TOKEN) console.warn('Aviso: o Strava devolveu um refresh token novo. Atualize o segredo STRAVA_REFRESH_TOKEN se a sincronização falhar.');
  return j.access_token;
};

const linha = a => {
  const esporte = ESPORTE[a.sport_type] || ESPORTE[a.type];
  if (!esporte) return null;
  const local = a.start_date_local; // "2026-12-03T05:44:08Z" (hora local marcada como Z)
  const km = esporte === 'Força' ? 0 : (a.distance || 0) / 1000;
  const vel = a.average_speed || 0;
  const virtual = String(a.sport_type || '').startsWith('Virtual');
  return {
    id: String(a.id),
    data: local.slice(0, 10),
    hora: local.slice(11, 16),
    esporte,
    tipo: a.sport_type || a.type,
    nome: a.name,
    local: [a.location_city, a.location_state, a.location_country].filter(Boolean).join(', '),
    indoor: Boolean(a.trainer || virtual || (esporte === 'Natação' && !(a.start_latlng || []).length) || esporte === 'Força'),
    dist_km: Math.round(km * 100) / 100,
    tempo_min: Math.round((a.moving_time || 0) / 60 * 100) / 100,
    elev_m: Math.round(a.total_elevation_gain || 0),
    vel_kmh: vel ? Math.round(vel * 3.6 * 100) / 100 : null,
    pace_s: esporte === 'Corrida' && vel ? Math.round(1000 / vel) : esporte === 'Natação' && vel ? Math.round(100 / vel) : null,
    fc_media: a.average_heartrate ? Math.round(a.average_heartrate) : null,
    w: esporte === 'Bike' && a.device_watts && a.average_watts ? Math.round(a.average_watts) : null,
    tss: null,
    prova: a.workout_type === 1 || a.workout_type === 11
  };
};

const main = async () => {
  const atual = JSON.parse(await readFile(FILE, 'utf8'));
  const ids = new Set(atual.map(r => r.id));
  const ultima = atual.reduce((m, r) => r.data > m ? r.data : m, '2000-01-01');
  // volta 3 dias para pegar atividades enviadas com atraso
  const after = Math.floor(new Date(ultima + 'T00:00:00Z').getTime() / 1000) - 3 * 86400;
  const access = await token();
  const novas = [], brutas = []; let mudou = false;
  for (let page = 1; page < 20; page++) {
    const r = await fetch(`https://www.strava.com/api/v3/athlete/activities?after=${after}&per_page=100&page=${page}`, { headers: { Authorization: 'Bearer ' + access } });
    if (!r.ok) throw new Error('Falha ao listar atividades: ' + r.status + ' ' + await r.text());
    const lote = await r.json();
    if (!lote.length) break;
    lote.forEach(a => {
      const l = linha(a); if (!l) return;
      if (!ids.has(l.id)) { novas.push(l); ids.add(l.id); brutas.push([a, l]); return; }
      // já existe: atualiza nome e marcação de prova (o atleta pode renomear ou marcar como prova depois)
      const i = atual.findIndex(r => r.id === l.id);
      if (i >= 0 && (atual[i].nome !== l.nome || atual[i].prova !== l.prova)) { atual[i].nome = l.nome; atual[i].prova = l.prova; mudou = true; }
    });
    if (lote.length < 100) break;
  }
  const tudo = atual.concat(novas).sort((x, y) => (x.data + x.hora).localeCompare(y.data + y.hora));
  if (novas.length || mudou) await writeFile(FILE, JSON.stringify(tudo));
  if (novas.length) { await calorBase(brutas); console.log(`${novas.length} atividade(s) nova(s). Total: ${tudo.length}. Mais recente: ${tudo[tudo.length - 1].data}.`); }
  else console.log('Nenhuma atividade nova.' + (mudou ? ' Nomes/provas atualizados.' : ''));
  await potencia(tudo, access);
  await parciais(tudo, access);
  await voltas(tudo, access);
};

// Voltas (laps) dos treinos estruturados no rolo: tempo, potência e velocidade de cada bloco (data/voltas.json).
async function voltas(tudo, access) {
  let V = {};
  try { V = JSON.parse(await readFile(VOLT, 'utf8')); } catch { }
  const limite = new Date(Date.now() - 180 * 86400e3).toISOString().slice(0, 10);
  const faltam = tudo.filter(r => r.esporte === 'Bike' && r.indoor && /workout/i.test(r.nome || '') && r.data >= limite && !V[r.id]).slice(-60);
  let n = 0;
  for (const r of faltam) {
    const res = await fetch(`https://www.strava.com/api/v3/activities/${r.id}/laps`, { headers: { Authorization: 'Bearer ' + access } });
    if (!res.ok) { console.warn('Voltas: falha em ' + r.id + ' (' + res.status + ')'); if (res.status === 429) break; continue; }
    const laps = await res.json();
    const lv = laps.filter(l => l.elapsed_time >= 5).map(l => ({ t: l.elapsed_time, w: l.average_watts ? Math.round(l.average_watts) : null, v: l.average_speed ? Math.round(l.average_speed * 36) / 10 : null }));
    V[r.id] = lv.length > 1 ? lv : []; n++;
  }
  if (!n) return;
  await writeFile(VOLT, JSON.stringify(V));
  console.log(n + ' treino(s) de rolo com voltas adicionadas.');
}

// Potência média (só com medidor de potência: rolo/power meter). Preenche uma vez as bikes antigas que ainda não têm o campo.
async function potencia(tudo, access) {
  const falta = tudo.filter(r => r.esporte === 'Bike' && !('w' in r));
  if (!falta.length) return;
  const idx = new Map(tudo.map(r => [r.id, r]));
  for (let page = 1; page <= 40; page++) {
    const res = await fetch(`https://www.strava.com/api/v3/athlete/activities?per_page=200&page=${page}`, { headers: { Authorization: 'Bearer ' + access } });
    if (!res.ok) { console.warn('Potência: falha na página ' + page + ' (' + res.status + ')'); return; }
    const lote = await res.json(); if (!lote.length) break;
    lote.forEach(a => { const r = idx.get(String(a.id)); if (r && r.esporte === 'Bike') r.w = a.device_watts && a.average_watts ? Math.round(a.average_watts) : null; });
  }
  tudo.forEach(r => { if (r.esporte === 'Bike' && !('w' in r)) r.w = null; });
  await writeFile(FILE, JSON.stringify(tudo));
  console.log('Potência média preenchida em ' + tudo.filter(r => r.w).length + ' pedais.');
}

// Parciais por km das corridas marcadas como prova (data/parciais.json), para o cartão da prova no site.
async function parciais(tudo, access) {
  let P = {};
  try { P = JSON.parse(await readFile(PARC, 'utf8')); } catch { }
  const limite = new Date(Date.now() - 45 * 86400e3).toISOString().slice(0, 10);
  const faltam = tudo.filter(r => r.prova && r.esporte === 'Corrida' && r.data >= limite && !P[r.id]);
  let n = 0;
  for (const r of faltam) {
    const res = await fetch(`https://www.strava.com/api/v3/activities/${r.id}`, { headers: { Authorization: 'Bearer ' + access } });
    if (!res.ok) { console.warn('Parciais: falha em ' + r.id + ' (' + res.status + ')'); continue; }
    const a = await res.json();
    const km = (a.laps || []).length > 1 && (a.laps || []).every(x => Math.abs(x.distance - 1000) < 30 || x === a.laps[a.laps.length - 1]) ? a.laps : (a.splits_metric || []);
    const sm = a.splits_metric || [];
    const sp = km.filter(x => x.distance > 50).map((x, i) => {
      // elevação líquida do km (sobe +, desce −), dos splits por km do Strava
      const el = sm[i] && sm[i].elevation_difference != null ? Math.round(sm[i].elevation_difference * 10) / 10 : null;
      return { d: Math.round(x.distance), s: x.elapsed_time, fc: x.average_heartrate ? Math.round(x.average_heartrate) : null, el };
    });
    if (!sp.length) continue;
    P[r.id] = sp; n++;
  }
  if (!n) return;
  await writeFile(PARC, JSON.stringify(P));
  console.log(n + ' prova(s) com parciais adicionadas.');
}

// Acrescenta os treinos ao ar livre em data/calor-base.json, para o clima ser calculado (scripts/clima.mjs).
// Natação sem GPS = piscina descoberta em Ananindeua.
async function calorBase(brutas) {
  let base = [];
  try { base = JSON.parse(await readFile(CALOR, 'utf8')); } catch { }
  const ids = new Set(base.map(r => r.id)); let n = 0;
  for (const [a, l] of brutas) {
    if (ids.has(l.id) || !['Corrida', 'Bike', 'Natação'].includes(l.esporte)) continue;
    const virtual = String(a.sport_type || '').startsWith('Virtual');
    const ll = a.start_latlng || [];
    if (a.trainer || virtual) continue;
    if (l.esporte !== 'Natação' && ll.length !== 2) continue;
    if (l.dist_km < (l.esporte === 'Natação' ? 0.3 : 1)) continue;
    const mov = (a.moving_time || 0) / 60, el = (a.elapsed_time || 0) / 60;
    const dur = Math.round(Math.min(el, l.esporte === 'Natação' ? mov * 2.5 : mov * 1.6 + 30) * 10) / 10;
    const row = { id: l.id, data: l.data, hora: l.hora, esporte: l.esporte, nome: l.nome, km: l.dist_km, dur };
    if (ll.length === 2) { row.lat = ll[0]; row.lng = ll[1]; row.loc = ''; } else { row.loc = 'Ananindeua'; row.piscina = true; }
    base.push(row); n++;
  }
  if (!n) return;
  base.sort((x, y) => (x.data + x.hora).localeCompare(y.data + y.hora));
  await writeFile(CALOR, JSON.stringify(base));
  console.log(n + ' treino(s) ao ar livre adicionados para o cálculo do clima.');
}

main().catch(e => { console.error(e.message); process.exit(1); });
