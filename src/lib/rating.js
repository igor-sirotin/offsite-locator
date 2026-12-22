/** The design system's rating steps for a 0-100 score, on the rounded number people see. */
export function rating(score) {
  const shown = Math.round(score)
  if (shown >= 75) return 'good'
  return shown >= 50 ? 'fair' : 'poor'
}

/**
 * Visas are stricter: one person who needs a visa is already not "good". When the answer hangs
 * on people without visa data, there is no rating.
 */
export function visaRating(okCount, unknownCount, total) {
  const rate = count => (count === total ? 'good' : count / total >= 0.75 ? 'fair' : 'poor')
  const worst = rate(okCount)
  return worst === rate(okCount + unknownCount) ? worst : 'none'
}
