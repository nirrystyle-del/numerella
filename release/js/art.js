/** Which picture of the day shows today: Nina's day pictures and her golden symbol rotate by date. */
import { DAY_ART } from "./config.js";

export function dayLook(n) {
  const looks = [{ kind: "sym" }];
  (DAY_ART[n] || []).forEach(src => looks.push({ kind: "pic", img: src }, { kind: "pic", img: src }));
  const dayNumber = Math.round(new Date().setHours(0, 0, 0, 0) / 86400000);
  return looks[(dayNumber * 7 + n * 13) % looks.length];
}
