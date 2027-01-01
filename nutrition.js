// Nutrition : des fonctions pures, sans écran ni stockage, testées par test.js.
// Un aliment = { id, nom, kcal, prot, ref, unite, etat, fav }. kcal et prot valent pour « ref » unités (100 g, 1 scoop…). etat : 'cru', 'cuit' ou '' (sans objet).
// Une ligne du journal recopie les valeurs de l'aliment au moment de l'ajout : corriger un aliment plus tard ne change jamais les jours passés.
const Nutri = (() => {
  const UNITES = { g: ['g', 'g'], piece: ['pièce', 'pièces'], scoop: ['scoop', 'scoops'], portion: ['portion', 'portions'] };
  const ETATS = { cru: 'Cru', cuit: 'Cuit', '': 'Sans objet' };
  const FIN_DE_JOUR = 4; // heures : ce qui est mangé avant 4 h du matin compte pour la veille
  const DEPART = {
    obj: { kcal: 2000, pmin: 170, pmax: 180 }, repas: [], ordre: [],
    foods: [
      { id: 'poulet', nom: 'Blanc de poulet', kcal: 160, prot: 31, ref: 100, unite: 'g', etat: 'cuit', fav: true },
      // Ciqual (Anses), code 4008 : pomme de terre, sans peau, crue.
      { id: 'patate', nom: 'Pommes de terre', kcal: 80, prot: 2.02, ref: 100, unite: 'g', etat: 'cru', fav: true },
      { id: 'whey', nom: 'Whey', kcal: 125, prot: 28, ref: 1, unite: 'scoop', etat: '', fav: true }
    ]
  };

  const pour = (a, q) => ({ kcal: a.kcal * q / a.ref, prot: a.prot * q / a.ref });
  const total = l => l.reduce((t, e) => { const v = pour(e, e.q); return { kcal: t.kcal + v.kcal, prot: t.prot + v.prot }; }, { kcal: 0, prot: 0 });
  // Arrondis d'affichage seulement ; les totaux s'additionnent sur les valeurs exactes.
  const nK = x => { const n = Math.round(x + 1e-9); return String(n === 0 ? 0 : n).replace(/\B(?=(\d{3})+(?!\d))/g, '\u202f'); };
  const nP = x => { const n = Math.round(x * 10 + 1e-7) / 10; return String(n === 0 ? 0 : n).replace('.', ','); };
  const nQ = x => String(Math.round(x * 100) / 100).replace('.', ',');
  const quantite = (q, u) => nQ(q) + ' ' + UNITES[u][q >= 2 ? 1 : 0];

  // Où on en est : ce qu'il reste, et si l'objectif est atteint ou dépassé.
  function bilan(t, o) {
    const k = Math.round(t.kcal + 1e-9), p = Math.round(t.prot * 10 + 1e-7) / 10;
    return { kcal: t.kcal, prot: t.prot, resteK: o.kcal - k, resteP: Math.round((o.pmin - p) * 10) / 10, tropK: k > o.kcal, protOk: p >= o.pmin, protPlus: p > o.pmax, partK: t.kcal / o.kcal, partP: t.prot / o.pmin };
  }

  const p2 = n => String(n).padStart(2, '0');
  const cle = t => { const d = new Date(t); d.setHours(d.getHours() - FIN_DE_JOUR); return d.getFullYear() + '-' + p2(d.getMonth() + 1) + '-' + p2(d.getDate()); };
  const deCle = k => { const [a, m, j] = k.split('-').map(Number); return new Date(a, m - 1, j, 12); };

  const ligne = (a, q, at, id) => ({ id, at, aid: a.id, nom: a.nom, etat: a.etat, unite: a.unite, ref: a.ref, kcal: a.kcal, prot: a.prot, q });
  // Un repas enregistré suit la fiche de l'aliment si elle existe encore, sinon les valeurs gardées avec lui.
  const deRepas = (r, foods) => r.items.map(i => ({ ...i, ...(f => f && f.unite === i.unite && f.etat === i.etat ? { nom: f.nom, kcal: f.kcal, prot: f.prot, ref: f.ref } : {})(foods.find(f => f.id === i.aid)) }));

  // Dernières quantités utilisées pour un aliment, de la plus récente à la plus ancienne.
  function recentes(jours, aid, unite, n = 3) {
    const r = [];
    for (const k of Object.keys(jours).sort().reverse()) for (const e of [...jours[k].e].reverse()) if (e.aid === aid && e.unite === unite && !r.includes(e.q)) { r.push(e.q); if (r.length === n) return r; }
    return r;
  }
  // Les favoris, repas et aliments mélangés, dans l'ordre choisi. Rien n'y entre tout seul : il faut toucher l'étoile.
  function favoris(nut) {
    const l = [...nut.repas.filter(r => r.fav !== false).map(x => ({ t: 'repas', x })), ...nut.foods.filter(f => f.fav).map(x => ({ t: 'aliment', x }))], rang = i => { const k = (nut.ordre || []).indexOf(i.x.id); return k < 0 ? 1e6 : k; };
    return l.map((i, n) => [rang(i), n, i]).sort((a, b) => a[0] - b[0] || a[1] - b[1]).map(a => a[2]);
  }
  // Déplacer un élément d'une liste, sans toucher à l'original.
  const deplacer = (l, de, vers) => { const r = [...l]; r.splice(Math.max(0, Math.min(r.length, vers)), 0, r.splice(de, 1)[0]); return r; };

  const simple = s => String(s).normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/œ/gi, 'oe').toLowerCase().trim();
  // Refus : fiche incomplète ou doublon. Rend un texte, ou '' si tout va bien.
  function refus(a, foods) {
    if (!a.nom) return 'Donne un nom à l’aliment.';
    if (!(a.ref > 0)) return 'La quantité de référence doit être plus grande que 0.';
    if (!(a.kcal >= 0)) return 'Indique les calories.';
    if (!(a.prot >= 0)) return 'Indique les protéines.';
    if (a.etat == null || !(a.etat in ETATS)) return 'Précise si le poids est cru, cuit, ou sans objet.';
    if (foods.some(f => f.id !== a.id && simple(f.nom) === simple(a.nom) && f.etat === a.etat && f.unite === a.unite)) return 'Cet aliment existe déjà' + (a.etat ? ', ' + a.etat : '') + '.';
    return '';
  }
  // Doute : la fiche est possible à enregistrer, mais les chiffres se contredisent.
  function doute(a) {
    if (a.prot * 4 > a.kcal * 1.15 + 3) return `${nP(a.prot)} g de protéines font déjà environ ${nK(a.prot * 4)} kcal, plus que les ${nK(a.kcal)} indiquées.`;
    if (a.unite === 'g' && a.kcal / a.ref > 9.1) return 'Plus de 900 kcal pour 100 g, c’est plus que de l’huile pure.';
    if (a.unite === 'g' && a.prot > a.ref) return 'Il y a plus de protéines que d’aliment.';
    return '';
  }

  // Sauvegarde collée ou ouverte : on ne garde que ce qui a la bonne forme.
  function lire(n) {
    if (!n || typeof n !== 'object') return null;
    const id = v => typeof v === 'string' && /^[\w-]{1,40}$/.test(v), txt = v => typeof v === 'string' ? v.trim().slice(0, 80) : '', nb = (v, max) => typeof v === 'number' && v >= 0 && v <= max, l = v => Array.isArray(v) ? v.filter(x => x && typeof x === 'object') : [];
    const base = a => txt(a.nom) && nb(a.kcal, 20000) && nb(a.prot, 5000) && nb(a.ref, 10000) && a.ref > 0 && a.unite in UNITES && a.etat in ETATS;
    const val = a => ({ nom: txt(a.nom), kcal: a.kcal, prot: a.prot, ref: a.ref, unite: a.unite, etat: a.etat }), qte = a => nb(a.q, 20000) && a.q > 0;
    const obj = o => o && nb(o.kcal, 20000) && o.kcal > 0 && nb(o.pmin, 1000) && o.pmin > 0 && nb(o.pmax, 1000) && o.pmax >= o.pmin ? { kcal: o.kcal, pmin: o.pmin, pmax: o.pmax } : null;
    const jours = {};
    for (const [k, j] of Object.entries(n.jours && typeof n.jours === 'object' ? n.jours : {})) {
      if (!/^\d{4}-\d\d-\d\d$/.test(k)) continue;
      const e = l(j?.e).filter(x => id(x.id) && base(x) && qte(x)).map(x => ({ id: x.id, at: nb(x.at, 1e14) && x.at ? x.at : null, aid: id(x.aid) ? x.aid : '', ...val(x), q: x.q }));
      if (e.length) jours[k] = { e, obj: obj(j.obj) || { ...DEPART.obj } };
    }
    return { obj: obj(n.obj), jours, ordre: (Array.isArray(n.ordre) ? n.ordre : []).filter(id).slice(0, 1000), foods: l(n.foods).filter(f => id(f.id) && base(f)).map(f => ({ id: f.id, ...val(f), fav: f.fav === true })),
      repas: l(n.repas).filter(r => id(r.id) && txt(r.nom)).map(r => ({ id: r.id, nom: txt(r.nom), fav: r.fav !== false, items: l(r.items).filter(i => base(i) && qte(i)).map(i => ({ aid: id(i.aid) ? i.aid : '', ...val(i), q: i.q })) })).filter(r => r.items.length) };
  }
  // Fusion : la sauvegarde l'emporte pour les fiches et les objectifs ; les lignes du journal s'ajoutent sans doublon.
  function fusion(ici, s) {
    const par = (a, b) => [...b, ...a.filter(x => !b.some(y => y.id === x.id))], jours = { ...ici.jours };
    for (const [k, j] of Object.entries(s.jours)) jours[k] = jours[k] ? { obj: jours[k].obj, e: [...jours[k].e, ...j.e.filter(x => !jours[k].e.some(y => y.id === x.id))].sort((a, b) => (a.at || 0) - (b.at || 0)) } : j;
    return { obj: s.obj || ici.obj, ordre: [...new Set([...(s.ordre || []), ...(ici.ordre || [])])], foods: par(ici.foods, s.foods), repas: par(ici.repas, s.repas), jours };
  }
  // Le journal gardé par le téléphone : une ligne ou une fiche abîmée est écartée, le reste ne bouge pas.
  function sain(nut, jours, perdus = [], touches = new Set()) {
    const objet = x => !!x && typeof x === 'object' && !Array.isArray(x), nb = x => typeof x === 'number' && isFinite(x), trie = (l, f, nom) => (Array.isArray(l) ? l : (l !== undefined && perdus.push(nom), [])).filter(x => { const b = f(x); if (!b) perdus.push(nom); return b; });
    const val = a => objet(a) && typeof a.nom === 'string' && nb(a.kcal) && nb(a.prot) && nb(a.ref) && a.ref > 0 && a.unite in UNITES, but = o => objet(o) && nb(o.kcal) && o.kcal > 0 && nb(o.pmin) && o.pmin > 0 && nb(o.pmax);
    let n = null; if (nut != null) { if (!objet(nut)) perdus.push('aliments'); else { n = { ...nut, obj: but(nut.obj) ? nut.obj : (perdus.push('objectifs'), { ...DEPART.obj }), foods: trie(nut.foods, f => val(f) && typeof f.id === 'string', 'aliment'), repas: trie(nut.repas, r => objet(r) && typeof r.id === 'string' && typeof r.nom === 'string' && Array.isArray(r.items), 'repas'), ordre: Array.isArray(nut.ordre) ? nut.ordre : [] }; n.repas = n.repas.map(r => r.items.every(i => val(i) && nb(i.q)) ? r : { ...r, items: trie(r.items, i => val(i) && nb(i.q), 'ingrédient') }); } }
    const j = {}; if (jours != null && !objet(jours)) perdus.push('journal'); else for (const [k, x] of Object.entries(jours || {})) { if (!objet(x) || !Array.isArray(x.e)) { perdus.push('jour'); touches.add(k); continue; } const e = x.e.every(l => val(l) && nb(l.q)) ? x.e : (touches.add(k), trie)(x.e, l => val(l) && nb(l.q), 'ligne'); if (e.length) j[k] = { ...x, e, obj: but(x.obj) ? x.obj : { ...(n?.obj || DEPART.obj) } }; }
    return { nut: n, jours: j };
  }
  return { sain, UNITES, ETATS, DEPART, pour, total, nK, nP, nQ, quantite, bilan, cle, deCle, ligne, deRepas, recentes, favoris, deplacer, simple, refus, doute, lire, fusion };
})();
if (typeof module !== 'undefined') module.exports = Nutri;
