# Site do Adler Braga · Triathlon

Site estático (HTML, CSS e JS, sem build) com as métricas de treino do Strava, provas, contador para o Ironman Brasil 2027, portfólio de atleta e a página do Mundial 70.3 em Nice.

## Páginas
- `index.html` — início: sobre, meta 2027, destaques, estatísticas, progressão, geografia e treinos recentes
- `portfolio.html` — portfólio de atleta e cotas de patrocínio
- `nice.html` — Mundial Ironman 70.3 Nice 2026

## Onde mudar as coisas
| O quê | Arquivo |
|---|---|
| Texto "Quem sou" e frase do topo | `index.html` |
| Data/meta do contador e links das redes | `assets/js/common.js` (`PROVA` e `SOCIAL`) |
| Títulos, cotas e textos do portfólio | `portfolio.html` |
| Fotos | `assets/img/` (mesmo nome = troca automática) |
| Provas e parciais | `data/provas.json` |

## Atualização automática pelo Strava
O GitHub Actions roda `scripts/sync-strava.mjs` todo dia às 12:00 (Brasília), acrescenta os treinos novos em `data/atividades.json` e a Vercel publica sozinha.

1. **Strava** → strava.com/settings/api → em *Authorization Callback Domain* coloque o domínio da Vercel (ex.: `adler-braga.vercel.app`, sem https).
2. **Vercel** → projeto → *Settings → Environment Variables*: `STRAVA_CLIENT_ID` e `STRAVA_CLIENT_SECRET`. Depois faça *Redeploy*.
3. Abra `https://SEU-SITE.vercel.app/api/strava/conectar`, autorize e copie o código que aparece.
4. **GitHub** → repositório → *Settings → Secrets and variables → Actions* → crie `STRAVA_CLIENT_ID`, `STRAVA_CLIENT_SECRET` e `STRAVA_REFRESH_TOKEN` (o código do passo 3).
5. Em *Actions → Sincronizar Strava → Run workflow* para testar na hora.

Dados do Strava · Powered by Strava.
