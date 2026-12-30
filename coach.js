// Le coach : des fonctions pures, sans écran ni stockage, pour pouvoir les tester (node test.js).
// Une performance = { date, sets: [{ kg, reps }], leger? }. Les listes vont de la plus récente à la plus ancienne.
const Coach = (() => {
  const JOUR = 864e5;
  const fmt = n => String(Math.round(n * 100) / 100).replace('.', ',');
  const maxKg = p => Math.max(...p.sets.map(s => s.kg));
  const total = p => p.sets.reduce((a, s) => a + s.reps, 0);
  const suite = p => p.sets.map(s => s.reps).join(', ');
  const kgPrevu = (ex, i) => ex.kg.length ? ex.kg[Math.min(i, ex.kg.length - 1)] : 0;
  const enTout = (ex, kg) => ex.barre != null ? 2 * kg + ex.barre : kg;
  const normales = h => h.filter(p => !p.leger);

  // Quand le saut de charge est gros (3 kg vers 4 kg), il faut de la marge au-dessus de la fourchette avant de monter.
  function seuil(ex, kg) {
    if (!kg) return ex.max;
    const saut = ex.barre != null ? 2 * ex.pas / enTout(ex, kg) : ex.pas / kg;
    return ex.max + (saut > .2 ? 4 : saut > .11 ? 2 : 0);
  }

  // Durée d'une séance en minutes, à 5 près : la moyenne des 3 dernières vraies, sinon une estimation (45 s par série, repos, 90 s pour changer de machine).
  function duree(s, repos, hist) {
    const v = hist.filter(l => l.sid === s.id && l.min >= 20).slice(0, 3).map(l => l.min);
    const m = v.length ? v.reduce((a, b) => a + b, 0) / v.length : s.exos.reduce((a, e) => a + (e.cardio ? e.minutes : e.series * (45 + (e.repos || repos)) / 60) + 1.5, 0);
    return Math.max(5, Math.round(m / 5) * 5);
  }

  // Ce qu'il faut faire aujourd'hui, série par série, d'après la dernière fois.
  function plan(ex, h) {
    const d = normales(h)[0];
    return Array.from({ length: ex.series }, (_, i) => {
      if (d) { const s = d.sets[Math.min(i, d.sets.length - 1)]; return { kg: s.kg, reps: s.reps }; }
      return { kg: kgPrevu(ex, i), reps: ex.ref && ex.ref[i] || ex.min };
    });
  }

  // La proposition du coach avant de commencer un exercice, ou null.
  function conseil(ex, hist, now) {
    if (ex.cardio || !hist.length) return null;
    const h = normales(hist), a = h[0], b = h[1];
    if (!a) return null;
    const kg = maxKg(a), pas = ex.pas || 2.5;
    const jours = Math.floor((now - new Date(hist[0].date)) / JOUR);
    const allege = f => Math.max(0, Math.min(kg - pas, Math.round(kg * f / pas) * pas));

    if (jours >= 21 && kg > pas) {
      const v = allege(.9);
      return { type: 'reprise', kg: v, delta: v - kg, reps: ex.min, leger: true, titre: 'Reprends à ' + fmt(v) + ' kg',
        raison: 'Ça fait ' + Math.floor(jours / 7) + ' semaines. Juste aujourd’hui, puis tu retrouves tes ' + fmt(kg) + ' kg.' };
    }
    const cap = seuil(ex, kg);
    const plein = (p, n) => p.sets.length >= ex.series && p.sets.every(s => s.reps >= n);
    const pareil = p => p && maxKg(p) === kg;
    if (plein(a, cap + 2) || (plein(a, cap) && pareil(b) && plein(b, cap))) {
      const v = kg + pas;
      return { type: 'monte', kg: v, delta: pas, reps: ex.min, titre: 'Passe à ' + fmt(v) + ' kg' + (ex.barre != null ? ' par côté' : ''),
        raison: (plein(a, cap + 2) ? suite(a) + ' la dernière fois : c’est devenu facile.' : 'Tu tiens ' + cap + ' reps partout, deux séances de suite.') +
          ' Vise ' + ex.min + ' reps pour commencer.' };
    }
    const rate = p => p.sets.filter(s => s.reps < ex.min).length * 2 > p.sets.length;
    if (kg > pas && rate(a) && pareil(b) && rate(b)) {
      return { type: 'baisse', kg: kg - pas, delta: -pas, reps: ex.min, titre: 'Redescends à ' + fmt(kg - pas) + ' kg',
        raison: 'Deux séances sous ' + ex.min + ' reps. Un peu moins lourd, et tu remontes proprement.' };
    }
    if (!hist[0].leger && kg > pas && h.length >= 5 && h.slice(0, 5).every(pareil) && !plein(a, cap) &&
        Math.max(...h.slice(0, 3).map(total)) <= Math.max(...h.slice(3, 5).map(total))) {
      const v = allege(.9);
      return { type: 'pause', kg: v, delta: v - kg, reps: ex.max, leger: true, titre: 'Séance légère à ' + fmt(v) + ' kg',
        raison: 'Tu bloques depuis 5 séances. Souffle une fois, puis reviens à ' + fmt(kg) + ' kg.' };
    }
    return null;
  }

  // Une séance de plus au même niveau et le coach fera monter la charge.
  function presque(ex, hist) {
    const a = hist[0];
    return !!a && !a.leger && a.sets.length >= ex.series && a.sets.every(s => s.reps >= seuil(ex, maxKg(a)));
  }

  // Une remarque courte juste après une série, ou ''.
  function remarque(ex, serie, avant) {
    const { kg, reps } = serie, pas = ex.pas || 2.5;
    if (reps >= ex.max + 3) return kg ? 'Trop facile. Tente ' + fmt(kg + pas) + ' kg.' : 'Facile. Ajoute un peu de charge.';
    if (reps < ex.min) return kg > pas ? 'Sous ' + ex.min + ' reps. Repose-toi plus, ou passe à ' + fmt(kg - pas) + ' kg.' : 'Repose-toi un peu plus.';
    if (avant && avant.kg === kg && reps > avant.reps) return '+' + (reps - avant.reps) + ' sur la dernière fois.';
    if (avant && kg > avant.kg) return 'Plus lourd que la dernière fois.';
    return '';
  }

  // Est-ce mieux que la dernière fois ? Renvoie un texte court, ou ''.
  function mieux(p, avant) {
    if (!avant || p.leger) return '';
    const k = maxKg(p) - maxKg(avant), r = total(p) - total(avant);
    if (k > 0) return '+' + fmt(k) + ' kg';
    if (k === 0 && r > 0 && p.sets.length <= avant.sets.length) return '+' + r + (r > 1 ? ' reps' : ' rep');
    return '';
  }

  // Quand tu montes d'un cran différent de celui proposé, l'app retient celui de ta machine.
  function apprendrePas(ex, p, avant) {
    if (!avant || p.leger) return ex.pas;
    const d = Math.round((maxKg(p) - maxKg(avant)) * 100) / 100;
    return d > 0 && d <= Math.max(5, maxKg(avant) * .1) ? d : ex.pas;
  }
  // Le bilan d'une année : une simple lecture de l'historique, qui n'est jamais modifié ni recopié.
  const cleJour = d => d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
  function bilanAn(hist, an) {
    const l = hist.map(x => ({ x, d: new Date(x.date) })).filter(o => o.d.getFullYear() === an).sort((a, b) => b.d - a.d), jours = {}, par = {}, mois = [];
    let min = 0, series = 0;
    for (const { x, d } of l) {
      min += x.min || 0; series += x.exos.reduce((a, e) => a + (e.sets?.length || 0), 0); const k = cleJour(d); jours[k] = (jours[k] || 0) + 1; par[x.sid] = (par[x.sid] || 0) + 1;
      if (mois.at(-1)?.m !== d.getMonth()) mois.push({ m: d.getMonth(), l: [] }); mois.at(-1).l.push(x);
    }
    return { n: l.length, min, series, jours, par, mois };
  }
  // Les années à proposer : de la première séance à aujourd'hui, et dès décembre celle qui arrive.
  function annees(hist, t) {
    const d = new Date(t), y = d.getFullYear(), fin = d.getMonth() === 11 ? y + 1 : y, deb = hist.reduce((a, x) => Math.min(a, new Date(x.date).getFullYear() || a), y);
    return Array.from({ length: Math.max(1, fin - deb + 1) }, (_, i) => deb + i);
  }

  // Nouveau programme sur un téléphone qui a déjà le sien : exercices, ordre et objectifs viennent du nouveau, les réglages personnels restent.
  function majProgramme(ancien, neuf) {
    if (!ancien || (ancien.v || 1) >= neuf.v) return ancien;
    const vieux = new Map(ancien.seances.flatMap(s => s.exos).map(e => [e.id, e]));
    return { ...JSON.parse(JSON.stringify(neuf)), repos: ancien.repos, son: ancien.son, seances: neuf.seances.map(s => ({ ...s, exos: s.exos.map(e => {
      const a = vieux.get(e.id), o = JSON.parse(JSON.stringify(e)); if (!a) return o;
      if (a.note) o.note = a.note;
      for (const k of ['reglage', 'repos', 'fig']) if (a[k]) o[k] = a[k];
      if (!e.cardio) { if (a.pas > 0) o.pas = a.pas; if (a.barre != null) o.barre = a.barre; else delete o.barre; }
      return o;
    }) })) };
  }

  // Une sauvegarde collée est du texte venu d'ailleurs : on ne garde que les champs connus, au bon type. Rend { prog, hist } ou null.
  function lireSauvegarde(texte) {
    let j; try { j = JSON.parse(texte); } catch (e) { return null; }
    if (!j || j.serie !== 1 || !Array.isArray(j.hist)) return null;
    const id = v => typeof v === 'string' && /^[\w-]{1,40}$/.test(v), txt = v => typeof v === 'string' ? v.slice(0, 200) : '';
    const nb = (v, max) => typeof v === 'number' && v >= 0 && v <= max, liste = v => Array.isArray(v) ? v.filter(x => x && typeof x === 'object') : [];
    const hist = liste(j.hist).filter(l => id(l.id) && id(l.sid) && !isNaN(new Date(l.date))).map(l => ({
      id: l.id, sid: l.sid, nom: txt(l.nom) || 'Séance', date: new Date(l.date).toISOString(), min: nb(l.min, 1440) ? l.min : 1,
      exos: liste(l.exos).filter(e => id(e.id)).map(e => {
        const o = { id: e.id, nom: txt(e.nom) }, sets = liste(e.sets).filter(s => nb(s.kg, 999) && nb(s.reps, 200)).map(s => ({ kg: s.kg, reps: s.reps }));
        if (sets.length) o.sets = sets; else if (nb(e.minutes, 300)) o.minutes = e.minutes; else return null;
        if (e.leger === true) o.leger = true; return o;
      }).filter(Boolean) })).filter(l => l.exos.length);
    const p = j.prog, seances = liste(p?.seances).filter(s => id(s.id)).map(s => ({ id: s.id, nom: txt(s.nom) || 'Séance', zone: txt(s.zone), exos: liste(s.exos).filter(e => id(e.id) && txt(e.nom)).map(e => {
      const o = { id: e.id, nom: txt(e.nom), note: txt(e.note) }; if (id(e.fig)) o.fig = e.fig; if (e.reglage) o.reglage = txt(e.reglage);
      if (e.cardio) return Object.assign(o, { cardio: true, minutes: nb(e.minutes, 300) ? e.minutes : 10 });
      if (!nb(e.series, 10) || !e.series || !nb(e.min, 200) || !nb(e.max, 200) || e.max < e.min || !nb(e.pas, 100) || !e.pas) return null;
      const kg = Array.isArray(e.kg) ? e.kg.filter(k => nb(k, 999)) : [];
      Object.assign(o, { series: Math.round(e.series), min: e.min, max: e.max, kg: kg.length ? kg : [0], pas: e.pas });
      if (nb(e.barre, 100)) o.barre = e.barre; if (nb(e.repos, 900) && e.repos >= 10) o.repos = e.repos; if (Array.isArray(e.ref)) o.ref = e.ref.filter(r => nb(r, 200)); return o;
    }).filter(Boolean) }));
    return { hist, prog: seances.length ? { v: nb(p.v, 1000) ? p.v : 1, repos: nb(p.repos, 900) && p.repos >= 10 ? p.repos : 90, son: p.son !== false, debut: id(p.debut) ? p.debut : seances[0].id, seances } : null };
  }

  return { bilanAn, annees, cleJour, majProgramme, lireSauvegarde, fmt, enTout, maxKg, total, suite, seuil, duree, plan, conseil, presque, remarque, mieux, apprendrePas };
})();
if (typeof module !== 'undefined') module.exports = Coach;
