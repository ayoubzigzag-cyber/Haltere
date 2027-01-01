// Les gestes et les mouvements : onglets en verre qu'on fait glisser, écrans qui se poussent, feuilles qu'on referme au doigt, lignes qu'on glisse, listes qu'on réordonne.
// Rien ici ne touche aux données : chaque geste finit par appeler une action de l'app. « Réduire les animations » coupe les mouvements, pas les actions.
const Gestes = x => {
  const { $, A } = x, calme = matchMedia('(prefers-reduced-motion:reduce)'), W = () => innerWidth, borne = (v, a, b) => Math.max(a, Math.min(b, v));
  let avale = 0; // après un geste, le clic qui suit ne compte pas
  const avaler = () => { avale = Date.now(); };
  document.addEventListener('click', e => { if (Date.now() - avale < 350 && e.isTrusted) { e.stopPropagation(); e.preventDefault(); avale = 0; } }, true);

  /* ---------- copie inerte d'un morceau d'écran, pour l'animer pendant que le vrai change ---------- */
  function copie(el) {
    const c = el.cloneNode(true), v = el.querySelectorAll('input,textarea,select'); c.querySelectorAll('input,textarea,select').forEach((i, k) => { i.value = v[k].value; });
    c.removeAttribute('id'); c.querySelectorAll('[id]').forEach(e => e.removeAttribute('id')); return c;
  }
  let fant = null;
  function fantome(sens) {
    fant?.remove(); const g = document.createElement('div'), m = copie($('#vue')); g.className = 'fantome ' + sens; g.inert = true; g.setAttribute('aria-hidden', 'true');
    m.classList.remove('avance', 'recule', 'fondu', 'arrive'); g.append(m); const y = scrollY; document.body.append(g); g.scrollTop = y; return fant = g;
  }
  // Changement d'écran : l'ancien et le nouveau bougent ensemble, comme sur iOS.
  let muet = false, attente = null; // attente : ce qui reste à faire quand le doigt vient de lâcher un retour
  // un geste interrompu ne doit jamais laisser l'écran de travers : changer d'écran remet tout droit
  function droit() { attente?.(); const v = $('#vue'); v.style.transform = v.style.clipPath = ''; ['#bas', '#onglets', '#ajout'].forEach(s => { $(s).style.opacity = ''; }); document.querySelectorAll('.fantome.suivi').forEach(f => f.remove()); if (fant && !fant.isConnected) fant = null; }
  function depart(sens, dir) {
    if (!muet) droit();
    if (muet || calme.matches || !sens) return; const g = fantome(sens); document.documentElement.style.setProperty('--dir', dir || 1);
    setTimeout(() => { g.remove(); if (fant === g) fant = null; }, 560);
  }
  /* ---------- fermeture des feuilles ---------- */
  function sortie(de = 0) {
    const f = $('#feuille'); if (f.hidden || calme.matches || !f.firstElementChild) return;
    const g = copie(f), s = f.firstElementChild.scrollTop; g.classList.add('part'); g.inert = true; g.setAttribute('aria-hidden', 'true'); const d = g.firstElementChild; d.style.transform = ''; d.style.setProperty('--de', de + 'px'); g.style.background = '';
    document.body.append(g); d.scrollTop = s; setTimeout(() => g.remove(), 380);
  }

  /* ---------- la bulle de verre des onglets ---------- */
  const nav = $('#onglets'); let b = { x: 0, v: 0, but: 0, g: 0, tient: false, pas: 0, t: 0 };
  const LARGE = 115, place = () => {
    const vif = Math.min(24, Math.abs(b.v) * .022), w = LARGE + b.g * 12 + vif, h = b.g * 7 - vif * .16, s = nav.style;
    s.setProperty('--x', b.x - (w - LARGE) / 2 + 'px'); s.setProperty('--w', w + 'px'); s.setProperty('--gy', h + 'px'); s.setProperty('--m', 1 + b.g * .16); s.setProperty('--g', b.g);
  };
  function tic(t) {
    const dt = Math.min(.032, (t - b.t) / 1000 || .016); b.t = t; const k = b.tient ? 520 : 300, c = b.tient ? 40 : 25;
    for (let i = 0; i < 2; i++) { const d = dt / 2; b.v += ((b.but - b.x) * k - b.v * c) * d; b.x += b.v * d; b.g += ((b.tient ? 1 : 0) - b.g) * Math.min(1, d * (b.tient ? 16 : 9)); }
    if (!b.tient && Math.abs(b.but - b.x) < .2 && Math.abs(b.v) < 2 && b.g < .004) { b.x = b.but; b.v = 0; b.g = 0; b.pas = 0; return place(); }
    place(); b.pas = requestAnimationFrame(tic);
  }
  const bouge = () => { if (calme.matches) { b.x = b.but; b.v = 0; b.g = 0; return place(); } if (!b.pas) { b.t = performance.now(); b.pas = requestAnimationFrame(tic); } };
  function onglet(i, direct) { b.but = i * LARGE; if (direct) { b.x = b.but; place(); } else if (!b.tient) bouge(); }
  const doigt = e => { const r = nav.getBoundingClientRect(); return e.clientX - r.left - 5; };
  nav.addEventListener('pointerdown', e => { if (e.button) return; b.tient = true; b.depart = b.but; b.but = borne(doigt(e) - LARGE / 2, -4, LARGE + 4); try { nav.setPointerCapture(e.pointerId); } catch (_) {} bouge(); });
  nav.addEventListener('pointermove', e => { if (b.tient) { b.but = borne(doigt(e) - LARGE / 2, -4, LARGE + 4); bouge(); } });
  nav.addEventListener('pointerup', e => { if (!b.tient) return; b.tient = false; const i = borne(Math.floor(doigt(e) / LARGE), 0, 1); b.but = i * LARGE; bouge(); avaler(); x.allerOnglet(i); });
  nav.addEventListener('pointercancel', () => { b.tient = false; b.but = b.depart; bouge(); });
  nav.addEventListener('contextmenu', e => e.preventDefault());

  /* ---------- toucher : un seul endroit décide quel geste commence ---------- */
  let g = null;
  // L'écran change pendant le geste : l'élément touché quitte la page, et la suite de ses touchers avec lui. On les écoute donc aussi sur lui, tant qu'il est dehors.
  const SUITE = ['touchmove', 'touchend', 'touchcancel'];
  function suivre(c) { const f = e => { if (!c.isConnected) (e.type === 'touchmove' ? bouger : fin)(e); if (e.type !== 'touchmove') SUITE.forEach(n => c.removeEventListener(n, f)); }; SUITE.forEach(n => c.addEventListener(n, f, { passive: false })); }
  const vitesse = () => { const l = g.pts, a = l.find(p => l.at(-1).t - p.t < 90) || l[0], z = l.at(-1), dt = z.t - a.t || 1; return { x: (z.x - a.x) / dt, y: (z.y - a.y) / dt }; };
  document.addEventListener('touchstart', e => {
    suivre(e.target); if (attente && e.touches[0].clientX < 28) attente(); // un retour raté puis refait aussitôt : on part du bon écran
    if (e.touches.length > 1) { if (g?.fin) g.fin(false); g = null; return; }
    const t = e.touches[0], c = e.target, f = $('#feuille'); g = { x: t.clientX, y: t.clientY, dx: 0, dy: 0, pts: [{ x: t.clientX, y: t.clientY, t: e.timeStamp }], sorte: null };
    if (ouverte && !ouverte.contains(c)) { refermer(); }
    if (!f.hidden) { const d = f.firstElementChild; if (d?.contains(c) && !f.classList.contains('menu') && !c.closest('input,textarea,select')) g.feuille = d; }
    else if (t.clientX < 28 && $('#vue .nav [data-a=retour]')) g.bord = true;
    if (!g.bord) { const l = c.closest('.glisse'); if (l && !c.closest('.poignee,.sup')) g.ligne = l; }
  }, { passive: true });
  const bouger = e => {
    if (!g || g.sorte === 'non') return; const t = e.touches[0]; g.dx = t.clientX - g.x; g.dy = t.clientY - g.y; g.pts.push({ x: t.clientX, y: t.clientY, t: e.timeStamp }); if (g.pts.length > 12) g.pts.shift();
    if (!g.sorte) {
      const ax = Math.abs(g.dx), ay = Math.abs(g.dy); if (Math.max(ax, ay) < 9) return;
      if (g.bord && g.dx > 0 && ax > ay) commencerRetour(); else if (g.ligne && ax > ay * 1.2 && (g.dx < 0 || g.ligne === ouverte)) commencerLigne(); else if (g.feuille && ay > ax && tirable()) commencerFeuille(); else { g.sorte = 'non'; return; }
    }
    if (e.cancelable) e.preventDefault(); g.suit();
  };
  document.addEventListener('touchmove', bouger, { passive: false });
  const fin = e => { if (g?.sorte && g.sorte !== 'non') { g.fin(e.type === 'touchend'); if (e.type === 'touchend') avaler(); } g = null; };
  document.addEventListener('touchend', fin); document.addEventListener('touchcancel', fin);

  /* feuille : on la tire pour la fermer, vers le bas ou, si elle vient du haut, vers le haut */
  const haut = () => $('#feuille').classList.contains('haut');
  const tirable = () => { const d = g.feuille; return haut() ? g.dy < 0 && d.scrollTop + d.clientHeight >= d.scrollHeight - 1 : g.dy > 0 && d.scrollTop <= 0; };
  function commencerFeuille() {
    const d = g.feuille, f = $('#feuille'), s = haut() ? -1 : 1, moi = g; g.sorte = 'feuille'; d.style.animation = 'none'; d.style.transition = '';
    g.suit = () => { const y = g.dy * s; moi.y2 = y > 0 ? y : -Math.sqrt(-y) * 2; d.style.transform = `translateY(${moi.y2 * s}px)`; f.style.background = `rgb(10 12 26/${.28 * (1 - borne(y / 320, 0, 1))})`; };
    g.fin = ok => { const v = vitesse().y * s; if (ok && (moi.y2 > 110 || (v > .5 && moi.y2 > 16)) && !x.retenir()) { x.fermer(moi.y2 * s); f.style.background = ''; } else { d.style.transition = 'transform .45s var(--doux)'; d.style.transform = ''; f.style.background = ''; } };
  }
  /* bord gauche : l'écran suit le doigt et découvre le précédent */
  function commencerRetour() {
    const moi = g, y = scrollY, retablir = x.retablir(), an = !calme.matches; g.sorte = 'retour'; const f = an ? fantome('suivi').firstElementChild : null, vue = $('#vue'), barres = ['#bas', '#onglets', '#ajout'].map($);
    muet = true; try { A.retour(); } finally { muet = false; } vue.classList.remove('avance', 'recule', 'fondu', 'arrive');
    const pose = p => { if (!an) return; f.style.transform = `translateX(${p * 100}%)`; vue.style.transform = `translateX(${-28 * (1 - p)}%)`; vue.style.clipPath = `inset(-60px ${72 * (1 - p)}% -60px -60px)`; barres.forEach(e => { e.style.opacity = p; }); };
    moi.p = 0; g.suit = () => { moi.p = borne((moi.dx - 9) / W(), 0, 1); pose(moi.p); };
    g.fin = ok => {
      const va = ok && (moi.p > .36 || (vitesse().x > .4 && moi.p > .04)), d = moi.p, a = va ? 1 : 0, t0 = performance.now(), ms = an ? 260 : 0;
      let fait = false; const clore = attente = () => { if (fait) return; fait = true; attente = null; fant?.remove(); fant = null; vue.style.transform = vue.style.clipPath = ''; barres.forEach(e => { e.style.opacity = ''; }); if (!va) { retablir(); scrollTo(0, y); } };
      (function pas(t) { if (fait) return; const k = ms ? Math.min(1, (t - t0) / ms) : 1, q = 1 - (1 - k) ** 3; pose(d + (a - d) * q); if (k < 1) requestAnimationFrame(pas); else clore(); })(t0);
    };
  }
  /* ligne : glisser vers la gauche découvre le bouton rouge ; jusqu'au bout, l'action part toute seule */
  let ouverte = null; const LARGE_SUP = 104;
  const poserLigne = (l, v, anime) => { const r = l.firstElementChild, s = l.querySelector('.sup'); r.style.transition = s.style.transition = anime ? 'transform .4s var(--doux),width .4s var(--doux)' : ''; r.style.transform = v ? `translateX(${v}px)` : ''; s.style.width = -v + 'px'; };
  const refermer = () => { if (ouverte) { poserLigne(ouverte, 0, true); ouverte = null; } };
  function commencerLigne() {
    const l = g.ligne, moi = g, d0 = l === ouverte ? -LARGE_SUP : 0; g.sorte = 'ligne'; if (ouverte && ouverte !== l) refermer();
    g.suit = () => { const w = l.clientWidth; let v = Math.min(0, d0 + moi.dx); const loin = -v > w * .55; moi.v = v; l.classList.toggle('loin', loin); poserLigne(l, v); };
    g.fin = ok => {
      const w = l.clientWidth, vx = vitesse().x; if (ok && l.classList.contains('loin')) { poserLigne(l, -w, true); ouverte = null; return void replier(l, () => { const s = l.querySelector('.sup'); s.isConnected ? s.click() : A[s.dataset.a]?.(s); }); } // deux lignes glissées coup sur coup : la liste a pu être refaite entre-temps
      const reste = ok && (vx < -.35 || (moi.v < -LARGE_SUP * .55 && vx < .35)); poserLigne(l, reste ? -LARGE_SUP : 0, true); ouverte = reste ? l : null;
    };
  }
  function replier(l, puis) { if (calme.matches) return puis(); const h = l.offsetHeight; l.style.overflow = 'hidden'; l.animate([{ height: h + 'px', opacity: 1 }, { height: 0, opacity: 0 }], { duration: 240, delay: 90, easing: 'cubic-bezier(.32,.72,0,1)', fill: 'forwards' }).onfinish = puis; }

  /* ---------- réordonner avec les trois traits ---------- */
  document.addEventListener('pointerdown', e => {
    const p = e.target.closest('.poignee'); if (!p || e.button) return; e.preventDefault();
    const l = p.closest('.glisse'), tous = [...l.parentNode.children], de = tous.indexOf(l), tops = tous.map(t => t.offsetTop), hs = tous.map(t => t.offsetHeight), h = hs[de], y0 = e.clientY + scrollY; let vers = de, cy = e.clientY, vivant = true;
    l.classList.add('leve'); try { p.setPointerCapture(e.pointerId); } catch (_) {}
    const pose = () => {
      const dy = cy + scrollY - y0, mil = tops[de] + dy + h / 2; l.style.transform = `translateY(${dy}px) scale(1.03)`; vers = 0; tous.forEach((t, i) => { if (i !== de && tops[i] + hs[i] / 2 < mil) vers++; });
      tous.forEach((t, i) => { if (i !== de) t.style.transform = i > de && i <= vers ? `translateY(${-h}px)` : i < de && i >= vers ? `translateY(${h}px)` : ''; });
    };
    (function defile() { if (!vivant) return; const m = 110; if (cy < m) scrollBy(0, -(m - cy) / 9); else if (cy > innerHeight - m) scrollBy(0, (cy - innerHeight + m) / 9); if (cy < m || cy > innerHeight - m) pose(); requestAnimationFrame(defile); })();
    const suit = f => { cy = f.clientY; pose(); }, lache = () => {
      vivant = false; p.removeEventListener('pointermove', suit); const but = vers === de ? 0 : vers > de ? tops[vers] + hs[vers] - h - tops[de] : tops[vers] - tops[de]; l.style.transition = 'transform .28s var(--doux)'; l.style.transform = `translateY(${but}px)`;
      setTimeout(() => { if (vers !== de) A['n-ordre'](de, vers); else { l.classList.remove('leve'); tous.forEach(t => { t.style.transform = t.style.transition = ''; }); } }, calme.matches ? 0 : 280);
    };
    p.addEventListener('pointermove', suit); p.addEventListener('pointerup', lache, { once: true }); p.addEventListener('pointercancel', () => { vers = de; lache(); }, { once: true });
  });
  document.addEventListener('keydown', e => { const p = e.target.closest?.('.poignee'), d = { ArrowUp: -1, ArrowDown: 1 }[e.key]; if (!p || !d) return; e.preventDefault(); const l = p.closest('.glisse'), t = [...l.parentNode.children], i = t.indexOf(l), v = i + d; if (v < 0 || v >= t.length) return; A['n-ordre'](i, v); document.querySelectorAll('.poignee')[v]?.focus(); });

  /* ---------- appui long : le menu de l'élément ---------- */
  let long = null; const annule = () => { if (long) { clearTimeout(long.h); long.el.classList.remove('tenu'); long = null; } };
  document.addEventListener('pointerdown', e => { const el = e.target.closest('[data-appui]'); if (!el || e.button) return; long = { el, x: e.clientX, y: e.clientY, h: setTimeout(() => { const c = long.el; annule(); avaler(); avale += 1e4; ['pointerup', 'pointercancel'].forEach(n => addEventListener(n, () => setTimeout(() => { avale = Date.now(); }), { once: true })); A[c.dataset.appui](c); }, 460) }; el.classList.add('tenu'); });
  document.addEventListener('pointermove', e => { if (long && Math.hypot(e.clientX - long.x, e.clientY - long.y) > 10) annule(); });
  ['pointerup', 'pointercancel'].forEach(n => document.addEventListener(n, annule)); addEventListener('scroll', annule, { passive: true });
  document.addEventListener('contextmenu', e => { if (e.target.closest('[data-appui]')) e.preventDefault(); });

  /* ---------- les choix à plusieurs segments : la pastille glisse du précédent au nouveau ---------- */
  let seg = null;
  function apres() { ouverte = null; const s = $('#vue .seg.gl'); if (!s) { seg = null; return; } const n = +s.dataset.s, i = s.querySelector('i'); i.style.transform = `translateX(${n * 100}%)`; if (seg != null && seg !== n && !calme.matches) i.animate([{ transform: `translateX(${seg * 100}%)` }, { transform: `translateX(${n * 100}%)` }], { duration: 420, easing: 'cubic-bezier(.32,.72,0,1)' }); seg = n; }

  return { depart, sortie, onglet, apres, get tient() { return b.tient; } };
};
