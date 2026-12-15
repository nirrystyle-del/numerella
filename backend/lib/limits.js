// What a subscriber may use: questions per day, spreads per week, one single card per day.
// The app shows the same numbers (app/js/config.js LIMITS) and gets the live totals from /api/me.
const LIMITS = {
  questions: Number(process.env.QUESTION_LIMIT || 3),
  spreads: Number(process.env.SPREAD_LIMIT || 3),
  single: Number(process.env.SINGLE_LIMIT || 1)
};

/** usage.kind per limit; "question" and "single" count per Prague day, "spread" per ISO week. */
const KIND = { questions: "question", spreads: "spread", single: "single" };

const left = (what, used) => Math.max(0, LIMITS[what] - Number(used || 0));

module.exports = { LIMITS, KIND, left };
