// Nutrition : les écrans et les gestes. app.js fournit ses outils (x) et branche ce qui est rendu ici sur ses propres vues.
const NutritionVues = x => {
  const N = Nutri, { D, $, esc, lire, I, nav, bas, feuille, fermer, choix, champ, aller, rafraichir, garder, coche, avis, date, Maj, ilYA } = x;
  let num = 0; const neufId = () => 'n' + Date.now().toString(36) + (num++).toString(36);
  const auj = () => N.cle(Date.now()), cible = () => x.V().nom === 'jour' ? x.V().jour : auj();
  const lignes = k => D.jours[k]?.e || [], buts = {}, objDe = k => k === auj() ? D.nut.obj : D.jours[k]?.obj || buts[k] || D.nut.obj, food = id => D.nut.foods.find(f => f.id === id);
  function ecrire(k, l) { if (l.length) D.jours[k] = { obj: { ...objDe(k) }, e: l }; else { if (D.jours[k]?.obj) buts[k] = D.jours[k].obj; delete D.jours[k]; } garder(); } // un jour vidé puis « Annuler » retrouve son objectif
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
  const une = e => !e.aid && e.unite === 'portion' && e.ref === 1 && e.q === 1; // noté une seule fois, sans fiche
  const rangee = e => { const v = N.pour(e, e.q); return `<div class="glisse"><button class="row" data-a="n-ligne" data-i="${esc(e.id)}"><span class="tx">${esc(e.nom)}${cru(e)}<small>${[une(e) ? 'Une fois' : N.quantite(e.q, e.unite), e.at && heure(e.at)].filter(Boolean).join(', ')}</small></span><span class="val vn"><b>${N.nK(v.kcal)} kcal</b>${N.nP(v.prot)} g</span></button><button class="sup" data-a="n-oter-ligne" data-i="${esc(e.id)}" tabindex="-1">Supprimer</button></div>`; };
  function journal(k) {
    const l = lignes(k), a = k === auj();
    return `<h2 class="lab">${a ? 'Mangé aujourd’hui' : 'Mangé ce jour-là'}</h2>` + (l.length ? `<div class="grp">${[...l].reverse().map(rangee).join('')}</div><div class="grp"><button class="row act bleu" data-a="n-repas-neuf">Enregistrer comme repas</button></div>` : `<p class="rien">Rien pour l’instant.${a ? ' Touche un aliment, tape le poids, valide.' : ''}</p>`);
  }
  const infoRepas = r => { const l = N.deRepas(r, D.nut.foods); return { l, t: N.total(l) }; };
  function vite() {
    const f = N.favoris(D.nut);
    return `<div class="lab2"><h2 class="lab">Favoris</h2><button data-a="n-liste" data-o="fav">Gérer</button></div>` + (f.length ? `<div class="vite">${f.map(({ t, x: a }) => {
      if (t === 'repas') return `<button data-a="n-repas-mettre" data-appui="n-tuile" data-t="repas" data-i="${esc(a.id)}" class="rp"><b>${esc(a.nom)}</b><small>Repas, ${N.nK(infoRepas(a).t.kcal)} kcal</small>${I.plus}</button>`;
      const q = N.recentes(D.jours, a.id, a.unite, 1)[0]; return `<button data-a="n-qte" data-appui="n-tuile" data-t="aliment" data-i="${esc(a.id)}"><b>${esc(a.nom)}</b><small>${[a.etat && (q ? 'Pesé ' + a.etat : N.ETATS[a.etat]), q ? N.quantite(q, a.unite) : N.nK(a.kcal) + ' kcal / ' + N.quantite(a.ref, a.unite)].filter(Boolean).join(', ')}</small></button>`;
    }).join('')}</div>` : '<p class="rien">Aucun favori. Dans « Gérer », touche l’étoile de ce que tu manges souvent.</p>');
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
    liste: () => {
      const v = x.V(), o = v.o || 'fav', m = !!v.modif, nom = a => a.nom;
      const l = o === 'fav' ? N.favoris(D.nut) : o === 'repas' ? D.nut.repas.map(y => ({ t: 'repas', x: y })) : [...D.nut.foods].sort((a, b) => nom(a).localeCompare(nom(b), 'fr')).map(y => ({ t: 'aliment', x: y }));
      const rang = ({ t, x: a }) => {
        const r = t === 'repas' && infoRepas(a), d = `data-t="${t}" data-i="${esc(a.id)}"`, sup = o === 'fav' ? 'Retirer' : 'Supprimer';
        return `<div class="glisse"><div class="row li">${m ? `<button class="moinsr" data-a="n-suppr" ${d} aria-label="${sup} ${esc(a.nom)}">${I.moins}</button>` : ''}<button class="tx" data-a="n-edit" ${d}>${esc(a.nom)}${t === 'aliment' ? cru(a) : o === 'fav' ? '<em class="cru">repas</em>' : ''}<small>${r ? `${valeurs(r.t)}, ${r.l.map(i => esc(i.nom)).join(', ')}` : `${valeurs(a)} pour ${N.quantite(a.ref, a.unite)}`}</small></button>${m && o === 'fav' ? `<button class="poignee" ${d} aria-label="Déplacer ${esc(a.nom)}, flèches haut et bas">${I.poignee}</button>` : `<button class="etoile" data-a="n-fav" ${d} aria-pressed="${t === 'repas' ? a.fav !== false : !!a.fav}" aria-label="Favori">${I.etoile}</button>`}</div><button class="sup" data-a="n-suppr" ${d} tabindex="-1">${sup}</button></div>`;
      };
      const vide = { fav: 'Aucun favori. Touche l’étoile d’un aliment ou d’un repas : il apparaîtra en premier sur l’écran Nutrition.', foods: 'Aucun aliment. Ajoute le premier.', repas: 'Un repas regroupe plusieurs aliments et s’ajoute en un seul appui. Crée le premier ici.' };
      return nav('', l.length ? `<button class="lien" data-a="n-modif">${m ? 'OK' : 'Modifier'}</button>` : '<span></span>') + '<div class="titre"><h1>Mes aliments et repas</h1></div>' +
        `<div class="seg gl" style="--n:3" data-s="${['fav', 'foods', 'repas'].indexOf(o)}"><i></i>${[['fav', 'Favoris'], ['foods', 'Aliments'], ['repas', 'Repas']].map(([k, n]) => `<button data-a="n-liste" data-o="${k}" aria-pressed="${k === o}">${n}</button>`).join('')}</div>` +
        (l.length ? `<div class="grp${m && o === 'fav' ? ' tri' : ''}">${l.map(rang).join('')}</div>` : `<p class="rien">${vide[o]}</p>`) + (m && o === 'fav' && l.length > 1 ? '<p class="pied aide">Fais glisser les trois traits pour changer l’ordre.</p>' : '') +
        bas(o === 'repas' ? '<button class="btn" data-a="n-repas-creer">Nouveau repas</button>' : o === 'foods' ? '<button class="btn" data-a="n-fiche">Nouvel aliment</button>' : '<button class="btn doux" data-a="n-repas-creer">Nouveau repas</button><button class="btn" data-a="n-fiche">Nouvel aliment</button>');
    }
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
    const k = cible(), rec = N.recentes(D.jours, e ? e.aid : a.id, a.unite), g = a.unite === 'g', q = e ? e.q : rec[0] || a.ref; Q = { a, k, e, direct: k === auj() };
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
  // ouverte hier soir et validée ce matin : ça compte pour aujourd'hui
  const leJour = () => Q.direct && !Q.e ? auj() : Q.k;
  function validerQte() {
    const q = saisie(), { a, e } = Q, k = leJour(); if (!q) return void ($('#err').textContent = 'Tape une quantité entre 0 et ' + (a.unite === 'g' ? '5000 g.' : '100.'));
    if (e) ecrire(k, lignes(k).map(l => l.id === e.id ? { ...l, q } : l)); else ajouter(k, [N.ligne(a, q, k === auj() ? Date.now() : null, neufId())], a.nom);
    fermer(); rafraichir();
  }
  const ote = (k, ids) => { ecrire(k, lignes(k).filter(l => !ids.includes(l.id))); rafraichir(); };
  function ajouter(k, l, nom) { ecrire(k, [...lignes(k), ...l]); avis(`${nom} : ${valeurs(N.total(l))}`, () => ote(k, l.map(i => i.id))); }

  /* ---------- choisir, créer, régler ---------- */
  function choisir() {
    const f = N.favoris(D.nut), v = new Set(f.map(i => i.x.id)), l = [...f, ...[...D.nut.repas.map(y => ({ t: 'repas', x: y })), ...D.nut.foods.map(y => ({ t: 'aliment', x: y }))].filter(i => !v.has(i.x.id)).sort((a, b) => a.x.nom.localeCompare(b.x.nom, 'fr'))];
    feuille(`<div class="ft"><button data-a="fermer">Annuler</button><b>Ajouter</b><span></span></div><input id="n-rech" class="rech" placeholder="Chercher" aria-label="Chercher un aliment" autocomplete="off" enterkeyhint="search">
      <div class="grp" id="n-liste"${l.length ? '' : ' hidden'}>${l.map(({ t, x: a }) => t === 'repas' ? `<button class="row" data-a="n-repas-mettre" data-i="${esc(a.id)}" data-n="${esc(N.simple(a.nom))}"><span class="tx">${esc(a.nom)}<em class="cru">repas</em><small>${valeurs(infoRepas(a).t)}, s’ajoute en un appui</small></span></button>` : `<button class="row" data-a="n-qte" data-i="${esc(a.id)}" data-n="${esc(N.simple(a.nom))}"><span class="tx">${esc(a.nom)}${cru(a)}<small>${valeurs(a)} pour ${N.quantite(a.ref, a.unite)}</small></span></button>`).join('')}</div>
      <div class="grp"><button class="row" data-a="n-une"><span class="tx bleu"><span id="n-une-t">Noter une seule fois</span><small>Un plat acheté, un resto : rien n’est gardé dans ta liste</small></span></button><button class="row" data-a="n-creer"><span class="tx bleu"><span id="n-creer-t">Créer un aliment</span><small>Pour ce que tu manges souvent</small></span></button></div>`, 'haut');
  }
  // Noter quelque chose une seule fois : trois champs, aucune fiche créée.
  function uneFois(e, nom) {
    const k = cible();
    feuille(`<div class="ft"><button data-a="fermer">Annuler</button><b>Une seule fois</b>${e ? '<button class="rouge" data-a="n-oter">Supprimer</button>' : '<span></span>'}</div><p class="err" id="err"></p><div class="grp">${champ('f-nom', 'Nom', e?.nom || nom || '')}${champ('f-kc', 'Calories, kcal', e ? N.nQ(e.kcal) : '', 'decimal')}${champ('f-pr', 'Protéines, g', e ? N.nQ(e.prot) : '', 'decimal')}</div>${e ? '<div class="grp"><button class="row act bleu" data-a="n-garder">Garder dans mes aliments</button></div>' : ''}<button class="btn" data-a="enreg">${e ? 'Enregistrer' : 'Ajouter'}</button>`, 'haut');
    Q = { a: e, k, e, direct: k === auj() }; $('#f-pr').placeholder = '0'; $(nom || e ? '#f-kc' : '#f-nom').focus({ preventScroll: true }); let su = '';
    x.surOK(() => {
      const a = { nom: $('#f-nom').value.trim().slice(0, 80), kcal: lire($('#f-kc').value), prot: $('#f-pr').value.trim() ? lire($('#f-pr').value) : 0, ref: 1, unite: 'portion', etat: '' }, dit = t => void ($('#err').textContent = t);
      if (!a.nom) return dit('Donne un nom.'); if (a.kcal == null || a.kcal > 9999) return dit('Indique les calories.'); if (a.prot == null || a.prot > 999) return dit('Les protéines ne sont pas un nombre valable.');
      const d = N.doute(a), sig = a.kcal + '/' + a.prot; if (d && su !== sig) { su = sig; return dit(d + ' Vérifie, ou valide encore une fois pour garder.'); }
      if (e) ecrire(k, lignes(k).map(l => l.id === e.id ? { ...l, ...a } : l)); else ajouter(leJour(), [{ id: neufId(), at: leJour() === auj() ? Date.now() : null, aid: '', ...a, q: 1 }], a.nom);
      fermer(); rafraichir();
    });
  }
  let S = null; // fiche en cours
  const seg = (g, nom, l, v) => `<div class="seg" role="group" aria-label="${nom}">${l.map(([c, n]) => `<button data-a="n-seg" data-g="${g}" data-v="${c}" aria-pressed="${c === v}">${n}</button>`).join('')}</div>`;
  function fiche(a, nom, suite, modele) {
    S = { id: a?.id, unite: (a || modele)?.unite || 'g', etat: a || modele ? (a || modele).etat : null, fav: a ? !!a.fav : false, suite, su: '' }; const m = a || modele;
    feuille(`<div class="ft"><button data-a="fermer">Annuler</button><b>${a ? 'Modifier' : 'Nouvel aliment'}</b><button data-a="enreg">OK</button></div><p class="err" id="err"></p>
      <div class="grp">${champ('f-nom', 'Nom', m?.nom || nom || '')}</div>${seg('unite', 'Unité', [['g', 'Grammes'], ['piece', 'Pièce'], ['scoop', 'Scoop'], ['portion', 'Portion']], S.unite)}${seg('etat', 'Poids cru ou cuit', Object.entries(N.ETATS).sort((p, q) => !p[0] - !q[0]), S.etat)}
      <div class="grp">${champ('f-ref', '', m ? N.nQ(m.ref) : 100, 'decimal')}${champ('f-kc', 'Calories, kcal', m ? N.nQ(m.kcal) : '', 'decimal')}${champ('f-pr', 'Protéines, g', m ? N.nQ(m.prot) : '', 'decimal')}<button class="row" data-a="n-seg" data-g="fav" aria-pressed="${S.fav}"><span class="tx">Favori<small>Affiché en premier sur l’écran Nutrition</small></span><span class="etoile">${I.etoile}</span></button></div>
      ${a ? '<p class="pied aide">Les jours déjà notés gardent les anciennes valeurs.</p><div class="grp"><button class="row act rouge" data-a="n-fiche-oter">Supprimer l’aliment</button></div>' : ''}`, 'haut');
    libRef(); x.surOK(garderFiche); if (!m && !nom) $('#f-nom').focus({ preventScroll: true });
  }
  const libRef = () => $('#f-ref').previousElementSibling.textContent = 'Valeurs pour, ' + (S.unite === 'g' ? 'g' : N.UNITES[S.unite][1]);
  function garderFiche() {
    const g = k => lire($('#f-' + k).value), a = { id: S.id || neufId(), nom: $('#f-nom').value.trim().slice(0, 80), kcal: g('kc'), prot: g('pr'), ref: g('ref'), unite: S.unite, etat: S.etat, fav: S.fav }, dit = t => { $('#err').textContent = t; $('#feuille>div').scrollTop = 0; };
    if (a.kcal == null) a.kcal = NaN; if (a.prot == null) a.prot = NaN;
    const r = N.refus(a, D.nut.foods); if (r) return dit(r);
    const d = N.doute(a), sig = JSON.stringify([a.kcal, a.prot, a.ref, a.unite]); if (d && S.su !== sig) { S.su = sig; return dit(d + ' Vérifie, ou touche OK encore une fois pour garder.'); }
    const i = D.nut.foods.findIndex(f => f.id === a.id); if (i < 0) D.nut.foods.push(a); else D.nut.foods[i] = a;
    garder(); const suite = S.suite; fermer(); rafraichir(); if (suite) ouvrirQte(a); else if (i < 0) avis(a.nom + ' : ajouté à tes aliments');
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
  // Composer un repas : le même écran pour en créer un, en modifier un, ou partir de ce qui vient d'être noté.
  let R = null;
  const libUnite = e => e.unite === 'g' ? 'g' : N.UNITES[e.unite][1];
  function relire() { const n = $('#f-nom'); if (n) R.nom = n.value; document.querySelectorAll('.r-q').forEach((i, k) => { const q = lire(i.value); R.items[k].q = q == null ? 0 : q; }); }
  const totalR = () => { const t = N.total(R.items); $('#r-t').textContent = R.items.length ? 'Total : ' + valeurs(t) + ' de protéines' : ''; };
  function ecranRepas() {
    feuille(`<div class="ft"><button data-a="fermer">Annuler</button><b>${R.id ? 'Modifier le repas' : 'Nouveau repas'}</b><button data-a="enreg">OK</button></div><p class="err" id="err"></p><div class="grp">${champ('f-nom', 'Nom', R.nom)}</div>
      ${R.items.length ? `<div class="grp">${R.items.map((e, i) => `<div class="row li"><button class="moinsr" data-a="r-oter" data-n="${i}" aria-label="Retirer ${esc(e.nom)}">${I.moins}</button><span class="tx">${esc(e.nom)}${cru(e)}</span><input class="r-q" inputmode="decimal" value="${N.nQ(e.q)}" aria-label="Quantité, ${esc(e.nom)}" autocomplete="off"><i class="r-u">${libUnite(e)}</i></div>`).join('')}</div>` : '<p class="rien">Ajoute les aliments de ce repas.</p>'}
      <div class="grp"><button class="row act bleu" data-a="r-choisir">Ajouter un aliment</button></div><p class="ensuite" id="r-t"></p>
      ${R.id ? '<div class="grp"><button class="row act rouge" data-a="n-repas-oter">Supprimer le repas</button></div>' : ''}`, 'haut');
    $('#f-nom').placeholder = 'Petit-déjeuner'; totalR();
    x.surOK(() => {
      relire(); const nom = R.nom.trim().slice(0, 80), items = R.items.filter(e => e.q > 0), dit = t => { $('#err').textContent = t; $('#feuille>div').scrollTop = 0; };
      if (!nom) return dit('Donne un nom au repas.'); if (!items.length) return dit('Ajoute au moins un aliment.'); if (items.some(e => e.q > 5000)) return dit('Une quantité est trop grande.'); if (D.nut.repas.some(y => y.id !== R.id && N.simple(y.nom) === N.simple(nom))) return dit('Un repas porte déjà ce nom.');
      const i = D.nut.repas.findIndex(y => y.id === R.id), neuf = { id: R.id || neufId(), nom, fav: R.fav, items: items.map(({ aid, nom, etat, unite, ref, kcal, prot, q }) => ({ aid, nom, etat, unite, ref, kcal, prot, q })) };
      if (i < 0) D.nut.repas.push(neuf); else D.nut.repas[i] = neuf; garder(); fermer(); rafraichir(); if (i < 0) avis(`${nom} : enregistré. Il s’ajoute en un appui.`);
    });
  }
  const composer = (r, items) => { R = { id: r?.id, nom: r?.nom || '', fav: r ? r.fav !== false : true, items: items || (r ? N.deRepas(r, D.nut.foods).map(e => ({ ...e })) : []) }; ecranRepas(); };
  function repasNeuf() { // d'office : ce qui a été noté en même temps que le dernier aliment
    const l = lignes(cible()), der = Math.max(...l.map(e => e.at || 0)); composer(null, l.filter(e => !der || !e.at || der - e.at < 90 * 6e4).map(e => ({ ...e }))); $('#f-nom').focus({ preventScroll: true });
  }
  function piocher() {
    relire(); const l = [...D.nut.foods].sort((a, b) => (b.fav ? 1 : 0) - (a.fav ? 1 : 0) || a.nom.localeCompare(b.nom, 'fr'));
    feuille(`<div class="ft"><button data-a="r-retour">Retour</button><b>Ajouter au repas</b><span></span></div>${l.length ? `<div class="grp">${l.map(a => `<button class="row" data-a="r-prendre" data-i="${esc(a.id)}"><span class="tx">${esc(a.nom)}${cru(a)}<small>${valeurs(a)} pour ${N.quantite(a.ref, a.unite)}</small></span></button>`).join('')}</div>` : '<p class="rien">Ta liste d’aliments est vide. Crée d’abord un aliment.</p>'}`, 'haut');
    x.surOK(null);
  }
  // Favoris, suppressions : toujours annulables.
  const quel = b => b.dataset.t === 'repas' ? D.nut.repas.find(r => r.id === b.dataset.i) : food(b.dataset.i), estRepas = a => D.nut.repas.includes(a);
  function favori(a, oui) { a.fav = oui; const o = N.favoris(D.nut).map(i => i.x.id).filter(i => i !== a.id); D.nut.ordre = oui ? [...o, a.id] : o; garder(); rafraichir(); }
  function retirer(a) { const o = [...D.nut.ordre]; favori(a, false); avis(a.nom + ' : retiré des favoris', () => { a.fav = true; D.nut.ordre = o; garder(); rafraichir(); }, 'f'); }
  function supprimer(a) {
    const l = estRepas(a) ? 'repas' : 'foods', i = D.nut[l].indexOf(a), o = [...D.nut.ordre];
    D.nut[l].splice(i, 1); D.nut.ordre = o.filter(y => y !== a.id); garder(); fermer(); rafraichir(); avis(a.nom + ' : supprimé', () => { D.nut[l].splice(i, 0, a); D.nut.ordre = o; garder(); rafraichir(); }, 's');
  }

  const A = {
    'n-qte': b => { const a = food(b.dataset.i); if (a) ouvrirQte(a); },
    'n-ligne': b => { const e = lignes(cible()).find(l => l.id === b.dataset.i); if (e) une(e) ? uneFois(e) : ouvrirQte(e, e); },
    'n-pas': b => { const i = $('#n-q'), g = Q.a.unite === 'g', v = lire(i.value) || 0, d = +b.dataset.d, n = g ? v + d * 10 : d < 0 && v <= 1 ? .5 : v < 1 && d > 0 ? 1 : v + d; i.value = N.nQ(Math.max(g ? 1 : .5, n)); calculer(); },
    'n-puce': b => { $('#n-q').value = N.nQ(+b.dataset.q); calculer(); },
    'n-oter': () => { const { k, e } = Q, avant = lignes(k); ecrire(k, avant.filter(l => l.id !== e.id)); fermer(); rafraichir(); avis(`${e.nom} : supprimé`, () => { ecrire(k, [...lignes(k), e].sort((a, b) => (a.at || 0) - (b.at || 0))); rafraichir(); }, 's'); },
    'n-oter-ligne': b => { const e = lignes(cible()).find(l => l.id === b.dataset.i); if (e) { Q = { k: cible(), e }; A['n-oter'](); } },
    'n-choisir': choisir, 'n-objectifs': objectifs, 'n-repas-neuf': repasNeuf, 'n-repas-creer': () => composer(null),
    'n-une': () => uneFois(null, $('#n-rech')?.value.trim()), 'n-creer': () => fiche(null, $('#n-rech')?.value.trim(), true),
    'n-garder': () => { const { e, k } = Q; fiche(null, '', false, e); const f0 = garderFiche; x.surOK(() => { const n = D.nut.foods.length; f0(); if (D.nut.foods.length > n) { const a = D.nut.foods.at(-1); ecrire(k, lignes(k).map(l => l.id === e.id ? { ...l, aid: a.id } : l)); } }); },
    'n-liste': b => { const v = x.V(), o = b.dataset.o || 'fav'; if (v.nom === 'liste') { v.o = o; v.modif = false; rafraichir(); } else aller({ nom: 'liste', o }, 'avance'); },
    'n-modif': () => { const v = x.V(); v.modif = !v.modif; rafraichir(); },
    'n-edit': b => { const a = quel(b); if (a) b.dataset.t === 'repas' ? composer(a) : fiche(a); },
    'n-suppr': b => { const a = quel(b); if (a) x.V().nom === 'liste' && (x.V().o || 'fav') === 'fav' ? retirer(a) : supprimer(a); },
    'n-ordre': (de, vers) => { D.nut.ordre = N.deplacer(N.favoris(D.nut).map(i => i.x.id), de, vers); garder(); rafraichir(); },
    'n-tuile': b => { const a = quel(b); if (a) choix(esc(a.nom), [['Modifier', () => estRepas(a) ? composer(a) : fiche(a)], ['Changer l’ordre des favoris', () => aller({ nom: 'liste', o: 'fav', modif: true }, 'avance')], ['Retirer des favoris', () => retirer(a)], ['Supprimer', () => supprimer(a), 1]]); },
    'r-choisir': piocher, 'r-retour': () => ecranRepas(), 'r-prendre': b => { const a = food(b.dataset.i), i = N.ligne(a, N.recentes(D.jours, a.id, a.unite, 1)[0] || a.ref, null, ''); R.items.push(i); ecranRepas(); },
    'r-oter': b => { relire(); R.items.splice(+b.dataset.n, 1); ecranRepas(); },
    'n-fiche': b => fiche(b.dataset.i ? food(b.dataset.i) : null),
    'n-fiche-oter': () => supprimer(food(S.id)),
    'n-seg': b => {
      const g = b.dataset.g; if (g === 'fav') { S.fav = !S.fav; b.setAttribute('aria-pressed', S.fav); return; }
      const r = $('#f-ref'), std = u => u === 'g' ? 100 : 1; if (g === 'unite') { if (lire(r.value) === std(S.unite)) r.value = std(b.dataset.v); if (b.dataset.v !== 'g' && S.etat == null) presse('etat', S.etat = ''); }
      S[g] = b.dataset.v; presse(g, b.dataset.v); libRef();
    },
    'n-fav': b => { const a = quel(b), oui = b.getAttribute('aria-pressed') !== 'true'; if (a) oui ? favori(a, true) : retirer(a); },
    'n-repas-oter': () => supprimer(D.nut.repas.find(y => y.id === R.id)),
    'n-repas-mettre': b => { if (ilYA(der) < 600) return; der = performance.now(); const r = D.nut.repas.find(y => y.id === b.dataset.i), k = cible(), t = k === auj() ? Date.now() : null; ajouter(k, N.deRepas(r, D.nut.foods).map(i => ({ id: neufId(), at: t, ...i })), r.nom); fermer(); rafraichir(); },
    'n-reprendre': () => { const l = lignes(x.V().jour).map(e => ({ ...e, id: neufId(), at: Date.now() })); aller({ nom: 'nutrition' }, 'recule'); ajouter(auj(), l, 'Journée reprise'); rafraichir(); scrollTo(0, 0); },
    'n-jours': () => aller({ nom: 'jours' }, 'avance'), 'n-jour': b => aller({ nom: 'jour', jour: b.dataset.j }, 'avance'),
    'n-menu': () => choix('', [['Objectifs', objectifs], ['Mes aliments et repas', () => aller({ nom: 'liste', o: 'fav' }, 'avance')], ['Sauvegarde', () => x.A().sauvegarde()]])
  };
  let der = -1e9; // un double appui n'ajoute pas deux repas
  const presse = (g, v) => document.querySelectorAll(`[data-g="${g}"]`).forEach(b => b.setAttribute('aria-pressed', b.dataset.v === v));
  document.addEventListener('input', e => {
    if (e.target.id === 'n-q') calculer();
    if (e.target.classList?.contains('r-q')) { relire(); totalR(); }
    if (e.target.id === 'n-rech') { const q = N.simple(e.target.value); document.querySelectorAll('#n-liste .row').forEach(r => r.hidden = !r.dataset.n.includes(q)); $('#n-liste').hidden = !document.querySelector('#n-liste .row:not([hidden])'); const v = e.target.value.trim(); $('#n-une-t').textContent = v ? 'Noter « ' + v + ' » une seule fois' : 'Noter une seule fois'; $('#n-creer-t').textContent = v ? 'Créer « ' + v + ' »' : 'Créer un aliment'; }
  });
  document.addEventListener('change', e => { if (e.target.id === 'n-date' && e.target.value) { const k = e.target.value; e.target.blur(); if (k === auj()) aller({ nom: 'nutrition' }, 'recule'); else if (k < auj()) aller({ nom: 'jour', jour: k }, 'avance'); } });
  document.addEventListener('focusin', e => { if (e.target.id === 'n-q') setTimeout(() => e.target.select(), 0); });
  return { VUES, A, apres };
};
