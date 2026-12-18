const {
  findLocalProgramsInValues
} = require("./programs");

function escapeHtml(value) {
  return String(value == null ? "" : value)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function findRodoveProgramNotes(matrix) {
  return {
    // Otcovská strana:
    // horní diagonála = zděděný talent
    paternalTalent: findLocalProgramsInValues([
      matrix.F,
      matrix.F2,
      matrix.F1
    ]),

    // dolní diagonála = rodový program, který je potřeba převést do plusu
    paternalChallenge: findLocalProgramsInValues([
      matrix.Y,
      matrix.Y2,
      matrix.Y1
    ]),

    // Matčina strana:
    // horní diagonála = zděděný talent
    maternalTalent: findLocalProgramsInValues([
      matrix.P,
      matrix.P2,
      matrix.P1
    ]),

    // dolní diagonála = rodový program, který je potřeba převést do plusu
    maternalChallenge: findLocalProgramsInValues([
      matrix.X,
      matrix.X2,
      matrix.X1
    ]),

    // Rodiče / děti:
    // používáme skutečné pořadí levé horizontální větve z programu engine:
    // A → A2 → A1
    parents: findLocalProgramsInValues([
      matrix.A,
      matrix.A2,
      matrix.A1
    ]),

    children: findLocalProgramsInValues([
      matrix.A,
      matrix.A2,
      matrix.A1
    ])
  };
}

function uniqueProgramModes(talentPrograms, challengePrograms) {
  const result = [];
  const seen = new Set();

  const challengeKeys = new Set(
    (challengePrograms || []).map(function(program) {
      return program.name + "|" + program.combination;
    })
  );

  // Talent version is shown only if the same program is NOT present
  // in the lower/challenge part of the same ancestral line.
  (talentPrograms || []).forEach(function(program) {
    const baseKey = program.name + "|" + program.combination;

    if (challengeKeys.has(baseKey)) {
      return;
    }

    if (!seen.has(baseKey)) {
      seen.add(baseKey);

      result.push({
        ...program,
        mode: "talent"
      });
    }
  });

  // Negative/challenge version always has priority.
  (challengePrograms || []).forEach(function(program) {
    const baseKey = program.name + "|" + program.combination;

    if (!seen.has(baseKey)) {
      seen.add(baseKey);

      result.push({
        ...program,
        mode: "challenge"
      });
    }
  });

  return result;
}

function renderLineageProgramNoteHTML(side, talentPrograms, challengePrograms) {
  const programs = uniqueProgramModes(
    talentPrograms,
    challengePrograms
  );

  if (programs.length === 0) return "";

  const isPaternal = side === "paternal";

  const sideText = isPaternal
    ? "z otcovy strany"
    : "z matčiny strany";

  const heading = isPaternal
    ? "Programy v mužské rodové linii"
    : "Programy v ženské rodové linii";

  const programsHTML = programs.map(function(program) {
    const name = escapeHtml(program.name);
    const combination = escapeHtml(program.combination);

    const programLabel =
      "<strong>Program " +
      name +
      " (" +
      combination +
      ")</strong>";

    if (program.mode === "talent") {
      return (
        "<p>" +
          programLabel +
          " jste zdědili po svých předcích " +
          sideText +
          ", byl Vám dán spíše jako talent, ale může se překlopit do negativu." +
        "</p>"
      );
    }

    return (
      "<p>" +
        programLabel +
        " byl zděděn po Vašich předcích " +
        sideText +
        ", pravděpodobně zpočátku funguje negativně, ale během svého života jste jej mohli vědomě uvést do pozitivního stavu." +
      "</p>"
    );
  }).join("");

  const ending = programs.length === 1
    ? "(Podrobný rozbor programu najdete ve svém hlubokém osobním rozboru.)"
    : "(Podrobný rozbor těchto programů najdete ve svém hlubokém osobním rozboru.)";

  return (
    '<div class="local-program-note rodovy-program-note rodovy-line-program-note">' +
      "<p><strong>" + escapeHtml(heading) + "</strong></p>" +
      programsHTML +
      "<p>" + ending + "</p>" +
    "</div>"
  );
}

function renderSectionProgramNoteHTML(programs) {
  const list = Array.isArray(programs) ? programs : [];

  if (list.length === 0) return "";

  const seen = new Set();

  const unique = list.filter(function(program) {
    const key = program.name + "|" + program.combination;

    if (seen.has(key)) return false;

    seen.add(key);
    return true;
  });

  const heading = unique.length === 1
    ? "Program"
    : "Programy";

  const programsHTML = unique.map(function(program) {
    return (
      "<p>" +
        "Také <strong>program " +
        escapeHtml(program.name) +
        " (" +
        escapeHtml(program.combination) +
        ")</strong> ovlivňuje tuto část." +
      "</p>"
    );
  }).join("");

  const ending = unique.length === 1
    ? "(Podrobný rozbor programu najdete ve svém hlubokém osobním rozboru.)"
    : "(Podrobný rozbor těchto programů najdete ve svém hlubokém osobním rozboru.)";

  return (
    '<div class="local-program-note rodovy-program-note rodovy-section-program-note">' +
      "<p><strong>" + heading + "</strong></p>" +
      programsHTML +
      "<p>" + ending + "</p>" +
    "</div>"
  );
}

module.exports = {
  findRodoveProgramNotes,
  renderLineageProgramNoteHTML,
  renderSectionProgramNoteHTML
};
