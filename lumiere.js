// Le reflet : une lumière lente qui glisse sur les lignes du fond, et une autre qui fait le tour du bouton principal.
// Fluidité : tout le trajet est calculé d'avance (position, transparence, accélération comprise), puis confié en une fois au moteur graphique. Seuls « transform » et « opacity » changent, à vitesse « linear » :
// c'est la condition pour que Safari anime sans repasser par la page, donc sans saccade même quand l'app calcule. Ne rien animer d'autre ici.
// Rien ne tourne quand l'app est cachée (iOS suspend les animations) ni avec « Réduire les animations ».
const Lumiere = (() => {
  const calme = matchMedia('(prefers-reduced-motion:reduce)'), borne = (v, a, b) => Math.max(a, Math.min(b, v)), doux = f => f - Math.sin(2 * Math.PI * f) / (2 * Math.PI) * .55;
  const TACHES = 16, LONG = 190, LARG = 54, HAUT = 7, HALO = 120, MS = 7200, SUITE = 4200, PAS = 72, TOUR = 9000;
  let boite, cache = new Map(), taille = '', tourne = 0, rang = 0;

  /* ---------- sur les lignes ---------- */
  // Le tracé, mesuré une seule fois en points réguliers : [x, y, angle] tous les 1/240.
  function mesurer(d, k, y0) {
    const p = document.createElementNS('http://www.w3.org/2000/svg', 'path'); p.setAttribute('d', d); const T = p.getTotalLength(), q = Array.from({ length: 241 }, (_, i) => p.getPointAtLength(T * i / 240)), l = [];
    let av = null; for (let i = 0; i < 241; i++) { const a = q[Math.max(0, i - 1)], b = q[Math.min(240, i + 1)]; let g = Math.atan2(b.y - a.y, b.x - a.x); if (av != null) while (g - av > Math.PI) g -= 2 * Math.PI; if (av != null) while (av - g > Math.PI) g += 2 * Math.PI; av = g; l.push([q[i].x * k, q[i].y * k + y0, g]); }
    return { T, en(s) { const f = borne(s / T, 0, 1) * 240, i = Math.min(239, f | 0), u = f - i; return l[i].map((v, j) => v + (l[i + 1][j] - v) * u); } };
  }
  function passage(zone, i) {
    const cle = zone + i; if (cache.has(cle)) return cache.get(cle);
    const L = boite.clientWidth, H = boite.clientHeight, k = L / 393, [d, bleu, , force] = TRAITS[zone][i], m = mesurer(d, k, zone === 'haut' ? 0 : zone === 'milieu' ? H * .61 - 230 * k : H - 852 * k), g = document.createElement('div'); g.className = 'passe ' + zone + (bleu ? ' bleu' : '');
    const tache = (retard, l, h, op, cl) => {
      const e = document.createElement('i'), im = []; e.className = cl; e.style.cssText = `width:${l}px;height:${h}px;margin:${-h / 2}px 0 0 ${-l / 2}px`; g.append(e);
      for (let j = 0; j <= PAS; j++) { const f = j / PAS, s = doux(f) * (m.T + LONG) - retard, [x, y, a] = m.en(s), bord = borne(s / 50, 0, 1) * borne((m.T - s) / 50, 0, 1); im.push({ transform: `translate3d(${x.toFixed(2)}px,${y.toFixed(2)}px,0) rotate(${a.toFixed(4)}rad)`, opacity: +(op * force * bord * Math.sin(Math.PI * f) ** .5).toFixed(4) }); }
      return [e, im];
    };
    const l = [tache(LONG / 2, HALO, HALO, .22, 'halo')]; for (let j = 0; j < TACHES; j++) { const u = j / (TACHES - 1); l.push(tache(u * LONG, LARG, HAUT, .34 * Math.sin(Math.PI * (u * .9 + .05)), 'fil')); }
    const r = { g, l }; cache.set(cle, r); return r;
  }
  const visibles = () => document.body.classList.contains('large') ? [['milieu', 4], ['pied', 2], ['haut', 0], ['milieu', 2], ['pied', 0], ['milieu', 0]] : document.querySelector('#vue .cine') ? [['pied', 0], ['pied', 2]] : [['pied', 2], ['haut', 0], ['pied', 0]];
  function suivant() {
    clearTimeout(tourne); if (document.hidden || calme.matches) return; tourne = setTimeout(suivant, SUITE);
    const t = innerWidth + 'x' + innerHeight; if (t !== taille) { taille = t; cache = new Map(); boite.textContent = ''; }
    const v = visibles(), { g, l } = passage(...v[rang++ % v.length]); if (g.isConnected) return; boite.append(g);
    const a = l.map(([e, im]) => e.animate(im, { duration: MS, easing: 'linear', fill: 'both' })), debut = document.timeline.currentTime; a.forEach(x => { x.startTime = debut; }); // toutes parties au même instant
    a[0].onfinish = () => { a.forEach(x => x.cancel()); g.remove(); };
  }

  /* ---------- autour du bouton ---------- */
  // Le tour d'une pilule L × H, à vitesse constante : la lumière passe sous un liseré qui a exactement la forme du bouton.
  function tour(L, H) {
    const r = H / 2, d = L - H, arc = Math.PI * r, P = 2 * d + 2 * arc, n = 96, im = [];
    for (let j = 0; j <= n; j++) {
      let s = P * j / n, x, y; if (s <= d) { x = r + s; y = 0; } else if (s <= d + arc) { const a = (s - d) / r; x = r + d + r * Math.sin(a); y = r - r * Math.cos(a); } else if (s <= 2 * d + arc) { x = r + d - (s - d - arc); y = H; } else { const a = (s - 2 * d - arc) / r; x = r - r * Math.sin(a); y = r + r * Math.cos(a); }
      im.push({ transform: `translate3d(${x.toFixed(2)}px,${y.toFixed(2)}px,0)` });
    }
    return im;
  }
  function bouton() {
    if (calme.matches) return;
    for (const b of document.querySelectorAll('#bas .btn:not(.doux):not(.nu):last-child,.scene .btn')) {
      if (b.querySelector('.tour') || !b.offsetWidth) continue; const t = document.createElement('span'); t.className = 'tour'; t.setAttribute('aria-hidden', 'true'); t.innerHTML = '<i></i>'; b.append(t);
      t.firstChild.animate(tour(b.offsetWidth, b.offsetHeight), { duration: TOUR, iterations: Infinity, easing: 'linear' }).startTime = 0; // même départ pour tous : quand l'écran se met à jour, la lumière reprend où elle était
    }
  }
  function demarrer() {
    boite = document.querySelector('#lueurs'); document.addEventListener('visibilitychange', () => document.hidden ? clearTimeout(tourne) : tourne = setTimeout(suivant, 900)); calme.addEventListener?.('change', () => { if (!calme.matches) suivant(); }); tourne = setTimeout(suivant, 1200);
  }
  return { demarrer, bouton, passage: (z, i) => passage(z, i) };
})();
