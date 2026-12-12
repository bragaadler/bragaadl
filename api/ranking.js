// Ranking online do jogo Los Gafanhotões (/jogo/los-gafanhotoes).
// Guarda a melhor pontuação de cada nome num banco Upstash Redis ligado ao projeto na Vercel.
// GET  /api/ranking?nome=Fulano  → top 20 e, se houver nome, a posição dele
// POST /api/ranking {nome, pontos, fase, venceu, heroi} → grava se for recorde do nome e devolve o top 20
const BASE = process.env.KV_REST_API_URL || process.env.UPSTASH_REDIS_REST_URL;
const TOKEN = process.env.KV_REST_API_TOKEN || process.env.UPSTASH_REDIS_REST_TOKEN;
const HEROIS = ['GAF01', 'GAF02', 'GAF03', 'GAF04', 'GAF05'];
const KEY = 'lg:rank', INFO = 'lg:info', MAX = 3000000, TOP = 20, LIMITE_POR_MINUTO = 15;

async function redis(cmds) {
  const r = await fetch(BASE + '/pipeline', {
    method: 'POST',
    headers: { Authorization: `Bearer ${TOKEN}`, 'Content-Type': 'application/json' },
    body: JSON.stringify(cmds)
  });
  if (!r.ok) throw new Error('redis ' + r.status);
  return (await r.json()).map(x => { if (x.error) throw new Error(x.error); return x.result; });
}

function limpaNome(n) {
  n = String(n || '').normalize('NFC').replace(/[^\p{L}\p{N} ._-]/gu, '').replace(/\s+/g, ' ').trim().slice(0, 12);
  return n.length >= 2 ? n : null;
}
const chave = n => n.toLowerCase();

async function top() {
  const [z] = await redis([['ZREVRANGE', KEY, '0', String(TOP - 1), 'WITHSCORES']]);
  const ids = [];
  for (let i = 0; i < z.length; i += 2) ids.push(z[i]);
  let infos = [];
  if (ids.length) [infos] = await redis([['HMGET', INFO, ...ids]]);
  return ids.map((id, i) => {
    let inf = {};
    try { inf = JSON.parse(infos[i] || '{}'); } catch { inf = {}; }
    return { nome: inf.nome || id, pontos: Number(z[i * 2 + 1]), fase: inf.fase || 1, venceu: !!inf.venceu, heroi: inf.heroi || '' };
  });
}

async function posicao(id) {
  const [r, s] = await redis([['ZREVRANK', KEY, id], ['ZSCORE', KEY, id]]);
  return r == null ? {} : { posicao: r + 1, melhor: Number(s) };
}

// Correção única (pedido do dono): tira 15.000 do recorde de "adler" feito antes da regra nova de bônus.
// Só age se o recorde ainda for 305220, e uma única vez. Remover depois de aplicada.
async function correcaoAdler() {
  const [atual] = await redis([['ZSCORE', KEY, 'adler']]);
  if (Number(atual) !== 305220) return;
  const [ok] = await redis([['SET', 'lg:mig:adler-15000', '1', 'NX']]);
  if (ok === 'OK') await redis([['ZADD', KEY, '290220', 'adler']]);
}

export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  if (!BASE || !TOKEN) { res.status(503).json({ erro: 'Ranking ainda não configurado' }); return; }
  try {
    if (req.method === 'GET') {
      await correcaoAdler();
      const n = limpaNome(req.query && req.query.nome);
      const out = { top: await top() };
      if (n) Object.assign(out, await posicao(chave(n)));
      res.status(200).json(out);
      return;
    }
    if (req.method !== 'POST') { res.setHeader('Allow', 'GET, POST'); res.status(405).json({ erro: 'Método não permitido' }); return; }

    let b = req.body;
    if (typeof b === 'string') { try { b = JSON.parse(b); } catch { b = {}; } }
    b = b || {};
    const nome = limpaNome(b.nome);
    const pontos = Math.floor(Number(b.pontos));
    const fase = Math.min(5, Math.max(1, Math.floor(Number(b.fase)) || 1));
    if (!nome) { res.status(400).json({ erro: 'Nome inválido' }); return; }
    if (!Number.isFinite(pontos) || pontos < 0 || pontos > MAX) { res.status(400).json({ erro: 'Pontuação inválida' }); return; }

    const ip = String(req.headers['x-forwarded-for'] || '').split(',')[0].trim() || 'desconhecido';
    const [n] = await redis([['INCR', 'lg:rl:' + ip]]);
    if (n === 1) await redis([['EXPIRE', 'lg:rl:' + ip, '60']]);
    if (n > LIMITE_POR_MINUTO) { res.status(429).json({ erro: 'Muitas tentativas, espere um minuto' }); return; }

    const id = chave(nome);
    const [antes] = await redis([['ZSCORE', KEY, id]]);
    const recorde = antes == null || pontos > Number(antes);
    if (recorde) {
      await redis([
        ['ZADD', KEY, String(pontos), id],
        ['HSET', INFO, id, JSON.stringify({ nome, fase, venceu: !!b.venceu, heroi: HEROIS.includes(b.heroi) ? b.heroi : '', quando: Date.now() })]
      ]);
    }
    res.status(200).json({ top: await top(), ...(await posicao(id)), recorde });
  } catch (e) {
    res.status(500).json({ erro: 'Falha no ranking' });
  }
}
