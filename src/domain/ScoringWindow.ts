/** Calendar months in the window, including the possibly partial month of `as_of`. */
export const MONTHS_IN_WINDOW = 6;
const PRECEDING_MONTHS = MONTHS_IN_WINDOW - 1;

export class InvalidAsOfDate extends Error {
  override readonly name = 'InvalidAsOfDate';
}

export class ScoringWindow {
  readonly from: Date;
  readonly to: Date;

  constructor(asOf: string) {
    this.to = parseCalendarDate(asOf);
    this.from = new Date(this.to);
    this.from.setUTCDate(1);
    this.from.setUTCMonth(this.from.getUTCMonth() - PRECEDING_MONTHS);
  }
}

function parseCalendarDate(value: string): Date {
  const date = new Date(/^\d{4}-\d{2}-\d{2}$/.test(value) ? value : NaN);
  // Impossible days such as 2026-02-30 may roll over to the next month instead of failing.
  if (Number.isNaN(date.getTime()) || !date.toISOString().startsWith(value)) {
    throw new InvalidAsOfDate('as_of must be a valid date in YYYY-MM-DD format');
  }
  return date;
}
