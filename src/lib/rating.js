/** The design system's rating steps for a 0-100 score, on the rounded number people see. */
export function rating(score) {
  const shown = Math.round(score)
  if (shown >= 75) return 'good'
  return shown >= 50 ? 'fair' : 'poor'
}

/** Visas are stricter: one person who needs a visa is already not "good". */
export function visaRating(okCount, total) {
  if (okCount === total) return 'good'
  return okCount / total >= 0.75 ? 'fair' : 'poor'
}
