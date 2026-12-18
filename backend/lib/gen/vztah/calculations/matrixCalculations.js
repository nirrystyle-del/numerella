function reduceNumber(num) {
  while (num > 22) {
    num = num
      .toString()
      .split("")
      .reduce(function (acc, digit) {
        return acc + parseInt(digit, 10);
      }, 0);
  }

  return num;
}

function calculateMatrix(date) {
  const datePattern = /^\d{2}\.\d{2}\.\d{4}$/;

  if (!datePattern.test(date)) {
    throw new Error("Nesprávný formát data. Použijte DD.MM.RRRR, například 23.03.1992");
  }

  const parts = date.split(".").map(Number);
  const day = parts[0];
  const month = parts[1];
  const year = parts[2];

  if (!day || !month || !year || day < 1 || day > 31 || month < 1 || month > 12 || year < 1) {
    throw new Error("Neplatné hodnoty data. Zkontrolujte den, měsíc a rok.");
  }

  const A = reduceNumber(day);
  const B = month;
  const C = reduceNumber(
    year
      .toString()
      .split("")
      .reduce(function (acc, digit) {
        return acc + parseInt(digit, 10);
      }, 0)
  );

  const D = reduceNumber(A + B + C);
  const E = reduceNumber(A + B + C + D);

  const A1 = reduceNumber(A + E);
  const B1 = reduceNumber(B + E);
  const A2 = reduceNumber(A + A1);
  const B2 = reduceNumber(B + B1);

  const C1 = reduceNumber(C + E);
  const C2 = reduceNumber(C + C1);

  const D1 = reduceNumber(D + E);
  const D2 = reduceNumber(D1 + D);

  const L = reduceNumber(D1 + C1);
  const R = reduceNumber(D1 + L);
  const M = reduceNumber(L + C1);

  const F = reduceNumber(A + B);
  const P = reduceNumber(C + B);
  const Y = reduceNumber(C + D);
  const X = reduceNumber(A + D);

  const E1 = reduceNumber(F + P + X + Y);
  const E2 = reduceNumber(E + E1);

  const F1 = reduceNumber(F + E1);
  const F2 = reduceNumber(F + F1);

  const P1 = reduceNumber(P + E1);
  const P2 = reduceNumber(P + P1);

  const Y1 = reduceNumber(Y + E1);
  const Y2 = reduceNumber(Y + Y1);

  const X1 = reduceNumber(X + E1);
  const X2 = reduceNumber(X + X1);

  const E4 = reduceNumber(B1 + E);
  const E5 = reduceNumber(A1 + E);

  const sahasrara = [A, B, reduceNumber(A + B)];
  const ajna = [A2, B2, reduceNumber(B2 + A2)];
  const vishuddha = [A1, B1, reduceNumber(A1 + B1)];
  const anahata = [E5, E4, reduceNumber(E4 + E5)];
  const manipura = [E, E, reduceNumber(E + E)];
  const svadhisthana = [C1, D1, reduceNumber(C1 + D1)];
  const muladhara = [C, D, reduceNumber(D + C)];

  const totalPhysics = reduceNumber(
    sahasrara[0] +
      ajna[0] +
      vishuddha[0] +
      anahata[0] +
      manipura[0] +
      svadhisthana[0] +
      muladhara[0]
  );

  const totalEnergy = reduceNumber(
    sahasrara[1] +
      ajna[1] +
      vishuddha[1] +
      anahata[1] +
      manipura[1] +
      svadhisthana[1] +
      muladhara[1]
  );

  const totalEmotions = reduceNumber(
    sahasrara[2] +
      ajna[2] +
      vishuddha[2] +
      anahata[2] +
      manipura[2] +
      svadhisthana[2] +
      muladhara[2]
  );

  const nebo = reduceNumber(B + D);
  const zemlya = reduceNumber(A + C);

  const NB_sum = reduceNumber(nebo + zemlya);
  const M_line = reduceNumber(F + Y);
  const Zh_line = reduceNumber(P + X);
  const MZh_sum = reduceNumber(M_line + Zh_line);
  const total = reduceNumber(NB_sum + MZh_sum);

  return {
    A,
    B,
    C,
    D,
    E,
    A1,
    A2,
    B1,
    B2,
    C1,
    C2,
    D1,
    D2,
    L,
    R,
    M,
    F,
    P,
    Y,
    X,
    E1,
    E2,
    F1,
    F2,
    P1,
    P2,
    Y1,
    Y2,
    X1,
    X2,
    E4,
    E5,

    nebo,
    zemlya,
    NB_sum,
    M_line,
    Zh_line,
    MZh_sum,
    total,

    chakras: {
      sahasrara,
      ajna,
      vishuddha,
      anahata,
      manipura,
      svadhisthana,
      muladhara
    },

    totalEnergies: [totalPhysics, totalEnergy, totalEmotions],

    rodovye: [sahasrara[2], vishuddha[2], svadhisthana[2]]
  };
}


