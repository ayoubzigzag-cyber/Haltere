{
'use strict';
const C = Coach, { fmt } = C, $ = s => document.querySelector(s), copie = o => JSON.parse(JSON.stringify(o));
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
const lire = v => { const n = parseFloat(String(v).replace(',', '.')); return isFinite(n) && n >= 0 ? Math.round(n * 100) / 100 : null; };
const mmss = s => { s = Math.max(0, Math.round(s)); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); };
const HEURE = 36e5, img = (e, g = '') => `<span class="img ${g}">${FIGURES.dessin(FIGURES.cle(e))}</span>`;

/* ---------- icônes ---------- */
const svg = (d, b = 24, c = '') => `<svg viewBox="0 0 ${b} 24" class="${c}" aria-hidden="true">${d.split('|').map(p => `<path d="${p}"/>`).join('')}</svg>`;
const I = {
  retour: svg('M15 4.5 7.5 12l7.5 7.5'), menu: svg('M5 12h.01|M12 12h.01|M19 12h.01').replace('<svg', '<svg style="stroke-width:3.4"'), histo: svg('M3.5 12a8.5 8.5 0 1 0 2.6-6.1L3.5 8.3|M3.5 3.8v4.5H8|M12 7.5V12l3 2'),
  chev: '<svg viewBox="0 0 9 15" class="chev" aria-hidden="true"><path d="m1.5 1.5 6 6-6 6"/></svg>', ok: svg('m5 12.8 4.6 4.7L19 7'), fait: svg('m5 12.8 4.6 4.7L19 7', 24, 'fait'),
  moins: svg('M5 12h14'), plus: svg('M5 12h14|M12 5v14'), halt: svg('M2.5 10.5v3|M5.5 7.5v9|M18.5 7.5v9|M21.5 10.5v3|M5.5 12h13'),
  etoile: svg('m12 3.6 2.600 5.300 5.800.850-4.200 4.100 1 5.800-5.200-2.750-5.200 2.750 1-5.800-4.200-4.100 5.800-.850Z'),
  bilan: svg('M5 20v-6|M12 20V4|M19 20v-10'),
  poignee: svg('M4 8h16|M4 12h16|M4 16h16'), joue: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 6.500v11l8.500-5.500z" fill="currentColor"/></svg>',
  pomme: svg('M12 7.6c-1.3-1-2.7-1.3-4-1C5.7 7.2 4.5 9.4 4.5 12.2c0 4 2.600 8.300 5 8.300 1 0 1.500-.5 2.500-.5s1.500.5 2.500.5c2.400 0 5-4.300 5-8.300 0-2.800-1.200-5-3.500-5.600-1.300-.3-2.700 0-4 1Z|M12 7.600c0-2.300 1-4 3-4.900')
};

