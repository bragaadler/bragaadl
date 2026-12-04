// Abre a tela de autorização do Strava. Use uma vez: https://SEU-SITE.vercel.app/api/strava/conectar
export default function handler(req, res) {
  const id = process.env.STRAVA_CLIENT_ID;
  if (!id) { res.status(500).send('Configure STRAVA_CLIENT_ID nas variáveis de ambiente da Vercel.'); return; }
  const redirect = `https://${req.headers.host}/api/strava/callback`;
  const url = 'https://www.strava.com/oauth/authorize?' + new URLSearchParams({
    client_id: id, response_type: 'code', redirect_uri: redirect, approval_prompt: 'force', scope: 'read,activity:read_all'
  });
  res.writeHead(302, { Location: url }); res.end();
}
