// Un pictogramme par mouvement, dans une case de 48. t : tête (x, y). c : corps. m : matériel. d : disques (x, y, rayon).
const FIGURES = (() => {
  const assis = 'M24 33 16 36V45M24 33l8 3v9', debout = 'M24 30l-5 15M24 30l5 15';
  const F = {
    haltere: { m: 'M17 24H31', c: 'M14 15V33M34 15V33M8 19V29M40 19V29' },
    bench: { t: [9, 27], c: 'M16 28H29L37 30V42M20 28V17', m: 'M6 35H31M11 35V43M27 35V43', d: [[20, 12, 6]] },
    latpull: { t: [24, 17], c: 'M24 25V33M24 25 14 20 11 9M24 25 34 20 37 9' + assis, m: 'M5 8H43M24 8V2' },
    incline: { t: [12, 16], c: 'M16 22 26 34 36 33 38 44M18 24 28 13', m: 'M7 23 21 41H31M23 8 34 14M22 11 25 5M32 17 35 11' },
    row: { t: [17, 10], c: 'M17 18V33H29L33 43M17 20 8 25 22 28', m: 'M24 28H42M42 12V44M10 39H23' },
    pecdeck: { t: [24, 9], c: 'M24 17V33M24 19H13V9M24 19H35V9' + assis, m: 'M7 6V20M41 6V20' },
    lomb: { t: [40, 12], c: 'M9 41 24 27 35 18M32 21 38 25', m: 'M20 35 30 27M26 32V45M19 45H34M5 38 12 45' },
    cardio: { t: [30, 7], c: 'M27 15 22 28 31 33 28 44M22 28 17 36 7 37M27 16 34 22 41 19M27 16 17 17 13 25' },
    press: { t: [9, 18], c: 'M12 25 19 36 26 24 35 21', m: 'M34 9 42 32M5 27 14 43H28' },
    legcurl: { t: [8, 24], c: 'M15 26H32L35 12', m: 'M6 33H31M12 33V44M26 33V44', d: [[40, 12, 3.4]] },
    adduct: { t: [24, 8], c: 'M24 16V28M24 28 12 31 10 43M24 28 36 31 38 43M24 18 17 24M24 18 31 24', m: 'M18 35V44M30 35V44' },
    legext: { t: [15, 8], c: 'M16 16V29H28L40 23M16 18 21 27', m: 'M9 16V35H26M17 35V45', d: [[41, 29, 3.4]] },
    thrust: { t: [7, 21], c: 'M14 25H36V43', m: 'M4 31H16M10 31V44M28 44H43', d: [[26, 15, 6]] },
    lathalt: { t: [24, 7], c: 'M24 15V30M24 17 8 19M24 17 40 19' + debout, m: 'M5 13V25M43 13V25' },
    ohp: { t: [24, 16], c: 'M24 24V33M24 25 14 23V10M24 25 34 23V10' + assis, m: 'M8 8H20M28 8H40M8 8V30M40 8V30' },
    neutre: { t: [24, 18], c: 'M24 26V33M24 26 12 21 20 7M24 26 36 21 28 7' + assis, m: 'M20 6H28M24 6V1' },
    latpoulie: { t: [19, 7], c: 'M19 15V30M19 17 35 18M19 17 13 27M19 30 14 45M19 30 24 45', m: 'M35 18 42 42M42 6V45M35 45H45' },
    curlbarre: { t: [19, 7], c: 'M19 15V30M19 30 15 45M19 30 23 45M19 17 21 27 31 21', d: [[35, 19, 6]] },
    curlassis: { t: [15, 8], c: 'M15 16V31H28V44M15 18 18 27 28 20', m: 'M8 37H22M15 37V45M27 13 36 22M30 11 24 17M38 19 32 25' },
    marteau: { t: [19, 7], c: 'M19 15V30M19 30 15 45M19 30 23 45M19 17 21 27 31 21', m: 'M33 13V28M28 12H38M28 29H38' },
    rear: { t: [24, 8], c: 'M24 16V33M24 19H9M24 19H39' + assis, m: 'M8 12V26M40 12V26M8 26V38M40 26V38' },
    dips: { t: [24, 8], c: 'M24 16V31M24 18 14 21V30M24 18 34 21V30M24 31V44', m: 'M7 32H18M30 32H41M10 32V45M38 32V45' },
    triceps: { t: [16, 8], c: 'M16 16V31M16 31 12 45M16 31 20 45M16 18 19 27 29 31', m: 'M31 31V5H41V45M26 33H36' },
    overhead: { t: [25, 17], c: 'M25 25V33M25 33 20 45M25 33 30 45M25 26 37 17 28 6', m: 'M28 6 8 14V45M3 45H13' },
    reverse: { t: [19, 7], c: 'M19 15V30M19 30 15 45M19 30 23 45M19 17 20 27H31', d: [[36, 27, 6]] },
    abdos: { t: [28, 12], c: 'M23 18Q15 23 15 33H29V44M22 20 31 25', m: 'M35 13V28M7 39H22M14 39V45M35 20H43V45' }
  };
  const alias = { c1: 'cardio', c2: 'cardio', c3: 'cardio', c4: 'cardio' };
  const cle = e => F[e.fig] ? e.fig : F[e.id] ? e.id : alias[e.id] || (e.cardio ? 'cardio' : 'haltere');
  // L'image vient de logos.webp : 6 colonnes, dans l'ordre de F. Après un changement de tracé, relancer outils/logos.js.
  const cles = Object.keys(F), lignes = Math.ceil(cles.length / 6);
  const dessin = k => { const i = cles.indexOf(k); return `<i class="fig" aria-hidden="true" style="background-position:${i % 6 * 20}% ${Math.floor(i / 6) / (lignes - 1) * 100}%"></i>`; };
  return { cles, cle, dessin, traits: F };
})();