/* ---------- données : toujours sur l'appareil d'abord, puis copiées sur le compte ---------- */
const CLE = 'serie.v1';
let D = { prog: null, hist: [], draft: null, sales: {}, aEnvoyer: [], aEffacer: [], nut: null, jours: {}, sauve: null };
// Une copie de secours est faite une fois par jour. Si les données sont illisibles, elles sont mises de côté et la copie prend le relais.
const lireCle = c => { const t = localStorage.getItem(c); if (!t) return null; const o = JSON.parse(t); if (!o || typeof o !== 'object' || Array.isArray(o)) throw new Error('illisible'); return o; };
// Une seule entrée abîmée ne bloque plus tout : elle est écartée, l'original est gardé de côté, et c'est dit à l'écran.
let message = '';
const poids = o => (o?.hist?.length || 0) + Object.values(o?.jours || {}).reduce((a, j) => a + (j?.e?.length || 0), 0);
function reparer(lu) { const { d, perdus, touches } = C.sain(lu), n = Nutri.sain(d.nut, d.jours, perdus, touches); return { d: { ...d, nut: n.nut, jours: n.jours }, perdus, touches }; }
// Ce qui a été écarté revient de la copie du jour, et seulement ça : une séance ou une ligne supprimée exprès ne revient pas.
function completer(d, perdus, touches, c) {
  const manque = (...n) => n.some(x => perdus.includes(x)), ajoute = (l, l2) => [...l, ...l2.filter(x => !l.some(y => y.id === x.id))], ote = new Set(d.aEffacer || []);
  d.hist = d.hist.map(l => touches.has(l.id) && c.hist.find(x => x.id === l.id) || l);
  if (manque('séance', 'historique')) d.hist = ajoute(d.hist, c.hist.filter(l => !ote.has(l.id))); d.hist.sort((a, b) => a.date < b.date ? 1 : -1);
  for (const k in c.jours) if (!d.jours[k] ? touches.has(k) || manque('journal') : touches.has(k)) d.jours[k] = d.jours[k] ? { ...d.jours[k], e: ajoute(d.jours[k].e, c.jours[k].e).sort((a, b) => (a.at || 0) - (b.at || 0)) } : c.jours[k];
  if (d.nut && c.nut) { if (manque('aliment')) d.nut.foods = ajoute(d.nut.foods, c.nut.foods); if (manque('repas', 'ingrédient')) d.nut.repas = ajoute(d.nut.repas, c.nut.repas); if (manque('objectifs')) d.nut.obj = c.nut.obj; }
  if (manque('programme', 'séance du programme', 'exercice du programme') && c.prog) d.prog = c.prog; if (manque('séance en cours') && !d.draft) d.draft = c.draft; d.nut ||= c.nut;
}
{
  const tenter = (f, d = null) => { try { return f(); } catch (e) { return d; } }, decote = () => tenter(() => localStorage.setItem(CLE + '.abime', localStorage.getItem(CLE)));
  let lu = null, casse = false;
  try { lu = lireCle(CLE); } catch (e) { casse = true; decote(); }
  const copie = tenter(() => lireCle(CLE + '.secours')), jour = tenter(() => localStorage.getItem(CLE + '.jour'));
  if (!lu && copie) { lu = copie; message = 'Tes données étaient ' + (casse ? 'illisibles' : 'absentes') + '. J’ai repris la copie du ' + (isNaN(new Date(jour)) || !jour ? 'téléphone' : new Date(jour).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long' })) + '.'; }
  if (lu) {
    const { d, perdus, touches } = reparer(lu);
    if (perdus.length) {
      if (!casse) decote(); casse = true; const c = copie && lu !== copie ? reparer(copie).d : null;
      if (c) completer(d, perdus, touches, c);
      message ||= 'Une partie de tes données était abîmée. Le reste est intact.';
    }
    Object.assign(D, d);
  }
  // la copie du jour ; si elle est bien plus maigre que la précédente, l'ancienne est gardée à côté
  tenter(() => { const j = new Date().toDateString(); if (!lu || casse || jour === j) return; if (copie && poids(copie) > 2 * poids(D) && poids(copie) > poids(tenter(() => lireCle(CLE + '.avant')))) { localStorage.setItem(CLE + '.avant', localStorage.getItem(CLE + '.secours')); message ||= 'Il y a beaucoup moins de données qu’avant. Une copie est gardée : Sauvegarde, puis Restaurer.'; } localStorage.setItem(CLE + '.secours', JSON.stringify(D)); localStorage.setItem(CLE + '.jour', j); });
}
D.nut ||= JSON.parse(JSON.stringify(Nutri.DEPART)); D.nut.ordre ||= []; D.jours ||= {};
// le téléphone refuse d'enregistrer : on le dit tant que ça dure, au lieu de perdre des données en silence. Les copies cèdent leur place une par une, la plus utile en dernier.
let ditPlein = -1e9;
const garder = () => {
  const t = JSON.stringify(D); let ok = false, cede = false;
  for (const k of ['', '.abime', '.avant', '.secours']) try { if (k) { if (localStorage.getItem(CLE + k) === null) continue; localStorage.removeItem(CLE + k); if (k === '.secours') { localStorage.removeItem(CLE + '.jour'); cede = true; } } localStorage.setItem(CLE, t); ok = true; break; } catch (e) {}
  if (!ok && performance.now() - ditPlein > 3500) { ditPlein = performance.now(); setTimeout(() => avis('Enregistrement impossible, la mémoire est pleine. Fais une sauvegarde maintenant.')); }
  if (ok && cede) setTimeout(() => avis('La mémoire du téléphone est presque pleine. Fais une sauvegarde.')); return ok;
};
// deux fenêtres ouvertes : chacune suit ce que l'autre vient d'écrire, aucune n'écrase l'autre
addEventListener('storage', e => { if (e.key !== CLE || !e.newValue) return; try { const { d, perdus } = reparer(JSON.parse(e.newValue)); if (perdus.length) return; Object.assign(D, d); if (V.nom === 'exo' && !D.draft) V = { nom: 'accueil' }; if ($('#feuille').hidden) rafraichir(); } catch (x) {} });
const prog = () => D.prog || PROGRAMME;
const seances = () => prog().seances;
const seance = id => seances().find(s => s.id === id);
let refs = null, envoi = null, minuterie = null;
// Les essais d'avant cette date ne reviennent pas par une vieille sauvegarde. Rien n'est jamais effacé de ce qui est déjà sur le téléphone.
const ESSAIS = Date.parse('2026-12-28T04:00:00Z');
// Version 2 du programme (29/12/2026). La première séance 1 avait été notée avec l'ancien : « Lombaires » y tenait la place des élévations latérales, à 6 kg.
function majProgramme() {
  if ((D.vProg || 1) < 2) for (const l of D.hist) {
    const e = l.sid === 's1' && !l.exos.some(x => x.id === 'lathalt') && l.exos.find(x => x.id === 'lomb'); if (!e?.sets) continue;
    Object.assign(e, { id: 'lathalt', nom: 'Élévations latérales', sets: e.sets.map(s => ({ ...s, kg: s.kg || 6 })) }); if (!D.aEnvoyer.includes(l.id)) D.aEnvoyer.push(l.id);
  }
  const p = C.majProgramme(D.prog, PROGRAMME); if (p !== D.prog) { D.prog = p; D.sales.prog = Date.now(); if (!entame(D.draft)) D.draft = null; }
  D.vProg = PROGRAMME.v; garder();
}

function sauver(quoi) { if (quoi) D.sales[quoi] = Date.now(); garder(); clearTimeout(minuterie); minuterie = setTimeout(envoyer, 800); }
const limite = p => Promise.race([p, new Promise((_, non) => setTimeout(() => non(new Error('délai')), 15000))]);
async function envoyer() {
  if (!refs || envoi) return;
  envoi = (async () => {
    for (const id of [...D.aEffacer]) { await limite(refs.journal.doc(id).delete()); D.aEffacer = D.aEffacer.filter(x => x !== id); }
    for (const id of [...D.aEnvoyer]) { const l = D.hist.find(x => x.id === id); if (l) await limite(refs.journal.doc(id).set(copie(l))); D.aEnvoyer = D.aEnvoyer.filter(x => x !== id); }
    for (const [k, v] of [['prog', () => D.prog], ['draft', () => D.draft]]) {
      const t = D.sales[k]; if (!t) continue;
      await limite(refs[k].set({ v: copie(v() ?? null), t })); if (D.sales[k] === t) delete D.sales[k];
    }
    garder();
  })();
  let rate = false;
  try { await envoi; } catch (e) { rate = true; garder(); }
  envoi = null;
  if (D.aEnvoyer.length || D.aEffacer.length || Object.keys(D.sales).length) { clearTimeout(minuterie); minuterie = setTimeout(envoyer, rate ? 20000 : 500); }
}
async function brancher() {
  let db, moi;
  try { const u = await claude.use('user'); db = await claude.use('db'); moi = u && await u.id(); } catch (e) {}
  if (!db || !moi) return;
  const b = 'data/users/' + moi;
  refs = { prog: db.doc(b + '/programme'), draft: db.doc(b + '/encours'), journal: db.collection(b + '/journal/seances') };
  const suivre = (k, poser) => refs[k].onSnapshot(s => {
    if (!s.exists || s.metadata.fromCache || D.sales[k]) return;
    const r = s.data(); if (JSON.stringify(r.v) === JSON.stringify(D[k])) return;
    poser(copie(r.v)); garder(); rafraichir();
  }, () => {});
  suivre('prog', v => { if (v) D.prog = v; });
  // Une séance en cours sur cet appareil n'est jamais remplacée sous tes yeux par une autre plus ancienne.
  suivre('draft', v => { if (V.nom !== 'exo' || !D.draft || (v && v.vu > D.draft.vu)) D.draft = v; });
  refs.journal.orderBy('date', 'desc').limit(1000).onSnapshot(s => {
    if (s.metadata.fromCache) return;
    const loin = s.docs.map(d => ({ ...copie(d.data()), id: d.id })).filter(l => !D.aEffacer.includes(l.id));
    const ici = D.hist.filter(l => D.aEnvoyer.includes(l.id) && !loin.some(x => x.id === l.id));
    const tout = [...loin, ...ici].sort((a, b) => a.date < b.date ? 1 : -1);
    if (JSON.stringify(tout) === JSON.stringify(D.hist)) return;
    D.hist = tout; garder(); rafraichir();
  }, () => {});
  envoyer();
}
addEventListener('online', envoyer);

/* ---------- lectures ---------- */
const perfs = id => D.hist.flatMap(l => l.exos.filter(e => e.id === id && e.sets && e.sets.length).map(e => ({ date: l.date, sets: e.sets, leger: e.leger })));
const faits = id => D.draft?.sets[id] || [];
const nbSeries = ex => ex.series + (D.draft?.extra[ex.id] || 0);
const fini = ex => ex.cardio ? D.draft?.cardio[ex.id] != null : faits(ex.id).length >= nbSeries(ex);
const entame = d => !!d && (Object.values(d.sets).some(s => s.length) || Object.keys(d.cardio).length > 0);
const enCours = sid => D.draft?.sid === sid && entame(D.draft);
const fourchette = ex => ex.min === ex.max ? String(ex.min) : ex.min + ' à ' + ex.max;
const charge = kg => kg ? fmt(kg) + ' kg' : 'Sans charge';
const chargeDuJour = ex => Math.max(...(D.draft?.plan[ex.id] || C.plan(ex, perfs(ex.id))).map(s => s.kg));
const conseilDe = ex => C.conseil(ex, perfs(ex.id), Date.now());
const jour = d => { const x = new Date(d); x.setHours(0, 0, 0, 0); return x; };
function quand(iso) { const n = Math.round((jour(Date.now()) - jour(iso)) / 864e5); return n <= 0 ? 'Aujourd’hui' : n === 1 ? 'Hier' : n < 14 ? 'Il y a ' + n + ' jours' : 'Il y a ' + Math.floor(n / 7) + ' sem.'; }
const date = (iso, o) => new Date(iso).toLocaleDateString('fr-FR', o);
const Maj = s => s[0].toUpperCase() + s.slice(1);
function prochaine() {
  const l = seances(), der = D.hist.find(x => Date.parse(x.date) <= Date.now() + 864e5), i = l.findIndex(s => s.id === der?.sid);   // une séance datée du futur (horloge en avance) ne compte pas comme la dernière
  return i >= 0 ? l[(i + 1) % l.length] : seance(prog().debut) || l[0];
}
const titre = s => s.zone || s.nom, sousTitre = s => s.zone ? s.nom : ''; // le nom qui parle d'abord : « Pecs et dos », puis « Séance 1 »
const titreLog = l => { const s = seance(l.sid); return s && s.nom === l.nom ? titre(s) : l.nom; };
const environ = s => { const m = C.duree(s, prog().repos, D.hist); return m < 60 ? m + ' min' : Math.floor(m / 60) + ' h' + (m % 60 ? ' ' + String(m % 60).padStart(2, '0') : ''); };
const compte = s => { const n = s.exos.filter(e => !e.cardio).length; return n + (n > 1 ? ' exercices' : ' exercice') + (s.exos.some(e => e.cardio) ? ' et cardio' : ''); };

/* ---------- navigation ---------- */
let V = { nom: 'accueil' };
// Le décor et le titre n'entrent en scène qu'une fois, à l'ouverture de l'app ou d'un onglet : jamais au retour ni quand l'écran se met à jour.
function arrive(m) { m.classList.add('arrive'); clearTimeout(arrive.h); arrive.h = setTimeout(() => m.classList.remove('arrive'), 1500); }
// Un appui ne vaut que pour ce qu'on voyait : ce qui vient d'arriver sous le doigt ne répond pas tout de suite. Compté avec performance.now(), qui ne recule jamais.
let tEcran = -1e9, tBas = -1e9, tFeuille = -1e9, tListe = -1e9, sigBas = '', iListe = '', saisi = false, enRetard = false, vueLe = '';
const ilYA = t => performance.now() - t, LISTE = /^n-(suppr|fav)$/;
const tropTot = b => b.closest('#feuille') ? ilYA(tFeuille) < (b.matches('.rouge') ? 550 : b.matches('.moinsr') ? 450 : 350) : b.closest('#bas') ? ilYA(tBas) < 350 : LISTE.test(b.dataset.a) ? ilYA(tListe) < 400 && (b.dataset.a !== 'n-fav' || (V.o || 'fav') === 'fav' || b.dataset.i === iListe) : b.dataset.a !== 'retour' && !!b.closest('main') && ilYA(tEcran) < 300;
const fermeClavier = () => { const a = document.activeElement; if (a && a !== document.body && /^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName)) a.blur(); };
const cleVue = () => new Date().toDateString() + Nutri.cle(Date.now());
function rattraper() { if (vueLe && vueLe !== cleVue() && $('#feuille').hidden && V.nom !== 'exo') rafraichir(); } // app restée ouverte : le jour a changé
function aller(v, sens = '', dir) {
  if (document.activeElement?.closest?.('main')) fermeClavier(); // sinon l'écran ne changerait pas
  G.depart(sens, dir); V = v; correction = null; tEcran = performance.now();
  try { rafraichir(); } catch (e) { console.error(e); V = { nom: 'accueil' }; rafraichir(); setTimeout(() => avis('Cet écran n’a pas pu s’ouvrir. Tes données sont intactes.')); }
  const m = $('#vue'); m.classList.remove('avance', 'recule', 'fondu', 'arrive'); if (sens) { void m.offsetWidth; m.classList.add(sens); }
  if (sens === 'fondu') arrive(m);
  scrollTo(0, 0); veille();
}
function rafraichir() {
  const a = document.activeElement; if (a && a.tagName === 'INPUT' && a.closest('main')) { enRetard = true; return; } // jamais pendant une saisie : ce sera fait à la fin
  enRetard = false; vueLe = cleVue();
  if (V.sid && !seance(V.sid)) V = { nom: 'accueil' };
  if (V.nom === 'exo' && !seance(V.sid).exos.some(e => e.id === V.id)) V = { nom: 'seance', sid: V.sid };
  const m = $('#vue'); m.classList.toggle('exo', V.nom === 'exo'); hBas = ''; m.innerHTML = VUES[V.nom](); $('#bas').innerHTML = hBas; const sig = [...$('#bas').querySelectorAll('[data-a]')].map(b => b.dataset.a + (b.dataset.e || '')).join(); if (sig !== sigBas) { sigBas = sig; tBas = performance.now(); }
  $('#ajout').hidden = V.nom !== 'nutrition'; NV.apres(); G.apres(); Lumiere.bouton();
  const t = V.nom === 'accueil' || V.nom === 'nutrition', o = $('#onglets'), vus = o.hidden; o.hidden = !t; o.dataset.v = V.nom; ambiance();
  if (t && !o.firstChild) { // une rangée à toucher, et sa copie agrandie et colorée qui n'apparaît que sous la bulle de verre
    const l = [['accueil', 'halt', 'Séances'], ['nutrition', 'pomme', 'Nutrition']];
    o.innerHTML = `<div class="ong">${l.map(([v, i, n]) => `<button data-a="onglet" data-v="${v}">${I[i]}${n}</button>`).join('')}</div><i class="bulle"></i><div class="loupe" aria-hidden="true"><div class="ong">${l.map(([, i, n]) => `<span>${I[i]}${n}</span>`).join('')}</div></div>`;
  }
  if (t) G.onglet(V.nom === 'nutrition' ? 1 : 0, vus);
  if (t) o.querySelectorAll('button').forEach(b => b.dataset.v === V.nom ? b.setAttribute('aria-current', 'page') : b.removeAttribute('aria-current'));
}
// La couleur du fond dit l'état : violet, orange pendant le repos, vert quand c'est fini.
function ambiance() {
  const ex = V.nom === 'exo' && exoCourant(), e = V.nom === 'bilan' || (ex && fini(ex)) ? 'fini' : ex && D.draft.repos?.fin > Date.now() ? 'repos' : '';
  if (e) document.body.dataset.e = e; else delete document.body.dataset.e;
  document.body.classList.toggle('large', ['exo', 'liste', 'jours', 'jour', 'log'].includes(V.nom));
}
const aLaUne = () => entame(D.draft) && seance(D.draft.sid) || prochaine();
// Le décor 3D d'une séance : choisi par ce qu'on y travaille, sinon par son rang.
const DECORS = ['banc', 'escalier', 'halteres', 'dips'], PAR_EXO = { bench: 0, incline: 0, press: 1, legcurl: 1, legext: 1, thrust: 1, adduct: 1, ohp: 2, curlbarre: 2, curlassis: 2, neutre: 2, pecdeck: 3, dips: 3, triceps: 3, overhead: 3 };
function decor(sid) { const l = seances(), i = l.findIndex(s => s.id === sid), k = PAR_EXO[l[i]?.exos[0]?.id]; return DECORS[k ?? Math.max(0, i) % 4]; }
const cine = (sid, h) => `<div class="cine ${decor(sid)}" style="--im:url(decor/${decor(sid)}.webp);--h:${h}" aria-hidden="true"><i class="haut"></i><i></i></div>`;
const long = t => t.length > 12 ? ' class="long"' : '';
const coche = (c = '') => `<span class="etat oui ${c}">${I.ok}</span>`, RIEN = '<span class="etat non"></span>';
const jauge = l => `<div class="jauge">${l.map(x => `<i class="${x ? 'on' : ''}"></i>`).join('')}</div>`;
const nav = (titre, droite = '<span></span>') => `<div class="nav"><button class="ico verre" data-a="retour" aria-label="Retour">${I.retour}</button><b>${titre}</b>${droite}</div>`;
// La barre du bas vit hors de l'écran animé : elle ne bouge pas quand on navigue.
let hBas = '';
const bas = h => { hBas = `<div>${h}</div>`; return ''; };

const VUES = {
  accueil() {
    const d = D.draft, act = entame(d) && seance(d.sid), n = aLaUne();
    const lundi = jour(Date.now()); lundi.setDate(lundi.getDate() - (lundi.getDay() + 6) % 7);
    const jours = Array.from({ length: 7 }, (_, i) => { const j = new Date(lundi); j.setDate(j.getDate() + i); return j; }), auj = +jour(Date.now());
    const faites = new Set(D.hist.map(l => +jour(l.date))), sem = jours.filter(j => faites.has(+j)).length, l0 = seances();
    return cine(n.id, 'calc(var(--top) + var(--sc) + 230px)') + `<div class="tete"><h1>Aujourd’hui</h1><button class="pilule verre" data-a="histo">${I.bilan}Bilan</button></div>
      <section class="scene"><button class="voir" data-a="seance" data-s="${n.id}"><small>${esc(sousTitre(n))}</small><h2${long(titre(n))}>${esc(titre(n))}</h2><p>${act ? n.exos.filter(fini).length + ' sur ' + n.exos.length + ' faits' : compte(n) + ', environ ' + environ(n)}</p>${I.chev}</button>${act ? jauge(n.exos.map(fini)) : ''}
      <button class="btn" data-a="${act ? 'reprendre' : 'commencer'}" data-s="${n.id}">${I.joue}${act ? 'Reprendre' : 'Commencer'}</button></section>
      <div class="grp sem neon" role="img" aria-label="${sem} ${sem > 1 ? 'jours' : 'jour'} d’entraînement cette semaine">${jours.map((j, i) => `<div>${'LMMJVSD'[i]}${faites.has(+j) ? coche() : `<span class="etat ${+j === auj ? 'auj' : 'non'}">${j.getDate()}</span>`}</div>`).join('')}</div>
      <h2 class="lab">${l0.length > 1 ? `Tes ${l0.length} séances` : 'Ta séance'}</h2><div class="cartes neon">${l0.map(s => { const l = D.hist.find(x => x.sid === s.id), q = l && quand(l.date); const ici = s === n, en = ici && act; return `<button class="carte${ici ? ' suiv' : ''}" data-a="seance" data-s="${s.id}">${img(s.exos[0] || {})}<span class="tx">${esc(titre(s))}<small>${esc([sousTitre(s), en ? 'en cours' : ici ? 'à faire maintenant' : q && (sousTitre(s) ? q[0].toLowerCase() + q.slice(1) : q)].filter(Boolean).join(', '))}</small></span>${en ? mini(s.exos.length, s.exos.filter(fini).length) : ici ? `<span class="etat ici">${I.joue}</span>` : l && new Date(l.date) >= lundi ? coche() : RIEN}</button>`; }).join('')}</div>`;
  },
  seance() {
    const s = seance(V.sid), a = enCours(s.id), reste = s.exos.filter(e => !(a && (fini(e) || D.draft.passe[e.id]))).length;
    return nav('', `<button class="ico verre" data-a="menu-seance" aria-label="Options">${I.menu}</button>`) + cine(s.id, 'calc(var(--top) + clamp(250px,36vh,330px))') + `<div class="surscene"><p>${esc(sousTitre(s))}</p><h1${long(titre(s))}>${esc(titre(s))}</h1></div>${a ? `<div class="avancee"><b>${s.exos.filter(fini).length} sur ${s.exos.length}</b> faits${jauge(s.exos.map(fini))}</div>` : ''}
      <div class="grp">${s.exos.map(e => {
        const f = a && fini(e), n = a ? faits(e.id).length : 0, c = !n && !f && !(a && D.draft.plan[e.id]) && conseilDe(e);
        const droite = f ? coche() : a && D.draft.passe[e.id] ? '<span class="val">Passé</span>' : n ? mini(nbSeries(e), n) : (c ? `<span class="coup">${c.delta > 0 ? '+' : '−'}${fmt(Math.abs(c.delta))} kg</span>` : '') + (V.modif ? '' : RIEN);
        return `<button class="row${f ? ' fini' : ''}" data-a="${V.modif ? 'modif' : 'exo'}" data-e="${e.id}">${img(e)}<span class="tx">${esc(e.nom)}<small>${e.cardio ? (a && f ? D.draft.cardio[e.id] : e.minutes) + ' min' : `${nbSeries(a ? e : { ...e, id: '' })} × ${fourchette(e).replace(' à ', '-')} · ${charge(chargeDuJour(e))}`}</small></span>${V.modif ? '<span class="coup">Modifier</span>' : droite}</button>`;
      }).join('')}${V.modif ? '<button class="row act bleu" data-a="ajout">Ajouter un exercice</button>' : ''}</div>` +
      bas(V.modif ? '<button class="btn" data-a="modif-fin">OK</button>' : a ? (reste ? '<button class="btn doux" data-a="terminer">Terminer</button><button class="btn" data-a="reprendre">Continuer</button>' : '<button class="btn vert" data-a="terminer">Terminer la séance</button>') : `<button class="btn" data-a="commencer" data-s="${s.id}">Commencer</button>`);
  },
  exo() { return ecranExo(); },
  bilan() {
    const l = D.hist.find(x => x.id === V.id); if (!l) return VUES.accueil();
    const n = l.exos.reduce((a, e) => a + (e.sets?.length || 0), 0), s = seance(l.sid);
    const mieux = [], suite = [];
    for (const e of l.exos) {
      if (!e.sets?.length) continue;
      const h = perfs(e.id), m = C.mieux(h[0], h.slice(1).find(p => !p.leger)); if (m) mieux.push([e.nom, m, e]);
      const ex = s?.exos.find(x => x.id === e.id); if (!ex) continue;
      const c = conseilDe(ex); if (c) suite.push([e.nom, charge(c.kg), ex]); else if (C.presque(ex, h)) suite.push([e.nom, 'Encore une', ex]);
    }
    const liste = (t, r) => r.length ? `<h2 class="lab">${t}</h2><div class="grp">${r.map(([a, b, e]) => `<div class="row">${img(e)}<span class="tx">${esc(a)}</span><span class="val v">${b}</span></div>`).join('')}</div>` : '';
    return cine(l.sid, 'calc(var(--top) + var(--sc) + 230px)') + `<div class="bilan">${coche('pop')}<h1>Séance terminée</h1><p>${[n ? n + (n > 1 ? ' séries' : ' série') : '', l.min ? l.min + ' min' : ''].filter(Boolean).join(' en ')}</p></div>` + liste('Mieux que la dernière fois', mieux) + liste('Bientôt plus lourd', suite.filter(x => x[1] === 'Encore une')) + liste('La prochaine fois', suite.filter(x => x[1] !== 'Encore une')) + bas('<button class="btn" data-a="accueil">OK</button>');
  },
  // Le bilan : toutes les séances, année par année.
  histo() {
    const y = new Date().getFullYear(), ans = C.annees(D.hist, Date.now()), pleines = ans.filter(a => C.bilanAn(D.hist, a).n), prec = pleines.filter(a => a < y).at(-1), an = V.an ||= pleines.includes(y) ? y : prec || y, b = C.bilanAn(D.hist, an), // en janvier, le bilan s'ouvre sur la dernière année qui a des séances
       auj = new Date(), h = Math.floor(b.min / 60), temps = h ? h + ' h' + (b.min % 60 ? ' ' + String(b.min % 60).padStart(2, '0') : '') : b.min + ' min';
    const avant = Math.ceil((new Date(an, 0, 1) - auj) / 864e5), noms = Array.from({ length: 12 }, (_, m) => Maj(new Date(2026, m, 1).toLocaleDateString('fr-FR', { month: 'long' })));
    return nav('') + `<div class="titre"><h1>Bilan</h1></div>${ans.length > 1 ? `<div class="seg gl" style="--n:${ans.length}" data-s="${ans.indexOf(an)}"><i></i>${ans.map(a => `<button data-a="an" data-an="${a}" aria-pressed="${a === an}">${a}</button>`).join('')}</div>` : ''}
      <section class="grp total"><b>${b.n}</b><h2>${b.n > 1 ? 'séances' : 'séance'} en ${an}</h2><p>${b.n ? temps + ' d’entraînement, ' + b.series + (b.series > 1 ? ' séries' : ' série') : avant > 0 ? `L’année commence ${avant === 1 ? 'demain' : 'dans ' + avant + ' jours'}.` : prec && an > prec ? `Ta première séance de ${an} apparaîtra ici. Les autres sont dans ${prec}, juste à côté.` : 'Ta première séance terminée apparaîtra ici.'}</p>
      ${b.n ? `<div class="quatre">${seances().map(s => `<div class="${b.par[s.id] ? '' : 'zero'}">${img(s.exos[0] || {})}<b>${b.par[s.id] || 0}</b><small>${esc(s.nom)}</small></div>`).join('')}</div>` : ''}</section>
      <div class="grp an">${noms.map((n, m) => mois(an, m, n, b, auj)).join('')}</div>
      ${b.mois.map(({ m, l }) => `<h2 class="lab" id="mois-${m}">${noms[m]}<span>${l.length} ${l.length > 1 ? 'séances' : 'séance'}</span></h2><div class="grp">${l.map(x => `<button class="row" data-a="log" data-i="${esc(x.id)}">${img(x.exos[0] || {})}<span class="tx">${esc(titreLog(x))}<small>${Maj(date(x.date, { weekday: 'long', day: 'numeric' }))}</small></span>${x.min ? `<span class="val">${x.min} min</span>` : ''}${I.chev}</button>`).join('')}</div>`).join('')}
      <div class="grp"><button class="row" data-a="sauvegarde"><span class="tx">Sauvegarde<small>${D.sauve ? 'La dernière date du ' + date(D.sauve, { day: 'numeric', month: 'long' }) : 'Aucune pour l’instant : tes données sont seulement sur ce téléphone'}</small></span>${I.chev}</button></div>`;
  },
  log() {
    const l = D.hist.find(x => x.id === V.id); if (!l) return VUES.histo();
    return nav('') + cine(l.sid, 'calc(var(--top) + clamp(250px,36vh,330px))') + `<div class="surscene"><p>${Maj(date(l.date, { weekday: 'long', day: 'numeric', month: 'long' }))}${l.min ? ', ' + l.min + ' min' : ''}</p><h1${long(titreLog(l))}>${esc(titreLog(l))}</h1></div>
      <div class="grp">${l.exos.map((e, i) => `<button class="row" data-a="log-exo" data-i="${i}">${img(e)}<span class="tx">${esc(e.nom)}<small>${e.sets ? detail(e.sets) : e.minutes + ' min'}</small></span>${I.chev}</button>`).join('')}</div>
      <div class="grp"><button class="row act bleu" data-a="log-exo">Ajouter un exercice</button><button class="row act rouge" data-a="suppr-log">Supprimer cette séance</button></div>`;
  }
};
// Un petit mois : un point par jour, allumé les jours d'entraînement. Toucher le mois descend à ses séances.
function mois(an, m, nom, b, auj) {
  const p = (new Date(an, m, 1).getDay() + 6) % 7, n = new Date(an, m + 1, 0).getDate(), k0 = C.cleJour(auj), a = b.mois.find(x => x.m === m); let on = '', off = '', ici = '';
  for (let j = 1; j <= n; j++) {
    const k = p + j - 1, x = 6 + k % 7 * 12, y = 6 + Math.floor(k / 7) * 12, c = C.cleJour(new Date(an, m, j));
    if (b.jours[c]) on += `<circle cx="${x}" cy="${y}" r="7.400" class="halo"/><circle cx="${x}" cy="${y}" r="4.600"/>`; else off += `M${x - 2.6} ${y}a2.600 2.600 0 1 0 5.200 0a2.600 2.600 0 1 0-5.200 0`;
    if (c === k0) ici = `<circle cx="${x}" cy="${y}" r="6.600" class="auj"/>`;
  }
  return `<button data-a="mois" data-m="${m}"${a ? '' : ' disabled'} aria-label="${nom}, ${a ? a.l.length + (a.l.length > 1 ? ' séances' : ' séance') : 'aucune séance'}"><b>${nom}</b><svg viewBox="-3 -3 90 78" aria-hidden="true"><path d="${off}"/>${on}${ici}</svg></button>`;
}
function detail(sets) {
  const memes = sets.every(s => s.kg === sets[0].kg);
  return memes ? (sets[0].kg ? fmt(sets[0].kg) + ' kg × ' : '') + sets.map(s => s.reps).join(', ') + (sets[0].kg ? '' : ' reps') : sets.map(s => fmt(s.kg) + ' × ' + s.reps).join(', ');
}

/* ---------- l'écran d'exercice ---------- */
let correction = null, neuf = false;
const mini = (n, on) => `<span class="etat">${arcs(n, on, false, 34)}${on}</span>`;
function arcs(n, on, repos, ecart = 13.5) {
  const trou = n > 1 ? Math.min(ecart, 220 / n) : 0, pt = a => { const r = (a - 90) * Math.PI / 180; return (100 + 90 * Math.cos(r)).toFixed(2) + ' ' + (100 + 90 * Math.sin(r)).toFixed(2); };
  return '<svg viewBox="0 0 200 200" class="arcs" aria-hidden="true">' + Array.from({ length: n }, (_, i) => {
    const a = i * 360 / n + trou / 2, b = (i + 1) * 360 / n - trou / 2 - (n > 1 ? 0 : .1), d = `M${pt(a)}A90 90 0 ${b - a > 180 ? 1 : 0} 1 ${pt(b)}`;
    const base = `<path d="${d}" class="${i < on ? 'on' + (neuf && i === on - 1 ? ' neuf' : '') : i === on && !repos ? 'vise' : ''}" pathLength="1"/>`;
    return base + (i === on && repos ? `<path id="arc" d="${d}" class="repos" pathLength="1" stroke-dasharray="0 1" style="opacity:0"/>` : '');
  }).join('') + '</svg>';
}
function valeur(ex) {
  const d = D.draft, i = faits(ex.id).length;
  if (correction != null) return correction.v;
  if (d.val && d.val.id === ex.id && d.val.i === i) return d.val;
  const p = d.plan[ex.id] ||= C.plan(ex, perfs(ex.id)), P = k => p[Math.min(k, p.length - 1)];
  const av = faits(ex.id)[i - 1], kg = i ? Math.max(0, Math.round((av.kg + P(i).kg - P(i - 1).kg) * 100) / 100) : P(0).kg;
  return d.val = { id: ex.id, i, kg, reps: P(i).reps };
}
const reglette = (nom, sous, f, v, unite) => `<div class="row pas"><span class="tx">${nom}<small>${sous}</small></span><div class="plus"><button data-pas="-1" data-f="${f}" aria-label="Moins, ${nom}">${I.moins}</button><input id="v-${f}" data-f="${f}" inputmode="${f === 'kg' ? 'decimal' : 'numeric'}" value="${fmt(v)}" aria-label="${nom}${unite}" autocomplete="off"><button data-pas="1" data-f="${f}" aria-label="Plus, ${nom}">${I.plus}</button></div></div>`;
// Hors repos : les séries sont posées sur l'anneau, charge et reps en grand dessous.
const plein = (nom, sous, f, v, unite) => `<div><label for="v-${f}">${nom}</label><input id="v-${f}" data-f="${f}" inputmode="${f === 'kg' ? 'decimal' : 'numeric'}" value="${fmt(v)}" aria-label="${nom}${unite}" autocomplete="off"><small>${sous}</small><div class="plus"><button data-pas="-1" data-f="${f}" aria-label="Moins, ${nom}">${I.moins}</button><button data-pas="1" data-f="${f}" aria-label="Plus, ${nom}">${I.plus}</button></div></div>`;
const libelle = v => 'Valider ' + (v.kg ? fmt(v.kg) + ' kg × ' + v.reps : v.reps + ' reps');
function cercle(f, n, i, coeur, etiq) {
  const pts = Array.from({ length: n }, (_, j) => {
    const a = (j + .5) / n * 2 * Math.PI, x = Math.sin(a), y = -Math.cos(a), cote = Math.abs(x) > .35, pos = `--x:${x.toFixed(4)};--y:${y.toFixed(4)}`, s = f[j];
    if (!s) return `<span class="pt etat ${j === i ? 'ici' : 'non'}" style="${pos}">${j + 1}</span>`;
    return `<button class="pt ok${correction?.i === j ? ' edit' : ''}" style="${pos}" data-a="corriger" data-i="${j}" aria-label="Corriger la série ${j + 1}, ${s.kg ? fmt(s.kg) + ' kg × ' : ''}${s.reps}">${coche(neuf && j === i - 1 ? 'pop' : '')}<span class="perf" style="--qx:${cote ? Math.sign(x) * 45 : 0}px;--qy:${(y < 0 ? -1 : 1) * (cote ? 37 : 38)}px">${s.kg && n < 5 ? fmt(s.kg) + ' × ' : ''}${s.reps}</span></button>`;
  }).join('');
  return `<div class="cercle${n % 2 ? ' impair' : ''}" role="group" aria-label="${etiq}"><div class="rond">${arcs(n, i, false)}<div class="coeur">${coeur}</div></div>${pts}</div>`;
}
function suivant(s, id) {
  const i = s.exos.findIndex(e => e.id === id);
  return [...s.exos.slice(i + 1), ...s.exos.slice(0, i)].find(e => !fini(e) && !D.draft.passe[e.id]);
}
function ecranExo() {
  const s = seance(V.sid), ex = s.exos.find(e => e.id === V.id), d = D.draft;
  const tete = nav(`Exercice ${s.exos.indexOf(ex) + 1} sur ${s.exos.length}`, `<button class="ico verre" data-a="menu-exo" aria-label="Options">${I.menu}</button>`) + `<div class="titre">${img(ex, 'g')}<div><h1>${esc(ex.nom)}</h1>${ex.note || ex.reglage ? `<p>${ex.reglage ? `<button class="repere" data-a="repere">${esc(ex.reglage)}</button>` : ''}${ex.note ? `<span>${esc(ex.note)}</span>` : ''}</p>` : ''}</div></div>`;
  const sv = suivant(s, ex.id), bSuite = sv ? `<button class="btn" data-a="exo" data-e="${sv.id}">Suivant : ${esc(sv.nom)}</button>` : '<button class="btn vert" data-a="terminer">Terminer la séance</button>';
  if (ex.cardio) {
    const f = d.cardio[ex.id];
    return tete + `<div class="anneau">${arcs(1, f != null ? 1 : 0)}<div class="coeur">${f != null ? coche(neuf ? 'pop' : '') : `<b id="min-gros">${d.min?.[ex.id] ?? ex.minutes}</b>minutes`}</div></div><p class="mot">${f != null ? f + ' min' : ''}</p>` +
      (f != null ? '<button class="btn nu" data-a="cardio-annule">Modifier</button>' : `<div class="grp">${reglette('Durée', 'En minutes', 'min', d.min?.[ex.id] ?? ex.minutes, ' en minutes')}</div>`) + bas(f != null ? bSuite : '<button class="btn" data-a="cardio">Cardio fait</button>');
  }
  const f = faits(ex.id), n = nbSeries(ex), tout = f.length >= n, i = f.length, repos = d.repos && d.repos.fin > Date.now(), v = tout && !correction ? null : valeur(ex);
  const h = perfs(ex.id), av = h.find(p => !p.leger), c = !i && !d.avis[ex.id] && conseilDe(ex);
  const iV = correction ? correction.i : i, avS = av?.sets[iV];
  const coeur = tout ? coche(neuf ? 'pop' : '') : repos ? `Repos<b class="temps" id="temps"></b>puis série ${i + 1}` : `Série<b>${i + 1}</b>sur ${n}`;
  const cells = `<div class="cells">${Array.from({ length: Math.max(n, i) }, (_, j) => f[j] ? `<button class="cell ok${correction?.i === j ? ' edit' : ''}" data-a="corriger" data-i="${j}" aria-label="Corriger la série ${j + 1}">${coche(neuf && j === i - 1 ? 'pop' : '')}${f[j].kg && n < 5 ? fmt(f[j].kg) + ' × ' : ''}${f[j].reps}</button>` : `<div class="cell"><span class="etat ${j === i ? 'ici' : 'non'}">${j + 1}</span></div>`).join('')}</div>`;
  const carte = c ? `<div class="conseil"><b>${c.titre}</b><p>${c.raison}</p><div><button class="btn" data-a="avis" data-v="1">D’accord</button><button class="btn doux" data-a="avis">Pas aujourd’hui</button></div></div>` : '';
  const regle = v ? `<div class="grp">${reglette(ex.barre != null ? 'Charge par côté' : 'Charge', (ex.barre != null ? `<span id="tout">${fmt(C.enTout(ex, v.kg))} kg en tout</span><br>` : '') + (avS ? 'Dernière fois ' + (avS.kg ? fmt(avS.kg) + ' × ' + avS.reps : avS.reps + ' reps') : ex.barre != null ? '' : 'En kg'), 'kg', v.kg, ' en kg')}${reglette('Reps', `Objectif ${fourchette(ex)}`, 'reps', v.reps, '')}</div>` : '<button class="btn nu" data-a="extra">Ajouter une série</button>';
  const barre = carte ? '' : bas(correction ? '<button class="btn doux court rouge" data-a="corr-suppr">Effacer</button><button class="btn" data-a="corr-ok">Corriger la série ' + (iV + 1) + '</button>'
    : tout ? bSuite : repos ? '<button class="btn doux court" data-a="plus15">+15 s</button><button class="btn doux" data-a="passer">Passer le repos</button>' : `<button class="btn" data-a="valider"><span id="lib">${libelle(v)}</span></button>`);
  if (!repos || tout) return tete + cercle(f, Math.max(n, i), i, coeur, tout ? 'Exercice terminé' : `Série ${i + 1} sur ${n}`) + '<p class="mot" id="mot"></p>' + (carte || (v ? (avS && ex.barre != null ? `<p class="mot">La dernière fois : <b>${avS.kg ? fmt(avS.kg) + ' × ' + avS.reps : avS.reps + ' reps'}</b></p>` : '') +
    `<div class="grp duo">${plein(ex.barre != null ? 'Kg par côté' : 'Charge, kg', ex.barre != null ? `<span id="tout">${fmt(C.enTout(ex, v.kg))} kg en tout</span>` : avS ? 'Dernière fois ' + (avS.kg ? fmt(avS.kg) + ' × ' : '') + avS.reps : '&nbsp;', 'kg', v.kg, '')}${plein('Reps', `Objectif ${fourchette(ex)}`, 'reps', v.reps, '')}</div>` : regle)) + barre;
  return tete + `<div class="anneau" role="img" aria-label="${tout ? 'Exercice terminé' : `Série ${i + 1} sur ${n}`}">${arcs(Math.max(n, i), i, repos && !tout)}<div class="coeur">${coeur}</div></div><p class="mot" id="mot"></p>` + (carte || cells + regle) + barre;
}
// Chaque quart de seconde : on ne touche qu'au temps et à l'arc, jamais au reste de l'écran.
function battre() {
  const d = D.draft; if (!d) return;
  if (d.repos && d.repos.fin - Date.now() > d.repos.total * 1000 + 2000) d.repos.fin = Date.now() + d.repos.total * 1000; // l'heure du téléphone a reculé
  if (d.repos && d.repos.fin <= Date.now()) {
    const retard = Date.now() - d.repos.fin; d.repos = null; sauver('draft');
    if (retard < 4000) sonner();
    if (V.nom === 'exo') rafraichir();
  }
  if (V.nom !== 'exo') return;
  const ex = seance(V.sid).exos.find(e => e.id === V.id), mot = $('#mot'); if (!mot || ex.cardio) return;
  const f = faits(ex.id), der = f[f.length - 1], tout = f.length >= nbSeries(ex);
  let t = '';
  if (d.repos) {
    const reste = (d.repos.fin - Date.now()) / 1000, a = $('#arc'), x = $('#temps');
    if (x) x.textContent = mmss(Math.ceil(reste));
    if (a) { const p = Math.min(1, Math.max(0, 1 - reste / d.repos.total)); a.style.opacity = p > .004 ? 1 : 0; a.setAttribute('stroke-dasharray', p + ' 1.1'); }
    t = tout ? 'Repos ' + mmss(Math.ceil(reste)) : der ? C.remarque(ex, der, perfs(ex.id).find(p => !p.leger)?.sets[f.length - 1]) || `Série ${f.length} validée.` : '';
  } else if (der && !tout) t = `Série ${f.length} validée il y a ${mmss((Date.now() - der.at) / 1000)}`;
  else if (tout) t = C.mieux({ sets: f, leger: d.leger[ex.id] }, perfs(ex.id).find(p => !p.leger)) ;
  if (mot.textContent !== t) mot.textContent = t;
}

/* ---------- pendant la séance ---------- */
const vierge = sid => ({ sid, debut: Date.now(), vu: Date.now(), repos: null, sets: {}, plan: {}, avis: {}, leger: {}, extra: {}, passe: {}, cardio: {}, min: {}, noms: {}, val: null, exo: null });
function ouvrir(sid, id, sens = 'avance') {
  if (D.draft && D.draft.sid !== sid && entame(D.draft)) {
    const a = seance(D.draft.sid);
    return choix(`${a ? esc(a.nom) : 'Une séance'} n’est pas terminée.`, [['L’enregistrer telle quelle', () => { cloturer(); ouvrir(sid, id); }], ['La supprimer', () => { D.draft = null; sauver('draft'); ouvrir(sid, id); }, 1]]);
  }
  if (!D.draft || D.draft.sid !== sid || (!entame(D.draft) && !Object.keys(D.draft.avis).length)) D.draft = vierge(sid);
  if (!entame(D.draft)) D.draft.debut = Date.now();
  const ex = seance(sid).exos.find(e => e.id === id);
  if (!ex.cardio && !D.draft.plan[id]) D.draft.plan[id] = C.plan(ex, perfs(id));
  delete D.draft.passe[id]; D.draft.exo = id; sauver('draft'); aller({ nom: 'exo', sid, id }, sens); battre();
}
function toucher() { D.draft.vu = Date.now(); sauver('draft'); }
const exoCourant = () => seance(V.sid).exos.find(e => e.id === V.id);
const nomme = ex => { (D.draft.noms ||= {})[ex.id] = ex.nom; };
const nomDe = id => D.draft?.noms?.[id] || [...D.hist.flatMap(l => l.exos), ...[...seances(), ...PROGRAMME.seances].flatMap(s => s.exos)].find(e => e.id === id)?.nom || 'Exercice';
// On enregistre ce qui a été fait, pas ce que dit le programme : un exercice retiré en pleine séance garde ses séries.
function cloturer() {
  const d = D.draft, s = seance(d.sid), exos = [], P = copie(prog()), vus = new Set();
  const noter = (id, nom, e) => {
    vus.add(id); const sets = (d.sets[id] || []).map(({ kg, reps }) => ({ kg, reps })); if (!sets.length) return;
    const av = perfs(id).filter(p => !p.leger), o = { id, nom, sets }; if (d.leger[id] && !(av[0] && C.maxKg(o) >= C.maxKg(av[0]))) o.leger = true; exos.push(o); // annoncée légère, mais soulevée comme d'habitude : elle compte
    if (!e) return; const pas = C.apprendrePas(e, o, av[0], av);
    if (pas !== e.pas) { o.cran = e.pas; P.seances.find(x => x.id === s.id).exos.find(x => x.id === id).pas = pas; D.prog = P; D.sales.prog = Date.now(); }
  };
  for (const e of s?.exos || []) { if (!e.cardio) noter(e.id, e.nom, e); else { vus.add(e.id); if (d.cardio[e.id] != null) exos.push({ id: e.id, nom: e.nom, minutes: d.cardio[e.id] }); } }
  for (const id of Object.keys(d.sets)) if (!vus.has(id)) noter(id, nomDe(id));
  for (const id of Object.keys(d.cardio)) if (!vus.has(id) && d.cardio[id] != null) exos.push({ id, nom: nomDe(id), minutes: d.cardio[id] });
  const l = { id: 'l' + Date.now().toString(36), sid: d.sid, nom: s?.nom || 'Séance', date: new Date(d.debut).toISOString(), min: C.minutes(d), exos };
  D.hist.unshift(l); D.hist.sort((a, b) => a.date < b.date ? 1 : -1); D.aEnvoyer.push(l.id); D.draft = null; sauver('draft');
  return l.id;
}

/* ---------- feuilles ---------- */
let surOK = null, options = [];
let avisFin = null, avisAnnuler = null, avisGroupe = '', avisN = 1;
// groupe : deux suppressions coup sur coup s'annulent ensemble
function avis(texte, annuler, groupe) {
  const a = $('#avis'); if (annuler && groupe && groupe === avisGroupe && !a.hidden && avisAnnuler) { const avant = avisAnnuler, moi = annuler; annuler = () => { moi(); avant(); }; texte = ++avisN + (groupe === 'f' ? ' favoris retirés' : ' suppressions'); } else avisN = 1;
  avisGroupe = groupe || ''; avisAnnuler = annuler || null; a.innerHTML = `<span>${esc(texte)}</span>${annuler ? '<button data-a="annuler">Annuler</button>' : ''}`; a.hidden = false; clearTimeout(avisFin); avisFin = setTimeout(() => a.hidden = true, annuler ? 6000 : 4000);
}
function feuille(h, menu) { const f = $('#feuille'); tFeuille = performance.now(); f.innerHTML = `<div role="dialog" aria-modal="true">${h}</div>`; const c = 'feuille ' + (menu === true ? 'menu' : menu || ''), deja = !f.hidden && f.dataset.c === c; f.dataset.c = c; f.className = c + (deja ? ' deja' : ''); f.hidden = false; }
function fermer(de) { G.sortie(typeof de === 'number' ? de : 0); $('#feuille').hidden = true; $('#feuille').innerHTML = ''; surOK = null; saisi = false; if (enRetard) setTimeout(rafraichir); else setTimeout(rattraper, 60); }
function choix(q, o) { options = o; feuille(`${q ? `<p class="q">${q}</p>` : ''}<div class="grp">${o.map(([n, , r], i) => `<button class="row act${r ? ' rouge' : ''}" data-a="opt" data-i="${i}">${n}</button>`).join('')}</div>${q ? '<button class="btn doux" data-a="fermer">Annuler</button>' : ''}`, !q); }
const champ = (id, n, v, m) => `<label class="row"><span>${n}</span><input id="${id}" value="${esc(v)}" ${m ? `inputmode="${m}"` : ''} autocomplete="off"></label>`;
function modifier(sid, id) {
  const s = seance(sid), i = s.exos.findIndex(e => e.id === id), e = i >= 0 ? s.exos[i] : { nom: '', note: '', series: 3, min: 10, max: 12, kg: [20], pas: 2.5 };
  const change = f => { const P = copie(prog()); f(P.seances.find(x => x.id === sid).exos); D.prog = P; sauver('prog'); fermer(); rafraichir(); };
  options = [['Monter', () => change(x => x.splice(i - 1, 0, x.splice(i, 1)[0]))], ['Descendre', () => change(x => x.splice(i + 1, 0, x.splice(i, 1)[0]))], ['Supprimer l’exercice', () => choix('Supprimer ' + esc(e.nom) + ' du programme ? ' + (D.draft && (faits(e.id).length || D.draft.cardio[e.id] != null) ? 'Ce que tu as fait aujourd’hui' : 'Tes séances passées') + ' reste' + (D.draft && (faits(e.id).length || D.draft.cardio[e.id] != null) ? '' : 'nt') + ' dans l’historique.', [['Supprimer', () => { if (D.draft) nomme(e); change(x => x.splice(i, 1)); }, 1]]), 1]];
  feuille(`<div class="ft"><button data-a="fermer">Annuler</button><b>${i < 0 ? 'Nouvel exercice' : 'Modifier'}</b><button data-a="enreg">OK</button></div><p class="err" id="err"></p>
    <div class="choix" aria-label="Image">${FIGURES.cles.map(k => `<button data-a="figure" data-k="${k}" aria-label="Image ${k}" aria-pressed="${k === FIGURES.cle(e)}">${img({ fig: k })}</button>`).join('')}</div>
    <div class="grp">${champ('f-nom', 'Nom', e.nom)}${champ('f-note', 'Note', e.note)}${e.cardio ? '' : champ('f-reglage', 'Réglage machine', e.reglage || '')}</div><div class="grp">${e.cardio ? champ('f-min', 'Minutes', e.minutes, 'numeric') :
    champ('f-series', 'Séries', e.series, 'numeric') + champ('f-rmin', 'Reps, minimum', e.min, 'numeric') + champ('f-rmax', 'Reps, maximum', e.max, 'numeric') + (perfs(e.id).length ? '' : champ('f-kg', 'Charge de départ, kg', fmt(e.kg[0]), 'decimal')) + champ('f-pas', 'Cran de charge, kg', fmt(e.pas), 'decimal') + champ('f-repos', 'Repos, secondes', e.repos || prog().repos, 'numeric')}</div><div class="grp">${champ('f-barre', 'Poids de la barre, kg', e.barre != null ? fmt(e.barre) : '', 'decimal')}</div><p class="pied aide">À remplir seulement si tu notes la charge par côté.</p><div hidden></div>
    ${i < 0 ? '' : `<div class="grp">${options.map(([n, , r], j) => (j === 0 && i === 0) || (j === 1 && i === s.exos.length - 1) ? '' : `<button class="row act${r ? ' rouge' : ''}" data-a="opt" data-i="${j}">${n}</button>`).join('')}</div>`}`);
  const vu = $('.choix [aria-pressed=true]'); if (vu) vu.parentNode.scrollLeft = vu.offsetLeft - 120;
  surOK = () => {
    const g = k => $('#f-' + k)?.value.trim(), ent = k => Math.round(lire(g(k)) ?? NaN), err = t => { $('#err').textContent = t; $('#feuille>div').scrollTop = 0; };
    const o = { ...e, id: e.id || 'x' + Date.now().toString(36), nom: g('nom'), note: g('note'), fig: $('.choix [aria-pressed=true]')?.dataset.k };
    if (!o.nom) return err('Donne un nom à l’exercice.');
    if (e.cardio) { o.minutes = ent('min'); if (!(o.minutes > 0)) return err('Indique une durée en minutes.'); }
    else {
      Object.assign(o, { series: ent('series'), min: ent('rmin'), max: ent('rmax'), pas: lire(g('pas')), repos: ent('repos'), reglage: g('reglage') });
      const br = lire(g('barre')); if (br == null) delete o.barre; else o.barre = br;
      if (!(o.series >= 1 && o.series <= 10)) return err('Entre 1 et 10 séries.');
      if (!(o.min >= 1 && o.max >= o.min)) return err('Le maximum de reps doit être au moins égal au minimum.'); if (o.max > 200) return err('Pas plus de 200 reps.');
      if (!(o.pas > 0)) return err('Le cran de charge doit être supérieur à 0.'); if (o.pas > 100 || o.barre > 100) return err('Pas plus de 100 kg pour le cran et pour la barre.');
      if (!(o.repos >= 10 && o.repos <= 900)) return err('Le repos doit être entre 10 et 900 secondes.');
      if ($('#f-kg')) { const k = lire(g('kg')); if (k == null) return err('Indique une charge, ou 0.'); if (k !== e.kg[0] || i < 0) o.kg = [k]; }
      // le plan du jour n'est refait que si l'objectif change ; un conseil déjà accepté est alors reproposé au lieu d'être perdu
      if (D.draft?.plan[o.id] && !faits(o.id).length && ['series', 'min', 'max', 'kg'].some(k => String(o[k]) !== String(e[k]))) { D.draft.plan[o.id] = C.plan(o, perfs(o.id)); delete D.draft.avis[o.id]; delete D.draft.leger[o.id]; D.draft.val = null; D.sales.draft = Date.now(); }
    }
    change(x => i < 0 ? x.splice(x.at(-1)?.cardio ? x.length - 1 : x.length, 0, o) : x[i] = o);
  };
}

/* ---------- son, veille ---------- */
let audio = null, verrou = null;
// Sa musique passe avant tout : sur iPhone, ouvrir le moindre son met Spotify en pause. Donc aucun son n'est préparé tant que le bip n'est pas demandé (D.bip, éteint d'office),
// et le bip se déclare « ambient » AVANT d'ouvrir le son, pour se mêler à la musique au lieu de la couper.
function reveiller() { if (D.bip !== true) return; try { if (navigator.audioSession) navigator.audioSession.type = 'ambient'; audio ||= new (window.AudioContext || window.webkitAudioContext)(); if (audio.state !== 'running') audio.resume(); } catch (e) {} }
function sonner() {
  try { navigator.vibrate?.([150, 80, 150]); } catch (e) {}
  if (!audio || D.bip !== true) return;
  try { const t = audio.currentTime; [[0, 880], [.16, 1174.7]].forEach(([q, hz]) => { const o = audio.createOscillator(), g = audio.createGain(); o.frequency.value = hz; g.gain.setValueAtTime(1e-4, t + q); g.gain.exponentialRampToValueAtTime(.35, t + q + .02); g.gain.exponentialRampToValueAtTime(1e-4, t + q + .5); o.connect(g).connect(audio.destination); o.start(t + q); o.stop(t + q + .55); }); } catch (e) {}
}
async function veille() {
  try { if (V.nom === 'exo') { if (!verrou) { verrou = await navigator.wakeLock.request('screen'); verrou.addEventListener('release', () => verrou = null); } } else if (verrou) { verrou.release(); verrou = null; } } catch (e) { verrou = null; }
}
document.addEventListener('visibilitychange', () => { if (!document.hidden) { rattraper(); battre(); veille(); envoyer(); } });
setInterval(rattraper, 20000);

/* ---------- gestes ---------- */
let dernier = -1e9;
const A = {
  onglet: b => { if (V.nom !== b.dataset.v) aller({ nom: b.dataset.v }, 'fondu', b.dataset.v === 'nutrition' ? 1 : -1); },
  accueil: () => aller({ nom: 'accueil' }, 'recule'),
  histo: () => aller({ nom: 'histo' }, 'avance'),
  an: b => { V.an = +b.dataset.an; rafraichir(); },
  mois: b => { const e = $('#mois-' + b.dataset.m); if (e) scrollTo({ top: e.getBoundingClientRect().top + scrollY - 120, behavior: matchMedia('(prefers-reduced-motion:reduce)').matches ? 'auto' : 'smooth' }); },
  log: b => aller({ nom: 'log', id: b.dataset.i, de: { an: V.an, y: scrollY } }, 'avance'),
  seance: b => aller({ nom: 'seance', sid: b.dataset.s }, 'avance'),
  retour() {
    if (V.nom === 'exo') { if (D.draft) { D.draft.exo = null; sauver('draft'); } aller({ nom: 'seance', sid: V.sid }, 'recule'); }
    else if (V.nom === 'log') { const { an, y = 0 } = V.de || {}; aller({ nom: 'histo', an }, 'recule'); scrollTo(0, y); } else if (V.nom === 'jour') aller({ nom: 'jours' }, 'recule'); else if (NUT.includes(V.nom)) aller({ nom: 'nutrition' }, 'recule'); else aller({ nom: 'accueil' }, 'recule');
  },
  commencer: b => { const s = seance(b.dataset.s); if (s.exos.length) ouvrir(s.id, s.exos[0].id); else aller({ nom: 'seance', sid: s.id, modif: true }, 'avance'); },
  reprendre() { const s = seance(D.draft.sid), e = s.exos.find(x => faits(x.id).length && !fini(x)) || s.exos.find(x => !fini(x) && !D.draft.passe[x.id]); e ? ouvrir(s.id, e.id) : aller({ nom: 'seance', sid: s.id }, 'avance'); },
  exo: b => ouvrir(V.sid, b.dataset.e),
  valider() {
    if (ilYA(dernier) < 500) return; dernier = performance.now(); // un double appui ne compte pas deux séries
    const ex = exoCourant(), d = D.draft, v = valeur(ex); nomme(ex);
    if (!entame(d)) d.debut = Math.max(d.debut, Date.now() - 10 * 6e4);
    (d.sets[ex.id] ||= []).push({ kg: v.kg, reps: v.reps, at: Date.now() }); d.val = null; d.avis[ex.id] ??= 'non';
    const r = ex.repos || prog().repos; d.repos = { fin: Date.now() + r * 1000, total: r };
    toucher(); neuf = true; rafraichir(); neuf = false; battre(); scrollTo({ top: 0, behavior: 'smooth' });
  },
  passer() { if (ilYA(dernier) < 600) return; D.draft.repos = null; dernier = performance.now(); toucher(); rafraichir(); battre(); },
  plus15() { const r = D.draft.repos; if (!r) return rafraichir(); if (ilYA(dernier) < 600) return; r.fin += 15000; r.total += 15; toucher(); battre(); },
  avis(b) {
    const ex = exoCourant(), d = D.draft, c = conseilDe(ex); d.avis[ex.id] = b.dataset.v ? 'oui' : 'non';
    if (b.dataset.v && c) { d.plan[ex.id] = d.plan[ex.id].map(s => ({ kg: Math.max(0, Math.round((s.kg + c.delta) * 100) / 100), reps: c.reps })); if (c.leger) d.leger[ex.id] = true; d.val = null; }
    toucher(); rafraichir(); battre();
  },
  corriger(b) { const i = +b.dataset.i; if (correction?.i === i) correction = null; else { const s = faits(V.id)[i]; correction = { i, v: { kg: s.kg, reps: s.reps } }; } rafraichir(); battre(); },
  'corr-ok'() { Object.assign(D.draft.sets[V.id][correction.i], correction.v); correction = null; D.draft.val = null; toucher(); rafraichir(); battre(); },
  'corr-suppr'() { D.draft.sets[V.id].splice(correction.i, 1); correction = null; D.draft.val = null; D.draft.repos = null; toucher(); rafraichir(); battre(); },
  extra() {
    const id = V.id, d = D.draft, av = d.extra[id]; d.extra[id] = faits(id).length + 1 - exoCourant().series; toucher(); rafraichir(); battre();
    avis('Une série de plus.', () => { if (D.draft !== d) return; if (av == null) delete d.extra[id]; else d.extra[id] = av; toucher(); rafraichir(); battre(); });
  },
  cardio() { const e = exoCourant(); nomme(e); D.draft.cardio[e.id] = D.draft.min[e.id] ?? e.minutes; toucher(); neuf = true; rafraichir(); neuf = false; },
  'cardio-annule'() { delete D.draft.cardio[V.id]; toucher(); rafraichir(); },
  terminer() {
    const s = seance(D.draft.sid), n = s.exos.filter(e => !fini(e) && !D.draft.passe[e.id]).length;
    const f = () => { if (!entame(D.draft)) { D.draft = null; sauver('draft'); return aller({ nom: 'accueil' }, 'recule'); } aller({ nom: 'bilan', id: cloturer() }, 'avance'); };
    n ? choix(n > 1 ? `Il reste ${n} exercices.` : 'Il reste un exercice.', [['Terminer quand même', f]]) : f();
  },
  'menu-exo'() {
    const ex = exoCourant(), s = seance(V.sid), h = perfs(ex.id);
    choix('', [...(ex.cardio ? [] : [['Dernières fois', () => feuille(`<div class="ft"><span></span><b>${esc(ex.nom)}</b><button data-a="fermer">OK</button></div>${h.length ? `<div class="grp">${h.slice(0, 12).map(p => `<div class="row"><span>${detail(p.sets)}<small>${Maj(date(p.date, { weekday: 'short', day: 'numeric', month: 'short' }))}${p.leger ? ', séance légère' : ''}</small></span></div>`).join('')}</div>` : '<p class="q">Rien encore. Tes prochaines séances apparaîtront ici.</p>'}`)]]),
      ...(ex.cardio ? [] : [[ex.reglage ? 'Changer le réglage machine' : 'Ajouter un réglage machine', () => A.repere()]]),
      ...(!ex.cardio && D.draft.extra[ex.id] > 0 && faits(ex.id).length < nbSeries(ex) ? [['Enlever la série en plus', () => { D.draft.extra[ex.id] = Math.max(0, faits(ex.id).length - ex.series); toucher(); rafraichir(); battre(); }]] : []),
      ['Modifier l’exercice', () => modifier(V.sid, ex.id)],
      ['Passer cet exercice', () => { D.draft.passe[ex.id] = true; D.draft.repos = null; toucher(); const n = suivant(s, ex.id); n ? ouvrir(s.id, n.id) : A.retour(); }]]);
  },
  'menu-seance'() {
    const s = seance(V.sid), son = D.bip === true;
    choix('', [['Modifier les exercices', () => { V.modif = true; rafraichir(); }], ['Renommer', () => { feuille(`<div class="ft"><button data-a="fermer">Annuler</button><b>Renommer</b><button data-a="enreg">OK</button></div><p class="err" id="err"></p><div class="grp">${champ('f-nom', 'Nom', s.nom)}${champ('f-zone', 'Muscles', s.zone)}</div>`); surOK = () => { const n = $('#f-nom').value.trim(); if (!n) { $('#err').textContent = 'Donne un nom à la séance.'; return; } const P = copie(prog()); Object.assign(P.seances.find(x => x.id === s.id), { nom: n, zone: $('#f-zone').value.trim() }); D.prog = P; sauver('prog'); fermer(); rafraichir(); }; }],
      [son ? 'Couper le son de fin de repos' : 'Activer le son de fin de repos', () => { D.bip = !son; garder(); if (son) { audio?.close(); audio = null; } else reveiller(); avis(son ? 'Bip coupé.' : 'Bip activé. S’il coupe ta musique, coupe-le ici.'); }],
      ...(enCours(s.id) ? [['Abandonner la séance en cours', () => choix('Les séries validées aujourd’hui seront perdues.', [['Abandonner', () => { D.draft = null; sauver('draft'); rafraichir(); }, 1]]), 1]] : [])]);
  },
  repere() {
    const ex = exoCourant(), sid = V.sid;
    feuille(`<div class="ft"><button data-a="fermer">Annuler</button><b>Réglage machine</b><button data-a="enreg">OK</button></div><div class="grp">${champ('f-rep', 'Repère', ex.reglage || '')}</div><p class="pied aide">Par exemple « Siège 4 ». Il s’affiche à chaque fois que tu ouvres cet exercice.</p>`);
    surOK = () => { const v = $('#f-rep').value.trim(), P = copie(prog()); P.seances.find(s => s.id === sid).exos.find(e => e.id === ex.id).reglage = v; D.prog = P; sauver('prog'); fermer(); rafraichir(); battre(); };
  },
  figure(b) { b.parentNode.querySelectorAll('button').forEach(x => x.setAttribute('aria-pressed', x === b)); },
  modif: b => modifier(V.sid, b.dataset.e), ajout: () => modifier(V.sid, null), 'modif-fin'() { V.modif = false; rafraichir(); },
  // Corriger une séance passée : changer d'exercice, de charge ou de reps, en retirer ou en ajouter un.
  'log-exo'(b) {
    let l = D.hist.find(x => x.id === V.id); const i = b.dataset.i == null ? -1 : +b.dataset.i, e = l.exos[i], card = !!e && !e.sets, tous = seances().flatMap(s => s.exos).filter(x => !!x.cardio === card);
    if (e && !tous.some(x => x.id === e.id)) tous.unshift(e);
    const serie = (s, j) => `<div class="row sr"><span>Série ${j + 1}</span><input class="l-k" inputmode="decimal" value="${s ? fmt(s.kg) : ''}" aria-label="Série ${j + 1}, kg" autocomplete="off"><i>kg ×</i><input class="l-r" inputmode="numeric" value="${s ? s.reps : ''}" aria-label="Série ${j + 1}, reps" autocomplete="off"></div>`;
    feuille(`<div class="ft"><button data-a="fermer">Annuler</button><b>${e ? 'Corriger' : 'Ajouter'}</b><button data-a="enreg">OK</button></div><p class="err" id="err"></p>
      <div class="grp"><label class="row"><span>Exercice</span><select id="l-ex">${tous.map(x => `<option value="${esc(x.id)}"${x.id === e?.id ? ' selected' : ''}>${esc(x.nom)}${x.note && !x.cardio && x.nom.startsWith('Élév') ? ', ' + esc(x.note.toLowerCase()) : ''}</option>`).join('')}</select></label></div>
      ${card ? `<div class="grp">${champ('l-min', 'Minutes', e.minutes, 'numeric')}</div>` : `<div class="grp" id="l-sr">${(e?.sets || [null, null, null]).map(serie).join('')}</div><div class="grp"><button class="row act bleu" data-a="log-serie">Ajouter une série</button></div><p class="pied aide">Laisse les reps vides pour enlever une série.</p>`}
      ${e ? '<div class="grp"><button class="row act rouge" data-a="log-oter">Retirer de cette séance</button></div>' : ''}`, 'haut');
    A['log-serie'] = () => { const z = $('#l-sr'), k = z.querySelectorAll('.l-k'); z.insertAdjacentHTML('beforeend', serie(null, k.length)); if (k.length) z.lastElementChild.querySelector('.l-k').value = k[k.length - 1].value; };
    const fini = () => { if (!D.aEnvoyer.includes(l.id)) D.aEnvoyer.push(l.id); sauver(); fermer(); rafraichir(); };
    A['log-oter'] = () => { l = D.hist.find(x => x.id === l.id) || l; if (l.exos.length === 1) return void ($('#err').textContent = 'C’est le seul exercice : supprime plutôt la séance.'); l.exos.splice(i, 1); fini(); avis(`${e.nom} : retiré`, () => { l.exos.splice(i, 0, e); fini(); }, 's'); };
    surOK = () => {
      l = D.hist.find(x => x.id === l.id) || l; const id = $('#l-ex').value, m = tous.find(x => x.id === id), dit = t => void ($('#err').textContent = t), o = { id, nom: m.nom }; if (e?.leger) o.leger = true;
      if (l.exos.some((x, j) => j !== i && x.id === id)) return dit(m.nom + ' est déjà dans cette séance.');
      if (card) { o.minutes = Math.round(lire($('#l-min').value) || 0); if (!(o.minutes > 0 && o.minutes <= 300)) return dit('Indique une durée en minutes.'); }
      else {
        const k = [...document.querySelectorAll('.l-k')], r = [...document.querySelectorAll('.l-r')]; o.sets = [];
        for (let j = 0; j < r.length; j++) { if (!r[j].value.trim()) continue; const reps = lire(r[j].value), kg = k[j].value.trim() ? lire(k[j].value) : 0; if (reps == null || reps > 200 || kg == null || kg > 999) return dit('La série ' + (j + 1) + ' n’est pas valable.'); o.sets.push({ kg, reps: Math.round(reps) }); }
        if (!o.sets.length) return dit('Indique au moins une série.');
      }
      // la charge corrigée avait changé le cran de la machine : on refait le calcul à partir d'avant
      const av = D.hist.filter(x => x.date < l.date).flatMap(x => x.exos.filter(y => y.id === id && y.sets?.length && !y.leger));
      if (o.leger && av[0] && C.maxKg(o) >= C.maxKg(av[0])) delete o.leger; // corrigée à une charge normale : elle compte
      if (e?.cran && o.sets && id === e.id) {
        const P = copie(prog()), ex = P.seances.flatMap(s => s.exos).find(x => x.id === id);
        if (ex && av[0] && Math.abs(C.apprendrePas({ ...ex, pas: e.cran }, e, av[0], av) - ex.pas) < .01) { const pas = C.apprendrePas({ ...ex, pas: e.cran }, o, av[0], av); if (pas !== e.cran) o.cran = e.cran; ex.pas = pas; D.prog = P; D.sales.prog = Date.now(); }
      }
      if (i < 0) { const c = l.exos.findIndex(x => !x.sets); l.exos.splice(c < 0 ? l.exos.length : c, 0, o); } else l.exos[i] = o; fini();
    };
  },
  'suppr-log'() {
    const id = V.id, l = D.hist.find(x => x.id === id), { an, y = 0 } = V.de || {};
    choix('Supprimer cette séance du bilan ?', [['Supprimer', () => {
      D.hist = D.hist.filter(x => x.id !== id); D.aEnvoyer = D.aEnvoyer.filter(x => x !== id); D.aEffacer.push(id); sauver(); aller({ nom: 'histo', an }, 'recule'); scrollTo(0, y);
      avis('Séance supprimée', () => { if (!D.hist.some(x => x.id === id)) D.hist = [...D.hist, l].sort((a, b) => a.date < b.date ? 1 : -1); D.aEffacer = D.aEffacer.filter(x => x !== id); D.aEnvoyer.push(id); sauver(); rafraichir(); }, 's');
    }, 1]]);
  },
  sauvegarde() {
    const ec = entame(D.draft) ? D.draft : null, t = JSON.stringify({ serie: 1, v: 2, prog: prog(), hist: D.hist, nut: { ...D.nut, jours: D.jours }, bip: D.bip === true, ...(ec ? { draft: ec } : {}) }), f = new File([t], 'serie-' + new Date().toLocaleDateString('sv') + '.json', { type: 'application/json' });
    let partage = false; try { partage = !!navigator.canShare?.({ files: [f] }); } catch (e) {}
    const fait = m => { D.sauve = Date.now(); garder(); fermer(); rafraichir(); avis(m); };
    options = [['', async () => { try { await navigator.share({ files: [f] }); fait('Sauvegarde envoyée.'); } catch (e) { if (e.name !== 'AbortError') $('#err').textContent = 'Le partage n’a pas marché. Copie le texte à la place.'; } }],
      ['', async () => { try { await navigator.clipboard.writeText(t); fait('Copiée. Colle-la dans une note pour la garder.'); } catch (e) { $('#err').textContent = 'Touche le texte ci-dessous, puis choisis Copier.'; const z = $('#f-sauv'); z.hidden = false; z.value = t; z.addEventListener('focus', () => z.select()); } }]];
    feuille(`<div class="ft"><button data-a="fermer">Annuler</button><b>Sauvegarde</b><span></span></div><p class="err" id="err"></p><p class="q">Tout est dedans : séances${ec ? ' (celle en cours aussi)' : ''}, programme, aliments, repas et journal.${D.sauve ? ' La dernière date du ' + date(D.sauve, { day: 'numeric', month: 'long' }) + '.' : ''}</p>
      <div class="grp">${partage ? '<button class="row act bleu" data-a="opt-reste" data-i="0">Enregistrer un fichier</button>' : ''}<button class="row act bleu" data-a="opt-reste" data-i="1">Copier en texte</button><button class="row act bleu" data-a="restaurer">Restaurer une sauvegarde</button></div><textarea id="f-sauv" readonly hidden></textarea>`);
  },
  'opt-reste': b => options[+b.dataset.i][1](),
  // une copie bien plus fournie que ce qu'il y a à l'écran est restée sur le téléphone : on peut la reprendre, elle s'ajoute
  'reprendre-copie'() {
    // ce qui est à l'écran l'emporte ; la copie ne fait que compléter
    const c = reparer(lireCle(CLE + '.avant')).d, { jours, ...f } = Nutri.fusion({ ...(c.nut || { foods: [], repas: [], ordre: [] }), jours: c.jours }, { ...D.nut, jours: D.jours }); for (const k in D.jours) jours[k].obj = D.jours[k].obj;
    if (c.nut && JSON.stringify(D.nut.obj) === JSON.stringify(Nutri.DEPART.obj)) f.obj = c.nut.obj;
    D.hist = [...D.hist, ...c.hist.filter(l => !D.hist.some(x => x.id === l.id))].sort((a, b) => a.date < b.date ? 1 : -1); D.nut = f; D.jours = jours; D.prog ||= c.prog; if (garder()) try { localStorage.removeItem(CLE + '.avant'); } catch (e) {} V.an = 0; fermer(); rafraichir(); avis('Copie reprise.');
  },
  restaurer() {
    let c = null; try { c = reparer(lireCle(CLE + '.avant') || {}).d; } catch (e) {} if (!c || poids(c) <= poids(D)) c = null;
    feuille(`<div class="ft"><button data-a="fermer">Annuler</button><b>Restaurer</b><button data-a="enreg">OK</button></div><p class="err" id="err"></p><p class="q">Choisis ton fichier ou colle ton texte. Séances et repas notés sont ajoutés ; programme, aliments et objectifs sont remplacés.</p>
      <div class="grp"><label class="row act bleu"><span>Choisir un fichier</span><input type="file" id="f-fich" accept=".json,application/json,text/plain" class="cache"></label></div><textarea id="f-rest" aria-label="Sauvegarde" placeholder="Ou colle le texte ici" autocomplete="off" autocapitalize="off" spellcheck="false"></textarea>${c ? `<div class="grp"><button class="row act bleu" data-a="reprendre-copie">Reprendre la copie restée sur le téléphone (${c.hist.length} ${c.hist.length > 1 ? 'séances' : 'séance'})</button></div>` : ''}`, 'haut');
    $('#f-fich').addEventListener('change', async e => { const f = e.target.files[0]; if (f) { $('#f-rest').value = await f.text(); surOK?.(); } });
    surOK = () => {
      const t = $('#f-rest').value.trim(), r = C.lireSauvegarde(t); if (!r) return void ($('#err').textContent = 'Ce n’est pas une sauvegarde de Série, ou elle est incomplète.');
      const inconnues = r.hist.filter(l => !D.hist.some(x => x.id === l.id)), neuves = r.v >= 2 ? inconnues : inconnues.filter(l => !(Date.parse(l.date) < ESSAIS)), n = Nutri.lire(JSON.parse(t).nut), nb = (k, s) => k + ' ' + (k > 1 ? s + 's' : s);
      D.hist = [...D.hist, ...neuves].sort((a, b) => a.date < b.date ? 1 : -1); D.aEnvoyer.push(...neuves.map(l => l.id));
      if (r.prog) { if (r.prog.v < 2) D.vProg = 1; D.prog = r.prog; if (!entame(D.draft)) D.draft = null; D.sales.prog = Date.now(); }
      if (r.bip) D.bip = true;
      if (r.draft && !entame(D.draft) && entame(r.draft) && !D.hist.some(l => l.date === new Date(r.draft.debut).toISOString())) { D.draft = { ...vierge(r.draft.sid), ...r.draft }; D.sales.draft = Date.now(); } // la séance en cours revient aussi, sauf si elle a été finie depuis
      if (n) { const { jours, ...f } = Nutri.fusion({ ...D.nut, jours: D.jours }, n); D.nut = f; D.jours = jours; }
      majProgramme(); V.an = 0; sauver(); fermer(); rafraichir(); // le bilan se rouvre sur l'année qui a des séances
      avis(['Sauvegarde restaurée', neuves.length ? nb(neuves.length, 'séance') + (neuves.length > 1 ? ' ajoutées' : ' ajoutée') : 'séances déjà là', inconnues.length > neuves.length && nb(inconnues.length - neuves.length, 'essai') + ' d’avant le 28 décembre 2026 laissé' + (inconnues.length - neuves.length > 1 ? 's' : ''), r.perdues && nb(r.perdues, 'illisible')].filter(Boolean).join(', ') + '.');
    };
  },
  annuler() { const f = avisAnnuler; avisAnnuler = null; $('#avis').hidden = true; f?.(); },
  opt: b => { const f = options[+b.dataset.i][1]; fermer(); f(); }, fermer: () => fermer(), enreg: () => surOK?.()
};
document.addEventListener('click', e => {
  reveiller(); const doigt = e.isTrusted && e.detail > 0;
  if (e.target.id === 'feuille') { // à côté de la feuille : elle se ferme, sauf si on y a écrit quelque chose
    if (doigt && ilYA(tFeuille) < 400) return; if (!saisi) return fermer(); const a = document.activeElement; if (a?.closest?.('#feuille') && a.matches('input,textarea')) return a.blur(); return avis('Touche Annuler ou OK pour fermer.');
  }
  const b = e.target.closest('[data-a]'); if (!b || doigt && tropTot(b)) return;
  if (document.activeElement?.closest?.('main')) fermeClavier(); // le clavier encore ouvert empêcherait l'écran de suivre
  if (/^(r-prendre|r-oter|n-seg|figure|log-serie)$/.test(b.dataset.a)) saisi = true; A[b.dataset.a](b); if (LISTE.test(b.dataset.a)) { tListe = performance.now(); iListe = b.dataset.i; }
});
document.addEventListener('input', e => { if (e.target.closest?.('#feuille') && e.target.id !== 'n-rech') saisi = true; });
document.addEventListener('keydown', e => { if (e.key === 'Escape') fermer(); if (e.key === 'Enter' && e.target.tagName === 'INPUT') { e.target.blur(); if (surOK) surOK(); } });

// Plus et moins : un appui = un cran, appui long = défilement.
function poser(f, v) {
  const d = D.draft, ex = exoCourant();
  if (f === 'min') { d.min[ex.id] = Math.min(300, Math.max(1, Math.round(v))); $('#min-gros').textContent = d.min[ex.id]; sauver('draft'); return d.min[ex.id]; }
  const o = valeur(ex); o[f] = f === 'reps' ? Math.min(200, Math.max(0, Math.round(v))) : Math.min(999, Math.max(0, Math.round(v * 100) / 100));
  if ($('#tout')) $('#tout').textContent = fmt(C.enTout(ex, o.kg)) + ' kg en tout';
  if ($('#lib')) $('#lib').textContent = libelle(o);
  sauver('draft'); return o[f];
}
document.addEventListener('pointerdown', e => { const b = e.target.closest('.btn,.ico'); if (b) { const r = b.getBoundingClientRect(); b.style.setProperty('--x', e.clientX - r.left + 'px'); b.style.setProperty('--y', e.clientY - r.top + 'px'); } }); // la lueur part du doigt
let rep = null;
function cran(b) { const f = b.dataset.f, ex = exoCourant(), i = $('#v-' + f); i.value = fmt(poser(f, (lire(i.value) ?? 0) + b.dataset.pas * (f === 'kg' ? ex.pas : 1))); }
const stop = () => { clearTimeout(rep); rep = null; };
document.addEventListener('pointerdown', e => { const b = e.target.closest('[data-pas]'); if (!b || e.button || ilYA(tEcran) < 300) return; document.activeElement?.blur?.(); cran(b); const t = () => { cran(b); rep = setTimeout(t, 110); }; stop(); rep = setTimeout(t, 450); });
['pointerup', 'pointercancel', 'scroll', 'blur'].forEach(n => addEventListener(n, stop, true));
document.addEventListener('contextmenu', e => { if (e.target.closest('[data-pas]')) e.preventDefault(); });
document.addEventListener('click', e => { const b = e.target.closest('[data-pas]'); if (b && !e.detail) cran(b); }); // clavier
document.addEventListener('focusin', e => { if (e.target.matches('main input')) setTimeout(() => e.target.select(), 0); });
document.addEventListener('input', e => { const f = e.target.dataset?.f, v = lire(e.target.value); if (f && v != null) poser(f, v); });
document.addEventListener('focusout', e => { if (enRetard) setTimeout(() => { if (enRetard) { rafraichir(); battre(); } }, 350); const f = e.target.dataset?.f; // le repos a pu finir pendant la frappe
  if (f && e.target.isConnected && D.draft && V.nom === 'exo') { const ex = exoCourant(); e.target.value = fmt(f === 'min' ? D.draft.min[ex.id] ?? ex.minutes : valeur(ex)[f]); } });

/* ---------- nutrition ---------- */
const NUT = ['nutrition', 'jour', 'jours', 'liste'];
const NV = NutritionVues({ D, $, esc, lire, I, nav, bas, feuille, fermer, choix, champ, aller, rafraichir, garder, coche, avis, date, Maj, ilYA, V: () => V, A: () => A, surOK: f => surOK = f });
Object.assign(VUES, NV.VUES); Object.assign(A, NV.A);
// Le clavier de l'iPhone recouvre le bas de l'écran : les feuilles s'arrêtent au-dessus.
if (window.visualViewport) { const v = visualViewport, m = () => document.documentElement.style.setProperty('--clavier', Math.max(0, Math.round(innerHeight - v.height)) + 'px'); v.addEventListener('resize', m); m(); }

const G = Gestes({ $, A, fermer, retenir: () => { if (!saisi) return false; if (/^(INPUT|TEXTAREA)$/.test(document.activeElement?.tagName)) document.activeElement.blur(); avis('Touche Annuler ou OK pour fermer.'); return true; }, allerOnglet: i => A.onglet({ dataset: { v: i ? 'nutrition' : 'accueil' } }),
  retablir() { const v = V, e = D.draft?.exo; return () => { V = v; if (D.draft && e) { D.draft.exo = e; sauver('draft'); } rafraichir(); tBas = -1e9; battre(); veille(); }; } }); // retour annulé : c'est le même écran, ses boutons répondent tout de suite

/* ---------- départ : si une séance est en cours, on rouvre pile au bon endroit ---------- */
majProgramme();
const d0 = D.draft;
if (d0 && d0.exo && Date.now() - d0.vu < 3 * HEURE && seance(d0.sid)?.exos.some(e => e.id === d0.exo)) V = { nom: 'exo', sid: d0.sid, id: d0.exo };
// Si rien ne s'affiche malgré tout, on ne laisse jamais un écran vide : de quoi copier les données et repartir.
function depart() {
  const essais = [() => { }, () => { V = { nom: 'accueil' }; }]; for (const f of essais) try { f(); rafraichir(); return true; } catch (e) { console.error(e); }
  let brut = '', copie = ''; try { brut = localStorage.getItem(CLE) || ''; copie = localStorage.getItem(CLE + '.secours') || ''; } catch (e) {}
  $('#vue').innerHTML = `<div class="tete"><h1>Oups</h1></div><p class="rien">Série n’arrive pas à afficher tes données. Elles sont toujours sur ton téléphone : copie-les d’abord.</p><div class="grp"><button class="row act bleu" id="u-copie">Copier mes données</button>${copie ? '<button class="row act bleu" id="u-hier">Reprendre la dernière copie</button>' : ''}<button class="row act bleu" id="u-encore">Réessayer</button></div><textarea id="u-texte" readonly hidden></textarea>`;
  $('#u-copie').onclick = async () => { try { await navigator.clipboard.writeText(brut); avis('Copiées. Colle-les dans une note.'); } catch (e) { const z = $('#u-texte'); z.hidden = false; z.value = brut; z.select(); } };
  $('#u-encore').onclick = () => location.reload(); if (copie) $('#u-hier').onclick = () => { try { localStorage.setItem(CLE + '.abime', brut); localStorage.setItem(CLE, copie); } catch (e) {} location.reload(); };
  return false;
}
arrive($('#vue')); if (depart()) { battre(); setInterval(battre, 250); brancher(); Lumiere.demarrer(); if (message) setTimeout(() => avis(message), 900); }
}
