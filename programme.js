// Programme de départ, utilisé tant qu’aucun programme n’est enregistré.
// series, min, max : l'objectif. kg : une charge par série (la dernière vaut pour les suivantes). pas : saut de charge habituel.
// barre : présent quand la charge se compte par côté ; c'est le poids de la barre. reglage : repère de la machine (siège, banc, poulie).
// ref : dernières répétitions connues. v : à augmenter quand le programme change, pour que les téléphones déjà installés le reçoivent.
const PROGRAMME = {
  v: 2, repos: 90, son: true, debut: 's1',
  seances: [
    { id: 's1', nom: 'Séance 1', zone: 'Pecs et dos', exos: [
      { id: 'bench', nom: 'Développé couché', note: 'Barre longue', series: 4, min: 6, max: 10, kg: [15], pas: 1.25, barre: 20, ref: [8, 7, 8, 5] },
      { id: 'latpull', nom: 'Tirage poulie', note: 'Barre devant la poitrine', series: 4, min: 8, max: 12, kg: [54], pas: 2.5 },
      { id: 'incline', nom: 'Développé incliné', note: 'Haltères', reglage: 'Banc 2', series: 3, min: 10, max: 12, kg: [18], pas: 2 },
      { id: 'row', nom: 'Rowing assis', note: 'Machine', series: 3, min: 10, max: 12, kg: [59, 59, 55], pas: 2.5 },
      { id: 'lathalt', nom: 'Élévations latérales', note: 'Haltères', series: 4, min: 15, max: 20, kg: [6], pas: 1 },
      { id: 'abdos', nom: 'Abdos', note: '', reglage: 'Siège 4', series: 3, min: 12, max: 15, kg: [54, 54, 50], pas: 2.5 },
      { id: 'c1', cardio: true, nom: 'Cardio', note: '10 min, puis 5 min de course à 9 km/h', minutes: 15 }
    ] },
    { id: 's2', nom: 'Séance 2', zone: 'Jambes', exos: [
      { id: 'press', nom: 'Presse à cuisses', note: '', series: 4, min: 10, max: 12, kg: [17], pas: 2.5 },
      { id: 'legcurl', nom: 'Leg curl', note: 'Jambes inversées', series: 4, min: 10, max: 10, kg: [44], pas: 2.5 },
      { id: 'adduct', nom: 'Adducteurs', note: 'Machine', series: 3, min: 15, max: 20, kg: [45], pas: 2.5 },
      { id: 'legext', nom: 'Leg extension', note: '', series: 3, min: 12, max: 15, kg: [47], pas: 2.5 },
      { id: 'thrust', nom: 'Hip thrust', note: '', series: 3, min: 12, max: 15, kg: [20], pas: 2.5 },
      { id: 'lomb', nom: 'Lombaires', note: '', series: 3, min: 15, max: 15, kg: [0], pas: 2.5 },
      { id: 'c2', cardio: true, nom: 'Cardio', note: '10 min, puis 5 min de course à 9 km/h', minutes: 15 }
    ] },
    { id: 's3', nom: 'Séance 3', zone: 'Épaules, dos et biceps', exos: [
      { id: 'ohp', nom: 'Développé militaire', note: 'Machine', series: 4, min: 8, max: 12, kg: [36], pas: 2.5 },
      { id: 'neutre', nom: 'Tirage prise neutre', note: 'Poulie', series: 4, min: 8, max: 12, kg: [52], pas: 2.5 },
      { id: 'latpoulie', nom: 'Élévations latérales', note: 'Poulie', reglage: 'Poulie 4', series: 3, min: 15, max: 20, kg: [3], pas: 1 },
      { id: 'curlbarre', nom: 'Curl biceps', note: 'Barre', series: 4, min: 8, max: 12, kg: [20], pas: 2 },
      { id: 'curlassis', nom: 'Curl assis', note: 'Haltères', series: 3, min: 10, max: 12, kg: [10], pas: 1 },
      { id: 'marteau', nom: 'Curl marteau', note: '', series: 3, min: 10, max: 12, kg: [10], pas: 1 },
      { id: 'c3', cardio: true, nom: 'Cardio', note: '10 min, puis 5 min de course à 9 km/h', minutes: 15 }
    ] },
    { id: 's4', nom: 'Séance 4', zone: 'Pecs et triceps', exos: [
      { id: 'pecdeck', nom: 'Butterfly', note: 'Pec deck', series: 4, min: 10, max: 10, kg: [68], pas: 2 },
      { id: 'dips', nom: 'Dips assis', note: 'Machine', series: 3, min: 10, max: 12, kg: [52], pas: 2.5 },
      { id: 'triceps', nom: 'Triceps poulie', note: '', series: 4, min: 10, max: 10, kg: [18], pas: 1 },
      { id: 'overhead', nom: 'Triceps au-dessus de la tête', note: 'Poulie', series: 4, min: 10, max: 12, kg: [20, 20, 19, 19], pas: 1 },
      { id: 'rear', nom: 'Rear delt fly', note: 'Machine', series: 4, min: 15, max: 20, kg: [39], pas: 2.5 },
      { id: 'reverse', nom: 'Reverse curl', note: 'Barre', series: 3, min: 12, max: 15, kg: [12], pas: 1 },
      { id: 'c4', cardio: true, nom: 'Cardio', note: '10 min, puis 5 min de course à 9 km/h', minutes: 15 }
    ] }
  ]
};
if (typeof module !== 'undefined') module.exports = PROGRAMME;