// In the compatibility matrix, ONLY the nine main energies are added
// directly between the two personal matrices:
// A, B, C, D, E and the four large corner energies F, P, Y, X.
// All other energies are then recalculated from the resulting compatibility
// matrix by the same rules as in the personal matrix.
const MAIN_ENERGIES = ["A", "B", "C", "D", "E", "F", "P", "Y", "X"];

function validatePersonalMatrix(matrix, label) {
  if (!matrix || typeof matrix !== "object") {
    throw new Error(`${label} musí být platná osobní matice.`);
  }

  MAIN_ENERGIES.forEach(function (key) {
    if (typeof matrix[key] !== "number" || !Number.isFinite(matrix[key])) {
      throw new Error(`${label} neobsahuje platnou energii ${key}.`);
    }
  });
}

function addMainEnergy(value1, value2) {
  return reduceNumber(value1 + value2);
}

function calculateCompatibilityFromMatrices(matrix1, matrix2) {
  validatePersonalMatrix(matrix1, "První matice");
  validatePersonalMatrix(matrix2, "Druhá matice");

  // 1) Directly add ONLY the main energies of both personal matrices.
  const A = addMainEnergy(matrix1.A, matrix2.A);
  const B = addMainEnergy(matrix1.B, matrix2.B);
  const C = addMainEnergy(matrix1.C, matrix2.C);
  const D = addMainEnergy(matrix1.D, matrix2.D);
  const E = addMainEnergy(matrix1.E, matrix2.E);

  const F = addMainEnergy(matrix1.F, matrix2.F);
  const P = addMainEnergy(matrix1.P, matrix2.P);
  const Y = addMainEnergy(matrix1.Y, matrix2.Y);
  const X = addMainEnergy(matrix1.X, matrix2.X);

  // 2) Recalculate all secondary energies exactly as in a personal matrix.
  const A1 = reduceNumber(A + E);
  const B1 = reduceNumber(B + E);
  const A2 = reduceNumber(A + A1);
  const B2 = reduceNumber(B + B1);

  const C1 = reduceNumber(C + E);
  const C2 = reduceNumber(C + C1);

  const D1 = reduceNumber(D + E);
  const D2 = reduceNumber(D1 + D);

  // Love / money diagonal.
  const L = reduceNumber(D1 + C1);
  const R = reduceNumber(D1 + L);
  const M = reduceNumber(L + C1);

  // Inner energies around the second center.
  const E1 = reduceNumber(F + P + X + Y);
  const E2 = reduceNumber(E + E1);

  const F1 = reduceNumber(F + E1);
  const F2 = reduceNumber(F + F1);

  const P1 = reduceNumber(P + E1);
  const P2 = reduceNumber(P + P1);

  const Y1 = reduceNumber(Y + E1);
  const Y2 = reduceNumber(Y + Y1);

  const X1 = reduceNumber(X + E1);
  const X2 = reduceNumber(X + X1);

  const E4 = reduceNumber(B1 + E);
  const E5 = reduceNumber(A1 + E);

  // 3) Purposes / "určení" are calculated in the same way as in a personal matrix.
  const nebo = reduceNumber(B + D);
  const zemlya = reduceNumber(A + C);
  const NB_sum = reduceNumber(nebo + zemlya);

  const M_line = reduceNumber(F + Y);
  const Zh_line = reduceNumber(P + X);
  const MZh_sum = reduceNumber(M_line + Zh_line);

  const total = reduceNumber(NB_sum + MZh_sum);

  // Keep the exact composition of every main compatibility energy.
  // This is important for interpretation: the same resulting energy can be
  // formed from completely different energies of the two partners.
  const formedFrom = {};
  MAIN_ENERGIES.forEach(function (key) {
    formedFrom[key] = {
      partner1: matrix1[key],
      partner2: matrix2[key],
      result: addMainEnergy(matrix1[key], matrix2[key])
    };
  });

  return {
    A,
    B,
    C,
    D,
    E,
    A1,
    A2,
    B1,
    B2,
    C1,
    C2,
    D1,
    D2,
    L,
    R,
    M,
    F,
    P,
    Y,
    X,
    E1,
    E2,
    F1,
    F2,
    P1,
    P2,
    Y1,
    Y2,
    X1,
    X2,
    E4,
    E5,

    // Purposes / určení.
    nebo,
    zemlya,
    NB_sum,
    M_line,
    Zh_line,
    MZh_sum,
    total,

    // Semantic zones from the compatibility lesson.
    zones: {
      // A and B together are used for all three interpretations.
      meetingReason: [A, B],
      publicExpression: [A, B],
      relationshipProblems: [A, B],

      comfortZone: E,
      breakupTrigger: B2,

      // Energy standing at the balance point between love and money.
      harmonicAdvice: L,

      // Entire dotted love-money line from the lower inner point to the right inner point.
      relationshipRules: [D1, R, L, M, C1],

      // Three energies on the right side: financial karma.
      financialKarma: {
        outer: C,
        middle: C2,
        inner: C1,
        energies: [C, C2, C1]
      },

      // Three energies at the bottom: ordinary / relationship karma.
      ordinaryKarma: {
        outer: D,
        middle: D2,
        inner: D1,
        energies: [D, D2, D1]
      },

      // Upper corners: attraction in the relationship.
      attraction: {
        man: F,
        woman: P
      },

      // Lower corners: what is usually missing and needs work.
      missing: {
        woman: X,
        man: Y
      },

      // Karmické energie v matici kompatibility:
      // berou se přesně z pěti hlavních pozic A, B, C, D, E.
      karmicEnergies: {
        A: A,
        B: B,
        C: C,
        D: D,
        E: E,
        energies: [A, B, C, D, E]
      },

      // Zachováváme i původní jednoduché pole kvůli zpětné kompatibilitě.
      karmicityEnergies: [A, B, C, D, E]
    },

    purposes: {
      // Tasks of the couple during the adaptation / initial relationship stage.
      adaptation: {
        heaven: nebo,
        earth: zemlya,
        general: NB_sum,
        energies: [nebo, zemlya, NB_sum]
      },

      // Purpose of the couple in society.
      society: {
        man: M_line,
        woman: Zh_line,
        general: MZh_sum,
        energies: [M_line, Zh_line, MZh_sum]
      },

      // Source / resource and inspiration of the couple.
      resource: total
    },

    // Preserve both personal matrices because interpretation should consider
    // the compatibility matrix together with the energies of both people.
    partners: {
      first: matrix1,
      second: matrix2
    },

    formedFrom
  };
}

