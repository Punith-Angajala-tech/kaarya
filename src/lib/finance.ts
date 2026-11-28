/** Financial unknowns stay unknown; budget is never a revenue input. */
export function projectedResult(expectedRevenue:number|null, wages:number|null, otherCosts:number|null) {
  if(expectedRevenue === null || wages === null || otherCosts === null) return null;
  return expectedRevenue - wages - otherCosts;
}
export function actualResult(revenue:number|null, earnedWages:number|null, otherExpense:number|null) {
  if(revenue === null || (earnedWages === null && otherExpense === null)) return null;
  return revenue - (earnedWages ?? 0) - (otherExpense ?? 0);
}
export function remainingWages(earned:number|null, paid:number|null) {
  return earned === null ? null : earned - (paid ?? 0);
}
