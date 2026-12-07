// Busca as atividades novas no Strava e acrescenta em data/atividades.json.
// Roda todo dia pelo GitHub Actions (.github/workflows/sync.yml).
// Precisa dos segredos: STRAVA_CLIENT_ID, STRAVA_CLIENT_SECRET, STRAVA_REFRESH_TOKEN.
import { readFile, writeFile } from 'node:fs/promises';

const FILE = new URL('../data/atividades.json', import.meta.url);
const CALOR = new URL('../data/calor-base.json', import.meta.url);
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
  const novas = [], brutas = [];
  for (let page = 1; page < 20; page++) {
    const r = await fetch(`https://www.strava.com/api/v3/athlete/activities?after=${after}&per_page=100&page=${page}`, { headers: { Authorization: 'Bearer ' + access } });
    if (!r.ok) throw new Error('Falha ao listar atividades: ' + r.status + ' ' + await r.text());
    const lote = await r.json();
    if (!lote.length) break;
    lote.forEach(a => { const l = linha(a); if (l && !ids.has(l.id)) { novas.push(l); ids.add(l.id); brutas.push([a, l]); } });
    if (lote.length < 100) break;
  }
  if (!novas.length) { console.log('Nenhuma atividade nova.'); return; }
  await calorBase(brutas);
  const tudo = atual.concat(novas).sort((x, y) => (x.data + x.hora).localeCompare(y.data + y.hora));
  await writeFile(FILE, JSON.stringify(tudo));
  console.log(`${novas.length} atividade(s) nova(s). Total: ${tudo.length}. Mais recente: ${tudo[tudo.length - 1].data}.`);
};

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