// ==========================================================
// PERSONAL PERIOD FORECAST ENGINE
// Stejná logika jako v osobním rozboru.
// ==========================================================

function forecastNorm(value) {
  return reduceNumber(value);
}

function buildForecastNodes(dob) {
  const parts = dob.split(".").map(Number);
  const day = parts[0];
  const month = parts[1];
  const year = parts[2];

  const yearSum = year
    .toString()
    .split("")
    .map(Number)
    .reduce(function(sum, digit) {
      return sum + digit;
    }, 0);

  const D = forecastNorm(day);
  const M = forecastNorm(month);
  const Y = forecastNorm(yearSum);
  const S = forecastNorm(D + M + Y);

  const NW = forecastNorm(D + M);
  const NE = forecastNorm(M + Y);
  const SE = forecastNorm(Y + S);
  const SW = forecastNorm(D + S);

  return {
    W: D,
    NW: NW,
    N: M,
    NE: NE,
    E: Y,
    SE: SE,
    S: S,
    SW: SW
  };
}

function forecastEdgeSubperiods(A, B) {
  let values = [A, B];

  for (let iter = 0; iter < 3; iter++) {
    const next = [];

    for (let k = 0; k < values.length - 1; k++) {
      next.push(values[k]);
      next.push(forecastNorm(values[k] + values[k + 1]));
    }

    next.push(values[values.length - 1]);
    values = next;
  }

  return values.slice(0, 8);
}

