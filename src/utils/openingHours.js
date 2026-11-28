// Opening-hours logic for Morocco (timezone: Africa/Casablanca).
// Google Places "periods" use day 0 = Sunday ... 6 = Saturday.

export const MOROCCO_TIME_ZONE = 'Africa/Casablanca';

const MIN_PER_DAY = 24 * 60;
const MIN_PER_WEEK = 7 * MIN_PER_DAY;
const LATE_CLOSING_MINUTE = 22 * 60;
const WEEKDAY_INDEX = { Sun: 0, Mon: 1, Tue: 2, Wed: 3, Thu: 4, Fri: 5, Sat: 6 };

export const DUTY_LABELS = {
  '24h': '24h · 7irasa layliya',
  garde: 'Night duty · 7irasa layliya',
  late: 'Open late · after 22:00',
};

// "Open 24 hours", "Ouvert 24h/24", "24/7", Arabic "24 ساعة"
const ALWAYS_OPEN_PATTERN = /24\s*\/\s*(24|7)|\b24\s?(h|hrs?|hours?|heures?)\b|open\s+24|ouvert\s+24|24\s*ساعة/i;
// "Pharmacie de garde", "7irasa layliya", Arabic "حراسة ليلية" / "مداومة"
const DUTY_KEYWORD_PATTERN = new RegExp(
  `${ALWAYS_OPEN_PATTERN.source}|\\bgarde\\b|layl[iy]a|lil[iy]a|[7h]irasa|حراسة|مداومة|ليلية`,
  'i'
);

const clockFormatter = new Intl.DateTimeFormat('en-US', {
  timeZone: MOROCCO_TIME_ZONE,
  weekday: 'short',
  hour: '2-digit',
  minute: '2-digit',
  hourCycle: 'h23',
});

/** Current day / time in Morocco, independent of the visitor's own timezone. */
export function getMoroccoClock(date = new Date()) {
  const parts = clockFormatter.formatToParts(date);
  const pick = (type) => parts.find((part) => part.type === type)?.value;
  const day = WEEKDAY_INDEX[pick('weekday')] ?? 0;
  const hour = Number(pick('hour')) % 24;
  const minute = Number(pick('minute'));
  const minuteOfDay = hour * 60 + minute;
  return { day, hour, minute, minuteOfDay, weekMinute: day * MIN_PER_DAY + minuteOfDay };
}

export function formatMoroccoTime(date = new Date()) {
  const { hour, minute } = getMoroccoClock(date);
  return `${String(hour).padStart(2, '0')}:${String(minute).padStart(2, '0')}`;
}

function formatMinutes(totalMinutes) {
  const minuteOfDay = ((totalMinutes % MIN_PER_DAY) + MIN_PER_DAY) % MIN_PER_DAY;
  const hh = String(Math.floor(minuteOfDay / 60)).padStart(2, '0');
  const mm = String(minuteOfDay % 60).padStart(2, '0');
  return `${hh}:${mm}`;
}

function toWeekMinutes(point) {
  return point.day * MIN_PER_DAY + (point.hour || 0) * 60 + (point.minute || 0);
}

function getSchedulePeriods(place) {
  const regular = place.regularOpeningHours?.periods;
  if (Array.isArray(regular) && regular.length > 0) return regular;
  const current = place.currentOpeningHours?.periods;
  return Array.isArray(current) && current.length > 0 ? current : [];
}

// Converts API periods to [start, end) intervals in minutes since Sunday 00:00.
// `end` may exceed one week when an interval wraps from Saturday into Sunday.
function periodsToIntervals(periods) {
  const intervals = [];
  periods.forEach((period) => {
    if (!period || !period.open) return;
    if (!period.close) {
      // Google encodes "open 24/7" as a single open point with no close.
      intervals.push({ start: 0, end: MIN_PER_WEEK });
      return;
    }
    const start = toWeekMinutes(period.open);
    let end = toWeekMinutes(period.close);
    if (end <= start) end += MIN_PER_WEEK;
    intervals.push({ start, end });
  });
  return intervals;
}

function isOpenAt(intervals, weekMinute) {
  return intervals.some(
    ({ start, end }) =>
      (start <= weekMinute && weekMinute < end) ||
      (start <= weekMinute + MIN_PER_WEEK && weekMinute + MIN_PER_WEEK < end)
  );
}

