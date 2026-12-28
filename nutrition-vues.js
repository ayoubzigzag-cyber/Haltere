// Nutrition : les écrans et les gestes. app.js fournit ses outils (x) et branche ce qui est rendu ici sur ses propres vues.
const NutritionVues = x => {
  const N = Nutri, { D, $, esc, lire, I, nav, bas, feuille, fermer, choix, champ, aller, rafraichir, garder, coche, avis, date, Maj } = x;
  let num = 0; const neufId = () => 'n' + Date.now().toString(36) + (num++).toString(36);
  const auj = () => N.cle(Date.now()), cible = () => x.V().nom === 'jour' ? x.V().jour : auj();
  const lignes = k => D.jours[k]?.e || [], objDe = k => k === auj() ? D.nut.obj : D.jours[k]?.obj || D.nut.obj, food = id => D.nut.foods.find(f => f.id === id);
  function ecrire(k, l) { if (l.length) D.jours[k] = { obj: { ...objDe(k) }, e: l }; else delete D.jours[k]; garder(); }
  const heure = t => { const d = new Date(t); return d.getHours() + ' h ' + String(d.getMinutes()).padStart(2, '0'); };
  const nomJour = k => { const n = Math.round((N.deCle(auj()) - N.deCle(k)) / 864e5); return n === 0 ? 'Aujourd’hui' : n === 1 ? 'Hier' : Maj(date(N.deCle(k), { weekday: 'long', day: 'numeric', month: 'long' })); };
  const cru = e => e.etat ? `<em class="cru">pesé ${e.etat}</em>` : '';
  const valeurs = t => `${N.nK(t.kcal)} kcal, ${N.nP(t.prot)} g`;

  /* ---------- écran principal ---------- */
  let vu = {}; // dernières parts affichées, pour que l'anneau parte d'où il était
  function cadran(nom, sorte, part, coeur, bas2, fait, trop) {
    return `<div class="cadran${fait ? ' fait' : ''}${trop ? ' trop' : ''}"><h2>${nom}</h2><div class="tourne"><svg viewBox="0 0 200 200" aria-hidden="true"><circle cx="100" cy="100" r="88"/><circle class="tour ${sorte}" cx="100" cy="100" r="88" pathLength="1" data-s="${sorte}" data-p="${Math.min(1, part)}" transform="rotate(-90 100 100)"/></svg><div class="coeur">${coeur}</div></div><p>${bas2}</p></div>`;
  }
  function cadrans(k) {
    const o = objDe(k), b = N.bilan(N.total(lignes(k)), o);
    return `<section class="grp cadrans">${cadran('Calories', 'kc', b.partK, `<b>${N.nK(Math.abs(b.resteK))}</b>${b.tropK ? 'de trop' : 'restantes'}`, `<b>${N.nK(b.kcal)}</b> sur ${N.nK(o.kcal)} kcal`, false, b.tropK)}
      ${cadran('Protéines', 'pr', b.partP, b.protOk ? coche() + 'atteint' : `<b>${Math.ceil(b.resteP)} g</b>restants`, `<b>${N.nP(b.prot)}</b> sur ${o.pmin === o.pmax ? N.nP(o.pmin) : N.nP(o.pmin) + ' à ' + N.nP(o.pmax)} g`, b.protOk)}</section>
      <div class="mince" aria-hidden="true"><span class="verre">${b.tropK ? N.nK(-b.resteK) + ' kcal de trop' : N.nK(b.resteK) + ' kcal'}<i></i>${b.protOk ? 'protéines atteintes' : N.nP(b.resteP) + ' g restants'}</span></div>`;
  }
  const rangee = e => { const v = N.pour(e, e.q); return `<button class="row" data-a="n-ligne" data-i="${esc(e.id)}"><span class="tx">${esc(e.nom)}${cru(e)}<small>${N.quantite(e.q, e.unite)}${e.at ? ', ' + heure(e.at) : ''}</small></span><span class="val vn"><b>${N.nK(v.kcal)} kcal</b>${N.nP(v.prot)} g</span></button>`; };
  function journal(k) {
    const l = lignes(k), a = k === auj();
    return `<h2 class="lab">${a ? 'Mangé aujourd’hui' : 'Mangé ce jour-là'}</h2>` + (l.length ? `<div class="grp">${[...l].reverse().map(rangee).join('')}</div><div class="grp"><button class="row act bleu" data-a="n-repas-neuf">Enregistrer comme repas</button></div>` : `<p class="rien">Rien pour l’instant.${a ? ' Touche un aliment, tape le poids, valide.' : ''}</p>`);
  }
  function vite() {
    const f = N.rapides(D.nut.foods, D.jours).slice(0, 8); if (!f.length && !D.nut.repas.length) return '';
    return `<h2 class="lab">Ajouter</h2><div class="vite">${D.nut.repas.map(r => { const t = N.total(N.deRepas(r, D.nut.foods)); return `<button data-a="n-repas-mettre" data-i="${esc(r.id)}" class="rp"><b>${esc(r.nom)}</b><small>Repas, ${N.nK(t.kcal)} kcal</small>${I.plus}</button>`; }).join('')}${f.map(a => { const q = N.recentes(D.jours, a.id, a.unite, 1)[0]; return `<button data-a="n-qte" data-i="${esc(a.id)}"><b>${esc(a.nom)}</b><small>${[a.etat && 'Pesé ' + a.etat, q ? N.quantite(q, a.unite) : N.nK(a.kcal) + ' kcal / ' + N.quantite(a.ref, a.unite)].filter(Boolean).join(', ')}</small></button>`; }).join('')}</div>`;
  }
  const depuis = () => D.sauve ? Math.floor((Date.now() - D.sauve) / 864e5) : null;
  const rappel = () => Object.keys(D.jours).length >= 7 && (depuis() == null || depuis() >= 14) ? `<div class="grp"><button class="row" data-a="sauvegarde"><span class="tx">Pense à ta sauvegarde<small>${depuis() == null ? 'Tu n’en as pas encore fait' : 'La dernière date de ' + depuis() + ' jours'}</small></span>${I.chev}</button></div>` : '';

  const VUES = {
    nutrition: () => `<div class="tete"><h1>Nutrition</h1><div class="deux"><button class="ico verre" data-a="n-jours" aria-label="Jours passés">${I.histo}</button><button class="ico verre" data-a="n-menu" aria-label="Options">${I.menu}</button></div></div>${cadrans(auj())}${vite()}${journal(auj())}${rappel()}`,
    jour: () => { const k = x.V().jour; return nav('') + `<div class="titre"><div><h1>${nomJour(k)}</h1></div></div>${cadrans(k)}${journal(k)}` + bas(`${lignes(k).length ? '<button class="btn doux" data-a="n-reprendre">Reprendre</button>' : ''}<button class="btn" data-a="n-choisir">Ajouter</button>`); },
    jours: () => {
      const l = Object.keys(D.jours).filter(k => k !== auj()).sort().reverse();
      return nav('') + '<div class="titre"><h1>Jours passés</h1></div>' + (l.length ? `<div class="grp">${l.slice(0, 400).map(k => { const o = D.jours[k].obj, b = N.bilan(N.total(D.jours[k].e), o); return `<button class="row" data-a="n-jour" data-j="${k}"><span class="tx">${nomJour(k)}<small>${valeurs(b)} de protéines</small></span>${b.protOk && !b.tropK ? coche() : ''}${I.chev}</button>`; }).join('')}</div>` : '<p class="rien">Tes journées apparaîtront ici toutes seules.</p>') +
        `<div class="grp"><label class="row"><span>Aller à une date</span><input type="date" id="n-date" max="${auj()}"></label></div>`;
    },
    aliments: () => nav('') + '<div class="titre"><h1>Mes aliments</h1></div>' + (D.nut.foods.length ? `<div class="grp">${[...D.nut.foods].sort((a, b) => a.nom.localeCompare(b.nom, 'fr')).map(a => `<div class="row"><button class="tx" data-a="n-fiche" data-i="${esc(a.id)}">${esc(a.nom)}${cru(a)}<small>${valeurs(a)} pour ${N.quantite(a.ref, a.unite)}</small></button><button class="etoile" data-a="n-fav" data-i="${esc(a.id)}" aria-pressed="${!!a.fav}" aria-label="Favori">${I.etoile}</button></div>`).join('')}</div>` : '<p class="rien">Aucun aliment. Ajoute le premier.</p>') + bas('<button class="btn" data-a="n-fiche">Nouvel aliment</button>'),
    repas: () => nav('') + '<div class="titre"><h1>Mes repas</h1></div>' + (D.nut.repas.length ? `<div class="grp">${D.nut.repas.map(r => { const l = N.deRepas(r, D.nut.foods); return `<button class="row" data-a="n-repas" data-i="${esc(r.id)}"><span class="tx">${esc(r.nom)}<small>${l.map(i => esc(i.nom)).join(', ')}</small></span><span class="val vn"><b>${N.nK(N.total(l).kcal)} kcal</b>${N.nP(N.total(l).prot)} g</span></button>`; }).join('')}</div>` : '<p class="rien">Un repas enregistré s’ajoute en un seul appui. Pour en créer un, note ce que tu manges, puis touche « Enregistrer comme repas ».</p>')
  };

  /* après chaque affichage : l'anneau avance, et le résumé fin apparaît quand les anneaux sortent de l'écran */
  let guet = null;
  function apres() {
    guet?.disconnect(); guet = null; const c = $('.cadrans'); if (!c) { vu = {}; return; }
    const t = [...c.querySelectorAll('.tour')], pose = (e, p) => { e.style.strokeDasharray = p + ' 1.2'; e.style.opacity = p > .004 ? 1 : 0; };
    t.forEach(e => pose(e, vu[e.dataset.s] ?? 0)); void c.offsetWidth; t.forEach(e => { pose(e, +e.dataset.p); vu[e.dataset.s] = +e.dataset.p; });
    const m = $('.mince'); guet = new IntersectionObserver(l => m.classList.toggle('la', !l[0].isIntersecting && l[0].boundingClientRect.top < 0), { rootMargin: '-70px 0px 0px' }); guet.observe(c);
  }

  /* ---------- quantité : le seul écran entre toi et l'ajout ---------- */
  let Q = null; // { a: aliment ou ligne, k: jour, e: ligne à modifier }
  function ouvrirQte(a, e) {
    const k = cible(), rec = N.recentes(D.jours, e ? e.aid : a.id, a.unite), g = a.unite === 'g', q = e ? e.q : rec[0] || a.ref; Q = { a, k, e };
    const u = g ? 'Poids' + (a.etat ? ' ' + a.etat : '') + ', en grammes' : 'Nombre de ' + N.UNITES[a.unite][1] + (a.etat ? ', ' + a.etat : '');
    feuille(`<div class="ft"><button data-a="fermer">Annuler</button><b>${esc(a.nom)}</b>${e ? '<button class="rouge" data-a="n-oter">Supprimer</button>' : '<span></span>'}</div><p class="err" id="err"></p>
      <div class="qte"><label for="n-q">${u}</label><div class="nq"><button data-a="n-pas" data-d="-1" aria-label="Moins">${I.moins}</button><input id="n-q" inputmode="decimal" value="${N.nQ(q)}" autocomplete="off" enterkeyhint="done"><button data-a="n-pas" data-d="1" aria-label="Plus">${I.plus}</button></div>
      <p class="calc" aria-live="polite"><span><b id="n-k"></b> kcal</span><span><b id="n-p"></b> g de protéines</span></p>${rec.length > 1 ? `<div class="puces">${rec.map(r => `<button data-a="n-puce" data-q="${r}">${N.quantite(r, a.unite)}</button>`).join('')}</div>` : ''}</div>
      <p class="ensuite" id="n-apres"></p><button class="btn" data-a="enreg">${e ? 'Enregistrer' : 'Ajouter'}</button>`, 'haut');
    x.surOK(validerQte); calculer(); const i = $('#n-q'); i.focus({ preventScroll: true }); i.select();
  }
  const saisie = () => { const q = lire($('#n-q').value); return q > 0 && q <= (Q.a.unite === 'g' ? 5000 : 100) ? q : null; };
  function calculer() {
    const q = saisie(), v = q ? N.pour(Q.a, q) : { kcal: 0, prot: 0 }; $('#n-k').textContent = N.nK(v.kcal); $('#n-p').textContent = N.nP(v.prot);
    const t = N.total(lignes(Q.k).filter(l => l !== Q.e)), b = N.bilan({ kcal: t.kcal + v.kcal, prot: t.prot + v.prot }, objDe(Q.k));
    $('#n-apres').textContent = q ? b.tropK ? `Ensuite : ${N.nK(-b.resteK)} kcal de trop, ` + (b.protOk ? 'protéines atteintes.' : N.nP(b.resteP) + ' g à manger.') : `Il restera ${N.nK(b.resteK)} kcal` + (b.protOk ? ', protéines atteintes.' : ` et ${N.nP(b.resteP)} g.`) : ''; $('#err').textContent = '';
  }
  function validerQte() {
    const q = saisie(), { a, k, e } = Q; if (!q) return void ($('#err').textContent = 'Tape une quantité entre 0 et ' + (a.unite === 'g' ? '5000 g.' : '100.'));
    if (e) ecrire(k, lignes(k).map(l => l.id === e.id ? { ...l, q } : l)); else ajouter(k, [N.ligne(a, q, k === auj() ? Date.now() : null, neufId())], a.nom);
    fermer(); rafraichir();
  }
  const ote = (k, ids) => { ecrire(k, lignes(k).filter(l => !ids.includes(l.id))); rafraichir(); };
  function ajouter(k, l, nom) { ecrire(k, [...lignes(k), ...l]); avis(`${nom} : ${valeurs(N.total(l))}`, () => ote(k, l.map(i => i.id))); }

  /* ---------- choisir, créer, régler ---------- */
  function choisir() {
    const f = N.rapides(D.nut.foods, D.jours), l = [...f, ...D.nut.foods.filter(a => !f.includes(a)).sort((a, b) => a.nom.localeCompare(b.nom, 'fr'))];
    feuille(`<div class="ft"><button data-a="fermer">Annuler</button><b>Ajouter</b><span></span></div><input id="n-rech" class="rech" placeholder="Chercher" aria-label="Chercher un aliment" autocomplete="off" enterkeyhint="search">
      <div class="grp" id="n-liste">${D.nut.repas.map(r => `<button class="row" data-a="n-repas-mettre" data-i="${esc(r.id)}" data-n="${esc(N.simple(r.nom))}"><span class="tx">${esc(r.nom)}<small>Repas, s’ajoute en un appui</small></span></button>`).join('')}${l.map(a => `<button class="row" data-a="n-qte" data-i="${esc(a.id)}" data-n="${esc(N.simple(a.nom))}"><span class="tx">${esc(a.nom)}${cru(a)}<small>${valeurs(a)} pour ${N.quantite(a.ref, a.unite)}</small></span></button>`).join('')}</div>
      <div class="grp"><button class="row act bleu" data-a="n-creer">Créer un aliment</button></div>`, 'haut');
  }
  let S = null; // fiche en cours
  const seg = (g, nom, l, v) => `<div class="seg" role="group" aria-label="${nom}">${l.map(([c, n]) => `<button data-a="n-seg" data-g="${g}" data-v="${c}" aria-pressed="${c === v}">${n}</button>`).join('')}</div>`;
  function fiche(a, nom, suite) {
    S = { id: a?.id, unite: a?.unite || 'g', etat: a ? a.etat : null, fav: a ? !!a.fav : true, suite, su: '' };
    feuille(`<div class="ft"><button data-a="fermer">Annuler</button><b>${a ? 'Modifier' : 'Nouvel aliment'}</b><button data-a="enreg">OK</button></div><p class="err" id="err"></p>
      <div class="grp">${champ('f-nom', 'Nom', a?.nom || nom || '')}</div>${seg('unite', 'Unité', [['g', 'Grammes'], ['piece', 'Pièce'], ['scoop', 'Scoop'], ['portion', 'Portion']], S.unite)}${seg('etat', 'Poids cru ou cuit', Object.entries(N.ETATS).sort((p, q) => !p[0] - !q[0]), S.etat)}
      <div class="grp">${champ('f-ref', '', a ? N.nQ(a.ref) : 100, 'decimal')}${champ('f-kc', 'Calories, kcal', a ? N.nQ(a.kcal) : '', 'decimal')}${champ('f-pr', 'Protéines, g', a ? N.nQ(a.prot) : '', 'decimal')}<button class="row" data-a="n-seg" data-g="fav" aria-pressed="${S.fav}"><span class="tx">Accès rapide</span><span class="etoile">${I.etoile}</span></button></div>
      ${a ? '<p class="pied aide">Les jours déjà notés gardent les anciennes valeurs.</p><div class="grp"><button class="row act rouge" data-a="n-fiche-oter">Supprimer l’aliment</button></div>' : ''}`, 'haut');
    libRef(); x.surOK(garderFiche); if (!a && !nom) $('#f-nom').focus({ preventScroll: true });
  }
  const libRef = () => $('#f-ref').previousElementSibling.textContent = 'Valeurs pour, ' + (S.unite === 'g' ? 'g' : N.UNITES[S.unite][1]);
  function garderFiche() {
    const g = k => lire($('#f-' + k).value), a = { id: S.id || neufId(), nom: $('#f-nom').value.trim().slice(0, 80), kcal: g('kc'), prot: g('pr'), ref: g('ref'), unite: S.unite, etat: S.etat, fav: S.fav }, dit = t => { $('#err').textContent = t; $('#feuille>div').scrollTop = 0; };
    if (a.kcal == null) a.kcal = NaN; if (a.prot == null) a.prot = NaN;
    const r = N.refus(a, D.nut.foods); if (r) return dit(r);
    const d = N.doute(a), sig = JSON.stringify([a.kcal, a.prot, a.ref, a.unite]); if (d && S.su !== sig) { S.su = sig; return dit(d + ' Vérifie, ou touche OK encore une fois pour garder.'); }
    const i = D.nut.foods.findIndex(f => f.id === a.id); if (i < 0) D.nut.foods.push(a); else D.nut.foods[i] = a;
    garder(); const suite = S.suite; fermer(); rafraichir(); if (suite) ouvrirQte(a);
  }
  function objectifs() {
    const o = D.nut.obj;
    feuille(`<div class="ft"><button data-a="fermer">Annuler</button><b>Objectifs</b><button data-a="enreg">OK</button></div><p class="err" id="err"></p><div class="grp">${champ('f-kc', 'Calories par jour', o.kcal, 'numeric')}${champ('f-pmin', 'Protéines, minimum g', N.nQ(o.pmin), 'decimal')}${champ('f-pmax', 'Protéines, maximum g', N.nQ(o.pmax), 'decimal')}</div><p class="pied aide">Valable à partir d’aujourd’hui. Les jours passés gardent leur objectif.</p>`, 'haut');
    x.surOK(() => {
      const g = k => lire($('#f-' + k).value), k = g('kc'), a = g('pmin'), b = g('pmax'), dit = t => void ($('#err').textContent = t);
      if (!(k >= 500 && k <= 10000)) return dit('Les calories doivent être entre 500 et 10 000.'); if (!(a >= 10 && a <= 500)) return dit('Les protéines doivent être entre 10 et 500 g.'); if (!(b >= a && b <= 500)) return dit('Le maximum doit être au moins égal au minimum.');
      D.nut.obj = { kcal: Math.round(k), pmin: a, pmax: b }; if (D.jours[auj()]) D.jours[auj()].obj = { ...D.nut.obj }; garder(); fermer(); rafraichir();
    });
  }
  function repasNeuf() {
    const l = lignes(cible()), der = Math.max(...l.map(e => e.at || 0)), pris = e => !der || !e.at || der - e.at < 90 * 6e4; // d'office : ce qui a été noté en même temps que le dernier aliment
    feuille(`<div class="ft"><button data-a="fermer">Annuler</button><b>Nouveau repas</b><button data-a="enreg">OK</button></div><p class="err" id="err"></p><div class="grp">${champ('f-nom', 'Nom', '')}</div><h2 class="lab">Aliments du repas</h2><div class="grp">${l.map(e => `<button class="row choisi" data-a="n-coche" data-i="${esc(e.id)}" aria-pressed="${pris(e)}"><span class="tx">${esc(e.nom)}${cru(e)}<small>${N.quantite(e.q, e.unite)}</small></span>${coche()}<span class="etat non"></span></button>`).join('')}</div>`, 'haut');
    $('#f-nom').placeholder = 'Petit-déjeuner'; $('#f-nom').focus({ preventScroll: true });
    x.surOK(() => {
      const nom = $('#f-nom').value.trim().slice(0, 80), ids = [...document.querySelectorAll('.choisi[aria-pressed=true]')].map(b => b.dataset.i), dit = t => void ($('#err').textContent = t);
      if (!nom) return dit('Donne un nom au repas.'); if (!ids.length) return dit('Choisis au moins un aliment.'); if (D.nut.repas.some(r => N.simple(r.nom) === N.simple(nom))) return dit('Un repas porte déjà ce nom.');
      D.nut.repas.push({ id: neufId(), nom, items: l.filter(e => ids.includes(e.id)).map(({ id, at, ...e }) => e) }); garder(); fermer(); rafraichir(); avis(`${nom} : enregistré. Il s’ajoute en un appui.`);
    });
  }
  function repasFiche(r) {
    const l = N.deRepas(r, D.nut.foods);
    feuille(`<div class="ft"><button data-a="fermer">Annuler</button><b>Modifier</b><button data-a="enreg">OK</button></div><p class="err" id="err"></p><div class="grp">${champ('f-nom', 'Nom', r.nom)}</div><div class="grp">${l.map((e, i) => champ('f-q' + i, esc(e.nom) + (e.etat ? ', ' + e.etat : '') + ', ' + (e.unite === 'g' ? 'g' : N.UNITES[e.unite][1]), N.nQ(e.q), 'decimal')).join('')}</div><p class="pied aide">Mets 0 pour retirer un aliment du repas.</p><div class="grp"><button class="row act rouge" data-a="n-repas-oter" data-i="${esc(r.id)}">Supprimer le repas</button></div>`, 'haut');
    x.surOK(() => {
      const nom = $('#f-nom').value.trim().slice(0, 80), q = l.map((_, i) => lire($('#f-q' + i).value)), dit = t => void ($('#err').textContent = t);
      if (!nom) return dit('Donne un nom au repas.'); if (q.some(v => v == null || v > 5000)) return dit('Une quantité n’est pas un nombre valable.'); if (!q.some(v => v > 0)) return dit('Garde au moins un aliment, ou supprime le repas.');
      r.nom = nom; r.items = r.items.map((e, i) => ({ ...e, q: q[i] })).filter(e => e.q > 0); garder(); fermer(); rafraichir();
    });
  }

  const A = {
    'n-qte': b => { const a = food(b.dataset.i); if (a) ouvrirQte(a); },
    'n-ligne': b => { const e = lignes(cible()).find(l => l.id === b.dataset.i); if (e) ouvrirQte(e, e); },
    'n-pas': b => { const i = $('#n-q'), g = Q.a.unite === 'g', v = lire(i.value) || 0, d = +b.dataset.d, n = g ? v + d * 10 : d < 0 && v <= 1 ? .5 : v < 1 && d > 0 ? 1 : v + d; i.value = N.nQ(Math.max(g ? 1 : .5, n)); calculer(); },
    'n-puce': b => { $('#n-q').value = N.nQ(+b.dataset.q); calculer(); },
    'n-oter': () => { const { k, e } = Q, avant = lignes(k); ecrire(k, avant.filter(l => l.id !== e.id)); fermer(); rafraichir(); avis(`${e.nom} : supprimé`, () => { ecrire(k, [...lignes(k), e].sort((a, b) => (a.at || 0) - (b.at || 0))); rafraichir(); }); },
    'n-choisir': choisir, 'n-objectifs': objectifs, 'n-repas-neuf': repasNeuf,
    'n-creer': () => fiche(null, $('#n-rech')?.value.trim(), true),
    'n-fiche': b => fiche(b.dataset.i ? food(b.dataset.i) : null),
    'n-fiche-oter': () => { const a = food(S.id); choix(`Supprimer ${esc(a.nom)} ? Les jours déjà notés ne changent pas.`, [['Supprimer', () => { D.nut.foods = D.nut.foods.filter(f => f.id !== a.id); garder(); rafraichir(); }, 1]]); },
    'n-seg': b => {
      const g = b.dataset.g; if (g === 'fav') { S.fav = !S.fav; b.setAttribute('aria-pressed', S.fav); return; }
      const r = $('#f-ref'), std = u => u === 'g' ? 100 : 1; if (g === 'unite') { if (lire(r.value) === std(S.unite)) r.value = std(b.dataset.v); if (b.dataset.v !== 'g' && S.etat == null) presse('etat', S.etat = ''); }
      S[g] = b.dataset.v; presse(g, b.dataset.v); libRef();
    },
    'n-fav': b => { const a = food(b.dataset.i); a.fav = !a.fav; garder(); rafraichir(); },
    'n-coche': b => b.setAttribute('aria-pressed', b.getAttribute('aria-pressed') !== 'true'),
    'n-repas': b => repasFiche(D.nut.repas.find(r => r.id === b.dataset.i)),
    'n-repas-oter': b => { const i = D.nut.repas.findIndex(r => r.id === b.dataset.i), [r] = D.nut.repas.splice(i, 1); garder(); fermer(); rafraichir(); avis(`${r.nom} : supprimé`, () => { D.nut.repas.splice(i, 0, r); garder(); rafraichir(); }); },
    'n-repas-mettre': b => { if (Date.now() - der < 600) return; der = Date.now(); const r = D.nut.repas.find(y => y.id === b.dataset.i), k = cible(), t = k === auj() ? Date.now() : null; ajouter(k, N.deRepas(r, D.nut.foods).map(i => ({ id: neufId(), at: t, ...i })), r.nom); fermer(); rafraichir(); },
    'n-reprendre': () => { const l = lignes(x.V().jour).map(e => ({ ...e, id: neufId(), at: Date.now() })); aller({ nom: 'nutrition' }, 'recule'); ajouter(auj(), l, 'Journée reprise'); rafraichir(); scrollTo(0, 0); },
    'n-jours': () => aller({ nom: 'jours' }, 'avance'), 'n-jour': b => aller({ nom: 'jour', jour: b.dataset.j }, 'avance'),
    'n-menu': () => choix('', [['Objectifs', objectifs], ['Mes aliments', () => aller({ nom: 'aliments' }, 'avance')], ['Mes repas', () => aller({ nom: 'repas' }, 'avance')], ['Sauvegarde', () => x.A().sauvegarde()]])
  };
  let der = 0; // un double appui n'ajoute pas deux repas
  const presse = (g, v) => document.querySelectorAll(`[data-g="${g}"]`).forEach(b => b.setAttribute('aria-pressed', b.dataset.v === v));
  document.addEventListener('input', e => {
    if (e.target.id === 'n-q') calculer();
    if (e.target.id === 'n-rech') { const q = N.simple(e.target.value); document.querySelectorAll('#n-liste .row').forEach(r => r.hidden = !r.dataset.n.includes(q)); $('#n-liste').hidden = !document.querySelector('#n-liste .row:not([hidden])'); $('[data-a=n-creer]').textContent = e.target.value.trim() ? 'Créer « ' + e.target.value.trim() + ' »' : 'Créer un aliment'; }
  });
  document.addEventListener('change', e => { if (e.target.id === 'n-date' && e.target.value) { const k = e.target.value; e.target.blur(); if (k === auj()) aller({ nom: 'nutrition' }, 'recule'); else if (k < auj()) aller({ nom: 'jour', jour: k }, 'avance'); } });
  document.addEventListener('focusin', e => { if (e.target.id === 'n-q') setTimeout(() => e.target.select(), 0); });
  let affiche = auj(); document.addEventListener('visibilitychange', () => { if (!document.hidden && affiche !== auj()) { affiche = auj(); if (x.V().nom === 'nutrition' && $('#feuille').hidden) rafraichir(); } });
  return { VUES, A, apres };
};