function getForecastAgeInYears(dob, atDate) {
  const parts = dob.split(".").map(Number);
  const day = parts[0];
  const month = parts[1];
  const year = parts[2];

  const birthDate = new Date(year, month - 1, day);

  let ageYears = atDate.getFullYear() - birthDate.getFullYear();
  const monthDiff = atDate.getMonth() - birthDate.getMonth();
  const dayDiff = atDate.getDate() - birthDate.getDate();

  if (monthDiff < 0 || (monthDiff === 0 && dayDiff < 0)) {
    ageYears--;
  }

  const lastBirthday = new Date(
    birthDate.getFullYear() + ageYears,
    birthDate.getMonth(),
    birthDate.getDate()
  );

  const daysSinceBirthday = Math.floor(
    (atDate - lastBirthday) / (1000 * 60 * 60 * 24)
  );

  return ageYears + daysSinceBirthday / 365.25;
}

function forecastEnergyAtAge(nodes, ageYears) {
  const age80 = ((ageYears % 80) + 80) % 80;
  const sector = Math.floor(age80 / 10);
  const position = age80 - 10 * sector;

  const sectorEdges = [
    ["W", "NW"],
    ["NW", "N"],
    ["N", "NE"],
    ["NE", "E"],
    ["E", "SE"],
    ["SE", "S"],
    ["S", "SW"],
    ["SW", "W"]
  ];

  const leftNode = sectorEdges[sector][0];
  const rightNode = sectorEdges[sector][1];

  const sequence = forecastEdgeSubperiods(
    nodes[leftNode],
    nodes[rightNode]
  );

  const borders = [0, 1, 2.5, 3.5, 5, 6, 7.5, 8.5, 10];

  let index = 0;

  for (let k = 0; k < borders.length - 1; k++) {
    if (position >= borders[k] && position < borders[k + 1]) {
      index = k;
      break;
    }
  }

  return sequence[index];
}

function getForecastAgeSubperiod(ageYears) {
  const age80 = ((ageYears % 80) + 80) % 80;

  let sector;

  if (age80 >= 0 && age80 < 10) sector = 6;
  else if (age80 >= 10 && age80 < 20) sector = 7;
  else if (age80 >= 20 && age80 < 30) sector = 0;
  else if (age80 >= 30 && age80 < 40) sector = 1;
  else if (age80 >= 40 && age80 < 50) sector = 2;
  else if (age80 >= 50 && age80 < 60) sector = 3;
  else if (age80 >= 60 && age80 < 70) sector = 4;
  else sector = 5;

  const ageLabels = [20, 30, 40, 50, 60, 70, 0, 10];
  const baseAge = ageLabels[sector];
  const position = age80 - baseAge;

  const ranges = [
    { start: 0, end: 1 },
    { start: 1, end: 2.5 },
    { start: 2.5, end: 3.5 },
    { start: 3.5, end: 5 },
    { start: 5, end: 6 },
    { start: 6, end: 7.5 },
    { start: 7.5, end: 8.5 },
    { start: 8.5, end: 10 }
  ];

  let found = null;

  for (let i = 0; i < ranges.length; i++) {
    const range = ranges[i];

    if (
      position >= range.start &&
      (range.end === 10 ? position <= range.end : position < range.end)
    ) {
      found = range;
      break;
    }
  }

  if (!found) {
    const sectorStart = baseAge >= 80 ? baseAge - 80 : baseAge;
    const sectorEnd = sectorStart + 9;
    return sectorStart + "-" + sectorEnd + " let";
  }

  let start = baseAge + found.start;
  let end = baseAge + found.end;

  start = start >= 80 ? start - 80 : start;
  end = end >= 80 ? end - 80 : end;

  function formatAge(age) {
    if (age % 1 === 0) {
      return String(age);
    }

    return age.toFixed(1).replace(".", ",");
  }

  return formatAge(start) + "-" + formatAge(end) + " let";
}

