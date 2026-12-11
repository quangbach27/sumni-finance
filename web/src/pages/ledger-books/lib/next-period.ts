/**
 * The period to open next: this month, or the month after the previous period
 * if that is later.
 */
export function getNextPeriod(today: Date, previousCloseDate?: Date) {
  let openDate = new Date(today.getFullYear(), today.getMonth(), 1);

  if (previousCloseDate) {
    const afterPrevious = new Date(
      previousCloseDate.getFullYear(),
      previousCloseDate.getMonth() + 1,
      1,
    );
    if (afterPrevious > openDate) openDate = afterPrevious;
  }

  const month = openDate.getMonth() + 1;
  const lastDay = new Date(openDate.getFullYear(), month, 0).getDate();

  return {
    name: `Tháng ${month}/${openDate.getFullYear()}`,
    dateRange: `1/${month} – ${lastDay}/${month}`,
  };
}
