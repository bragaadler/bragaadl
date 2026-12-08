// Utilidades compartilhadas por todas as páginas
window.AB = (() => {
  const C = { 'Corrida': '#EDECEA', 'Bike': '#133CA8', 'Natação': '#8DB4FF', 'Força': '#9AA3AD' };
  const AB3 = { 'Corrida': 'RUN', 'Bike': 'BIKE', 'Natação': 'SWIM', 'Força': 'GYM' };
  const SOCIAL = {
    instagram: 'https://www.instagram.com/braga.adl/',
    tiktok: 'https://www.tiktok.com/@braga.adl',
    youtube: 'https://www.youtube.com/@braga.adltri',
    strava: 'https://www.strava.com/athletes/51479946'
  };
  // Ironman Brasil 2027 — Florianópolis, 13/06/2027 (largada prevista 06:45, horário de Brasília)
  const PROVA = { nome: 'Ironman Brasil 2027', data: '2027-06-13T06:45:00-03:00', meta: '9:10' };

  const br = (n, d = 0) => n == null || !isFinite(n) ? '—' : Number(n).toLocaleString('pt-BR', { minimumFractionDigits: d, maximumFractionDigits: d });
  const mmss = s => { if (s == null || !isFinite(s)) return '—'; s = Math.round(s); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); };
  const hms = min => { if (min == null) return '—'; const s = Math.round(min * 60), h = Math.floor(s / 3600), m = Math.floor(s % 3600 / 60), x = s % 60; return (h ? h + ':' + String(m).padStart(2, '0') : m) + ':' + String(x).padStart(2, '0'); };
  const hm = min => { const t = Math.round(min || 0); return Math.floor(t / 60) + 'h' + String(t % 60).padStart(2, '0'); };
  const sec = t => { if (!t) return null; return String(t).split(':').map(Number).reduce((s, v) => s * 60 + v, 0); };
  const fmtS = s => { s = Math.round(s); const h = Math.floor(s / 3600), m = Math.floor(s % 3600 / 60), x = s % 60; return (h ? h + ':' + String(m).padStart(2, '0') : m) + ':' + String(x).padStart(2, '0'); };
  const dbr = s => s ? s.slice(8, 10) + '/' + s.slice(5, 7) + '/' + s.slice(0, 4) : '—';
  const iso = d => d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
  const hoje = () => { const d = new Date(); d.setHours(12, 0, 0, 0); return d; };
  const ritmo = r => r.esporte === 'Corrida' && r.pace_s ? mmss(r.pace_s) + ' /km' : r.esporte === 'Natação' && r.pace_s ? mmss(r.pace_s) + ' /100m' : r.esporte === 'Bike' && r.vel_kmh ? br(r.vel_kmh, 1) + ' km/h' : '—';
  const dist = r => r.esporte === 'Força' ? '—' : r.esporte === 'Natação' ? br(Math.round(r.dist_km * 1000)) + ' m' : br(r.dist_km, 1) + ' km';
  const el = (t, cls, txt, parent) => { const e = document.createElement(t); if (cls) e.className = cls; if (txt != null) e.textContent = txt; if (parent) parent.appendChild(e); return e; };
  const tip = box => { let t = box.querySelector('.tip'); if (!t) { t = el('div', 'tip', null, box); t.hidden = true; } return t; };
  const mov = (box, t, ev, txt) => { const r = box.getBoundingClientRect(); const x = ev.clientX - r.left, y = ev.clientY - r.top; t.hidden = false; t.textContent = txt; t.style.left = Math.max(0, Math.min(x + 12, box.clientWidth - t.offsetWidth - 4)) + 'px'; t.style.top = Math.max(0, y - 38) + 'px'; };

  const cache = {};
  const load = path => cache[path] || (cache[path] = fetch(path, { cache: 'no-cache' }).then(r => { if (!r.ok) throw new Error(path); return r.json(); }));

  const ICONS = {
    instagram: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2.2c3.2 0 3.6 0 4.8.1 3.3.1 4.8 1.7 4.9 4.9.1 1.3.1 1.6.1 4.8s0 3.6-.1 4.8c-.1 3.2-1.7 4.8-4.9 4.9-1.3.1-1.6.1-4.8.1s-3.6 0-4.8-.1c-3.3-.1-4.8-1.7-4.9-4.9C2.2 15.6 2.2 15.2 2.2 12s0-3.6.1-4.8C2.4 3.9 3.9 2.4 7.2 2.3 8.4 2.2 8.8 2.2 12 2.2zM12 0C8.7 0 8.3 0 7.1.1 2.7.3.3 2.7.1 7.1 0 8.3 0 8.7 0 12s0 3.7.1 4.9c.2 4.4 2.6 6.8 7 7 1.2.1 1.6.1 4.9.1s3.7 0 4.9-.1c4.4-.2 6.8-2.6 7-7 .1-1.2.1-1.6.1-4.9s0-3.7-.1-4.9c-.2-4.4-2.6-6.8-7-7C15.7 0 15.3 0 12 0zm0 5.8a6.2 6.2 0 100 12.4 6.2 6.2 0 000-12.4zM12 16a4 4 0 110-8 4 4 0 010 8zm6.4-11.8a1.4 1.4 0 100 2.9 1.4 1.4 0 000-2.9z"/></svg>',
    tiktok: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M19.6 6.7a4.8 4.8 0 01-3.8-4.2V2h-3.4v13.7a2.9 2.9 0 01-5.2 1.7 2.9 2.9 0 013.2-4.5V9.4a6.3 6.3 0 00-5.4 10.7 6.3 6.3 0 0010.8-4.4V8.7a8.2 8.2 0 004.8 1.5V6.8l-1-.1z"/></svg>',
    youtube: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M23.5 6.2a3 3 0 00-2.1-2.1C19.5 3.6 12 3.6 12 3.6s-7.5 0-9.4.5A3 3 0 00.5 6.2 31 31 0 000 12a31 31 0 00.5 5.8 3 3 0 002.1 2.1c1.9.5 9.4.5 9.4.5s7.5 0 9.4-.5a3 3 0 002.1-2.1A31 31 0 0024 12a31 31 0 00-.5-5.8zM9.6 15.6V8.4l6.3 3.6-6.3 3.6z"/></svg>',
    strava: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15.4 17.9l-2.1-4.1h-3.1l5.2 10.2 5.1-10.2h-3.1zM10.2 0L3.3 13.8h4.1l2.8-5.5 2.8 5.5h4.1z"/></svg>'
  };
  const socials = target => {
    [['instagram', '@braga.adl'], ['tiktok', '@braga.adl'], ['youtube', '@braga.adltri'], ['strava', 'Adler Braga']].forEach(([k, h]) => {
      const a = el('a', null, null, target); a.href = SOCIAL[k]; a.target = '_blank'; a.rel = 'noopener';
      a.setAttribute('aria-label', k + ' ' + h);
      const tpl = document.createElement('template'); tpl.innerHTML = ICONS[k]; a.appendChild(tpl.content.firstChild);
      el('span', null, h, a);
    });
  };

  // menu mobile + item ativo
  const nav = () => {
    const brand = document.querySelector('.brand');
    if (brand) brand.addEventListener('click', e => {
      if (document.getElementById('sobre')) { e.preventDefault(); window.scrollTo({ top: 0, behavior: 'smooth' }); try { history.replaceState(null, '', location.pathname + location.search); } catch (err) { } }
    });
    const b = document.querySelector('.burger'), n = document.querySelector('.nav');
    if (b && n) {
      b.addEventListener('click', () => { const o = n.classList.toggle('open'); b.setAttribute('aria-expanded', String(o)); b.textContent = o ? '✕' : '☰'; });
      n.querySelectorAll('a').forEach(a => a.addEventListener('click', () => { n.classList.remove('open'); b.textContent = '☰'; b.setAttribute('aria-expanded', 'false'); }));
    }
    const links = [...document.querySelectorAll('.nav a[href^="#"]')];
    if (links.length && 'IntersectionObserver' in window) {
      const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) links.forEach(a => a.classList.toggle('on', a.getAttribute('href') === '#' + e.target.id)); }), { rootMargin: '-45% 0px -50% 0px' });
      links.forEach(a => { const s = document.querySelector(a.getAttribute('href')); if (s) io.observe(s); });
    }
  };

  const reveal = () => {
    const els = document.querySelectorAll('.reveal');
    if (!('IntersectionObserver' in window)) { els.forEach(e => e.classList.add('in')); return; }
    const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } }), { threshold: .08 });
    els.forEach(e => io.observe(e));
  };

  // contador do Ironman Brasil 2027
  const countdown = (planHref) => {
    const box = el('aside', 'cd', null, document.body); box.setAttribute('aria-label', 'Contagem regressiva');
    const mini = el('button', 'cd-mini', 'IM 2027', document.body); mini.type = 'button'; mini.setAttribute('aria-label', 'Abrir contagem regressiva do Ironman Brasil 2027');
    const x = el('button', 'x', '✕', box); x.type = 'button'; x.setAttribute('aria-label', 'Fechar');
    el('div', 'lbl', 'Próxima prova-alvo · Florianópolis', box);
    const t = el('div', 't', null, box); t.append('Ironman Brasil '); el('b', null, '2027', t);
    const row = el('div', 'row', null, box);
    const c1 = el('div', null, null, row); el('div', 'lbl', 'Largada em', c1); const clock = el('div', 'clock', null, c1);
    const c2 = el('div', null, null, row); c2.style.textAlign = 'right'; el('div', 'lbl', 'Meta', c2);
    el('div', 'goal', PROVA.meta, c2);
    const a = el('a', 'btn', 'Ver o plano', box); a.href = planHref;
    const target = new Date(PROVA.data).getTime();
    const tick = () => {
      let s = Math.max(0, Math.floor((target - Date.now()) / 1000));
      const d = Math.floor(s / 86400); s -= d * 86400; const h = Math.floor(s / 3600); s -= h * 3600; const m = Math.floor(s / 60); s -= m * 60;
      clock.replaceChildren();
      [[d, 'd'], [h, 'h'], [m, 'm'], [s, 's']].forEach(([v, u]) => { clock.append(String(v)); el('small', null, u, clock); });
      mini.textContent = 'IM 2027 · ' + d + 'd ' + h + 'h ' + String(m).padStart(2, '0') + 'm';
    };
    tick(); setInterval(tick, 1000);
    let pref = null; try { pref = sessionStorage.getItem('cd-closed'); } catch (e) { }
    const closed = pref === '1' || (pref === null && window.innerWidth <= 600);
    const show = v => { box.style.display = v ? '' : 'none'; mini.style.display = v ? 'none' : 'block'; };
    show(!closed);
    x.addEventListener('click', () => { show(false); try { sessionStorage.setItem('cd-closed', '1'); } catch (e) { } });
    mini.addEventListener('click', () => { show(true); try { sessionStorage.setItem('cd-closed', '0'); } catch (e) { } });
  };

  const footer = (ultima) => {
    const f = document.querySelector('.foot'); if (!f) return;
    const s = f.querySelector('.socials'); if (s && !s.children.length) socials(s);
    const u = f.querySelector('[data-upd]'); if (!u) return;
    if (ultima) u.textContent = dbr(ultima);
    else load('data/atividades.json').then(A => { if (A.length) u.textContent = dbr(A[A.length - 1].data); }).catch(() => {});
  };

  const syncLabel = ultima => {
    const s = document.querySelector('.brand .sync'); if (!s || !ultima) return;
    const d = Math.round((hoje() - new Date(ultima + 'T12:00')) / 864e5);
    s.textContent = '· último treino ' + (d <= 0 ? 'hoje' : d === 1 ? 'ontem' : 'há ' + d + ' dias');
  };

  const icons = () => document.querySelectorAll('[data-icon]').forEach(e => { const t = document.createElement('template'); t.innerHTML = ICONS[e.dataset.icon] || ''; if (t.content.firstChild) e.replaceChildren(t.content.firstChild); });

  return { icons, C, AB3, SOCIAL, PROVA, br, mmss, hms, hm, sec, fmtS, dbr, iso, hoje, ritmo, dist, el, tip, mov, load, socials, nav, reveal, countdown, footer, syncLabel };
})();
