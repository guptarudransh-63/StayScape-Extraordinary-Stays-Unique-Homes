/**
 * Date utility functions for StayScape.
 * Enforces half-open interval semantics: [checkIn, checkOut)
 * Stay includes check-in day, excludes check-out day.
 */

/**
 * Normalizes a date or date string to YYYY-MM-DD string format
 * to prevent accidental UTC/timezone shifts.
 * @param {string|Date} dateInput
 * @returns {string} YYYY-MM-DD
 */
export function toDateString(dateInput) {
  if (!dateInput) return null;
  if (typeof dateInput === 'string') {
    // If it's already YYYY-MM-DD or contains ISO timestamp
    const match = dateInput.match(/^(\d{4})-(\d{2})-(\d{2})/);
    if (match) return match[0];
  }
  const d = new Date(dateInput);
  if (isNaN(d.getTime())) {
    throw new Error(`Invalid date provided: ${dateInput}`);
  }
  const year = d.getUTCFullYear();
  const month = String(d.getUTCMonth() + 1).padStart(2, '0');
  const day = String(d.getUTCDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

/**
 * Parses YYYY-MM-DD into a UTC midnight Date object
 * @param {string} dateStr
 * @returns {Date}
 */
export function parseDateOnly(dateStr) {
  const normalized = toDateString(dateStr);
  return new Date(`${normalized}T00:00:00.000Z`);
}

/**
 * Calculates number of nights between checkIn and checkOut
 * Half-open interval: checkOut - checkIn in days
 * @param {string|Date} checkIn
 * @param {string|Date} checkOut
 * @returns {number}
 */
export function calculateNights(checkIn, checkOut) {
  const start = parseDateOnly(checkIn);
  const end = parseDateOnly(checkOut);
  const diffMs = end.getTime() - start.getTime();
  const nights = Math.round(diffMs / (1000 * 60 * 60 * 24));
  return nights;
}

/**
 * Returns an array of date strings for all nights in [checkIn, checkOut)
 * Excludes checkout date!
 * @param {string|Date} checkIn
 * @param {string|Date} checkOut
 * @returns {string[]} array of 'YYYY-MM-DD'
 */
export function getNightStrings(checkIn, checkOut) {
  const nights = [];
  const start = parseDateOnly(checkIn);
  const end = parseDateOnly(checkOut);

  if (start >= end) {
    throw new Error('checkOut date must be strictly after checkIn date');
  }

  const current = new Date(start.getTime());
  while (current < end) {
    nights.push(toDateString(current));
    current.setUTCDate(current.getUTCDate() + 1);
  }

  return nights;
}

/**
 * Checks if two date ranges overlap using half-open intervals:
 * conflict <=> reqCheckIn < exCheckOut && reqCheckOut > exCheckIn
 * If guest A checks out on June 5, guest B CAN check in on June 5 (adjacent stays).
 *
 * @param {string|Date} startA
 * @param {string|Date} endA
 * @param {string|Date} startB
 * @param {string|Date} endB
 * @returns {boolean}
 */
export function doDateRangesOverlap(startA, endA, startB, endB) {
  const sA = parseDateOnly(startA).getTime();
  const eA = parseDateOnly(endA).getTime();
  const sB = parseDateOnly(startB).getTime();
  const eB = parseDateOnly(endB).getTime();

  return sA < eB && eA > sB;
}

/**
 * Checks if a given date string is a weekend night (Friday or Saturday night stay)
 * @param {string} dateStr
 * @returns {boolean}
 */
export function isWeekendNight(dateStr) {
  const d = parseDateOnly(dateStr);
  const day = d.getUTCDay(); // 0 is Sun, 5 is Fri, 6 is Sat
  return day === 5 || day === 6;
}
