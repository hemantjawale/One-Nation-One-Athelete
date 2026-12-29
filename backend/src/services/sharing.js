// Make a response copy. Never erase private check-in data from the stored plan.
export function sharedPlan(plan, shareHealth) {
  if (!plan || shareHealth) return plan;
  const { review, safetyFlags, readiness, ...shared } = plan;
  shared.days = (plan.days || []).map((day) => {
    if (!day.athleteCompletion) return day;
    const { pain, painFlag, recovery, missedReason, notes, ...completion } =
      day.athleteCompletion;
    return { ...day, athleteCompletion: completion };
  });
  return shared;
}

export function sharedSession(row, shareHealth) {
  if (!row || shareHealth) return row;
  const { pain, fatigue, notes, soreness, ...performance } = row;
  return performance;
}