// IMPORTANT:
// In the existing personal forecast module:
// E3 = horní / current energy
// E1 = protilehlá / opposite energy
// E2 = jejich součet
// We preserve that exact internal ordering for compatibility with the old calculator.
function threeEnergiesAtDate(dob, atDate) {
  const targetDate = atDate || new Date();
  const nodes = buildForecastNodes(dob);
  const ageYears = getForecastAgeInYears(dob, targetDate);
  const age80 = ((ageYears % 80) + 80) % 80;

  const currentEnergy = forecastEnergyAtAge(nodes, age80);
  const oppositeAge = (age80 + 40) % 80;
  const oppositeEnergy = forecastEnergyAtAge(nodes, oppositeAge);
  const sumEnergy = forecastNorm(currentEnergy + oppositeEnergy);

  const E1 = oppositeEnergy;
  const E2 = sumEnergy;
  const E3 = currentEnergy;

  return {
    E1: E1,
    E2: E2,
    E3: E3,

    // Clear semantic aliases so the relationship calculator
    // does not depend on the historical E1/E2/E3 naming.
    upperEnergy: currentEnergy,
    oppositeEnergy: oppositeEnergy,
    sumEnergy: sumEnergy,

    age: Math.floor(ageYears),
    ageExact: ageYears,
    agePeriod: getForecastAgeSubperiod(ageYears),
    nodes: nodes,
    age80: age80
  };
}


// ==========================================================
// PARTNER FORECAST
// Based on Lekce 7 — Partnerská předpověď.
// ==========================================================

function calculatePartnerForecast(date1, date2, targetDate) {
  const realTargetDate = targetDate || new Date();

  const partner1 = threeEnergiesAtDate(date1, realTargetDate);
  const partner2 = threeEnergiesAtDate(date2, realTargetDate);

  // 1. Horní energie partnera 1 + horní energie partnera 2.
  const firstEnergy = forecastNorm(
    partner1.upperEnergy + partner2.upperEnergy
  );

  // 2. Protilehlé energie obou partnerů.
  const secondEnergy = forecastNorm(
    partner1.oppositeEnergy + partner2.oppositeEnergy
  );

  // 3. Součet prvních dvou energií.
  const thirdEnergy = forecastNorm(firstEnergy + secondEnergy);

  return {
    targetDate: realTargetDate,

    partner1: {
      birthDate: date1,
      age: partner1.age,
      ageExact: partner1.ageExact,
      agePeriod: partner1.agePeriod,
      upperEnergy: partner1.upperEnergy,
      oppositeEnergy: partner1.oppositeEnergy,
      sumEnergy: partner1.sumEnergy,

      // Original personal-calculator order.
      E1: partner1.E1,
      E2: partner1.E2,
      E3: partner1.E3
    },

    partner2: {
      birthDate: date2,
      age: partner2.age,
      ageExact: partner2.ageExact,
      agePeriod: partner2.agePeriod,
      upperEnergy: partner2.upperEnergy,
      oppositeEnergy: partner2.oppositeEnergy,
      sumEnergy: partner2.sumEnergy,

      // Original personal-calculator order.
      E1: partner2.E1,
      E2: partner2.E2,
      E3: partner2.E3
    },

    firstEnergy: firstEnergy,
    secondEnergy: secondEnergy,
    thirdEnergy: thirdEnergy,
    energies: [firstEnergy, secondEnergy, thirdEnergy],

    formedFrom: {
      firstEnergy: {
        partner1: partner1.upperEnergy,
        partner2: partner2.upperEnergy,
        result: firstEnergy
      },
      secondEnergy: {
        partner1: partner1.oppositeEnergy,
        partner2: partner2.oppositeEnergy,
        result: secondEnergy
      },
      thirdEnergy: {
        firstEnergy: firstEnergy,
        secondEnergy: secondEnergy,
        result: thirdEnergy
      }
    }
  };
}


function calculateCompatibility(date1, date2, targetDate) {
  const matrix1 = calculateMatrix(date1);
  const matrix2 = calculateMatrix(date2);

  const compatibility = calculateCompatibilityFromMatrices(
    matrix1,
    matrix2
  );

  const partnerForecast = calculatePartnerForecast(
    date1,
    date2,
    targetDate || new Date()
  );

  // Keep the dynamic forecast both as a top-level object
  // and inside zones for convenient rendering in the report.
  compatibility.partnerForecast = partnerForecast;
  compatibility.zones.partnerForecast = partnerForecast;

  return compatibility;
}


module.exports = {
  reduceNumber,
  calculateMatrix,
  MAIN_ENERGIES,
  calculateCompatibility,
  calculateCompatibilityFromMatrices,
  threeEnergiesAtDate,
  calculatePartnerForecast
};
