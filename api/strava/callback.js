// Recebe o retorno do Strava e mostra o refresh token para copiar no GitHub.
const page = (title, body) => `<!DOCTYPE html><html lang="pt-BR"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${title}</title>
<style>body{background:#07090C;color:#EEF1F4;font-family:system-ui,sans-serif;padding:32px 20px;max-width:640px;margin:0 auto;line-height:1.5}h1{color:#D4FF2F;font-size:22px}
code{display:block;background:#131921;border:1px solid #2A323C;padding:14px;word-break:break-all;font-size:15px;margin:12px 0;user-select:all}button{background:#D4FF2F;border:0;padding:12px 18px;font-weight:700;cursor:pointer}li{margin:6px 0}</style></head><body>${body}</body></html>`;

export default async function handler(req, res) {
  const { code, error, scope = '' } = req.query || {};
  res.setHeader('Content-Type', 'text/html; charset=utf-8');
  res.setHeader('Cache-Control', 'no-store');
  if (error || !code) { res.status(400).send(page('Strava', '<h1>Autorização cancelada</h1><p>Abra /api/strava/conectar e toque em "Autorizar".</p>')); return; }
  if (!String(scope).includes('activity:read_all')) { res.status(400).send(page('Strava', '<h1>Falta permissão</h1><p>Marque a opção de ver todas as atividades (inclusive privadas) e tente de novo em /api/strava/conectar.</p>')); return; }
  const r = await fetch('https://www.strava.com/oauth/token', {
    method: 'POST', headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ client_id: process.env.STRAVA_CLIENT_ID, client_secret: process.env.STRAVA_CLIENT_SECRET, code, grant_type: 'authorization_code' })
  });
  const j = await r.json();
  if (!r.ok || !j.refresh_token) { res.status(500).send(page('Strava', '<h1>Não deu certo</h1><p>Confira STRAVA_CLIENT_ID e STRAVA_CLIENT_SECRET na Vercel e tente de novo.</p>')); return; }
  const nome = j.athlete ? (j.athlete.firstname || '') : '';
  res.status(200).send(page('Strava conectado', `<h1>Strava conectado${nome ? ', ' + nome : ''}!</h1>
<p>Copie o código abaixo. Ele é a chave que deixa o site buscar seus treinos todo dia.</p>
<code id="t">${j.refresh_token}</code><button onclick="navigator.clipboard.writeText(document.getElementById('t').textContent).then(()=>this.textContent='Copiado ✓')">Copiar</button>
<ol><li>No GitHub, abra o repositório do site → <b>Settings</b> → <b>Secrets and variables</b> → <b>Actions</b>.</li>
<li>Toque em <b>New repository secret</b>, nome <b>STRAVA_REFRESH_TOKEN</b>, e cole o código.</li>
<li>Não compartilhe esse código com ninguém.</li></ol>`));
}
