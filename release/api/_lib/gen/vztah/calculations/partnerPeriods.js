const { calculatePartnerForecast } = require('./matrixCalculations');
const OFFSETS = [0, 1, 2.5, 3.5, 5, 6, 7.5, 8.5, 10];
function periodForAge(age) {
  const decade = Math.floor(age / 10) * 10;
  const offset = age - decade;
  const index = OFFSETS.findIndex((start, i) => i < 8 && offset >= start && offset < OFFSETS[i + 1]);
  if (index < 0) throw new Error('Neplatný věk pro předpověď.');
  const start = decade + OFFSETS[index], end = decade + OFFSETS[index + 1];
  return { start, end, label: `${String(start).replace('.', ',')}-${String(end).replace('.', ',')} let` };
}
function dayAfter(date, days = 1) {
  const next = new Date(date);
  next.setDate(next.getDate() + days);
  return next;
}
// Scan calendar days using the existing forecast engine itself. This keeps its
// 365.25/day rounding convention and finds transitions of EITHER partner,
// including simultaneous boundaries and repeated energies in adjacent periods.
function calculatePartnerPeriods(date1, date2, targetDate = new Date(), count = 4) {
  if (!(targetDate instanceof Date) || !Number.isFinite(targetDate.getTime())) throw new Error('Neplatné datum předpovědi.');
  if (!Number.isInteger(count) || count < 1 || count > 12) throw new Error('Neplatný počet období.');
  const target = new Date(targetDate); target.setHours(12, 0, 0, 0);
  function state(date) {
    const forecast = calculatePartnerForecast(date1, date2, date);
    const first = periodForAge(forecast.partner1.ageExact);
    const second = periodForAge(forecast.partner2.ageExact);
    return { forecast, first, second, key: `${first.start}/${second.start}` };
  }
  let start = new Date(target), current = state(start);
  if (current.forecast.partner1.ageExact < 0 || current.forecast.partner2.ageExact < 0) throw new Error('Datum předpovědi předchází narození.');
  for (let days = 0; days < 600; days++) {
    const previous = dayAfter(start, -1);
    if (state(previous).key !== current.key) break;
    start = previous;
  }
  const periods = [];
  for (let i = 0; i < count; i++) {
    let end = dayAfter(start), next;
    for (let days = 0; days < 600; days++) {
      next = state(end);
      if (next.key !== current.key) break;
      end = dayAfter(end);
    }
    if (next.key === current.key) throw new Error('Nelze určit další období.');
    periods.push({ index: i, startDate: start, endDateExclusive: end,
      first: current.first, second: current.second, forecast: current.forecast });
    start = end; current = next;
  }
  return periods;
}
module.exports = { calculatePartnerPeriods, periodForAge, dayAfter };