function coversWholeWeek(intervals) {
  const segments = [];
  for (const { start, end } of intervals) {
    if (end - start >= MIN_PER_WEEK) return true;
    if (end > MIN_PER_WEEK) {
      segments.push([start, MIN_PER_WEEK], [0, end - MIN_PER_WEEK]);
    } else {
      segments.push([start, end]);
    }
  }
  segments.sort((a, b) => a[0] - b[0]);
  let reach = 0;
  for (const [start, end] of segments) {
    if (start > reach) return false;
    reach = Math.max(reach, end);
  }
  return reach >= MIN_PER_WEEK;
}

function coversDay(intervals, dayStart) {
  const dayEnd = dayStart + MIN_PER_DAY;
  return intervals.some(({ start, end }) =>
    [-MIN_PER_WEEK, 0].some((offset) => start + offset <= dayStart && end + offset >= dayEnd)
  );
}

// True when the place closes after 22:00 (or after midnight) tonight,
// or is currently inside an overnight shift that started on a previous day.
function isLateTonight(intervals, clock) {
  const todayStart = clock.day * MIN_PER_DAY;
  const todayEnd = todayStart + MIN_PER_DAY;

  const closesLateToday = intervals.some(
    ({ start, end }) =>
      start >= todayStart && start < todayEnd && end - todayStart >= LATE_CLOSING_MINUTE
  );
  if (closesLateToday) return true;

  return intervals.some(({ start, end }) =>
    [0, -MIN_PER_WEEK].some((offset) => {
      const s = start + offset;
      const e = end + offset;
      return s < todayStart && e > clock.weekMinute;
    })
  );
}

function describeToday(place, intervals, clock) {
  const dayStart = clock.day * MIN_PER_DAY;

  if (intervals.length > 0) {
    if (coversDay(intervals, dayStart)) return 'Open 24 hours';
    const ranges = intervals
      .filter(({ start }) => start >= dayStart && start < dayStart + MIN_PER_DAY)
      .sort((a, b) => a.start - b.start)
      .map(({ start, end }) => `${formatMinutes(start)} – ${formatMinutes(end)}`);
    return ranges.length > 0 ? ranges.join(', ') : 'Closed today';
  }

  const descriptions =
    place.regularOpeningHours?.weekdayDescriptions || place.currentOpeningHours?.weekdayDescriptions;
  if (Array.isArray(descriptions) && descriptions.length === 7) {
    const text = descriptions[(clock.day + 6) % 7]; // descriptions start on Monday
    const separator = text.indexOf(': ');
    return separator === -1 ? text : text.slice(separator + 2);
  }
  return null;
}

function detectDutyKind(place, intervals, clock, todayHours) {
  if (intervals.length > 0) {
    if (coversWholeWeek(intervals) || coversDay(intervals, clock.day * MIN_PER_DAY)) return '24h';
  } else if (todayHours && ALWAYS_OPEN_PATTERN.test(todayHours)) {
    return '24h';
  }

  const labelText = [place.name, place.category].filter(Boolean).join(' ');
  if (DUTY_KEYWORD_PATTERN.test(labelText)) return 'garde';

  if (intervals.length > 0 && isLateTonight(intervals, clock)) return 'late';
  return null;
}

/**
 * Evaluates a place against the current Morocco time.
 * status: 'open' | 'closed' | 'unknown'
 * duty.kind: '24h' | 'garde' | 'late' | null
 */
export function analyzePlace(place, date = new Date()) {
  const clock = getMoroccoClock(date);
  const intervals = periodsToIntervals(getSchedulePeriods(place));

  let status = 'unknown';
  if (intervals.length > 0) {
    status = isOpenAt(intervals, clock.weekMinute) ? 'open' : 'closed';
  } else if (typeof place.currentOpeningHours?.openNow === 'boolean') {
    status = place.currentOpeningHours.openNow ? 'open' : 'closed';
  }

  const todayHours = describeToday(place, intervals, clock);
  const kind = detectDutyKind(place, intervals, clock, todayHours);

  return {
    status,
    todayHours,
    duty: { isNightDuty: kind !== null, kind, label: kind ? DUTY_LABELS[kind] : '' },
  };
}
