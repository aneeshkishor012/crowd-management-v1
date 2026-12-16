
interface DateParts {
  year: number;
  month: number;
  day: number;
  hour: number;
  minute: number;
  second: number;
}

function getDateParts(date: Date, timeZone: string): DateParts {
  const formatter = new Intl.DateTimeFormat("en-US", {
    timeZone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hourCycle: "h23",
  });

  const values = Object.fromEntries(
    formatter
      .formatToParts(date)
      .filter((part) => part.type !== "literal")
      .map((part) => [part.type, Number(part.value)]),
  );

  return {
    year: values.year,
    month: values.month,
    day: values.day,
    hour: values.hour,
    minute: values.minute,
    second: values.second,
  };
}

function getTimeZoneOffset(
  timestamp: number,
  timeZone: string,
): number {
  const roundedTimestamp = Math.floor(timestamp / 1000) * 1000;

  const parts = getDateParts(
    new Date(roundedTimestamp),
    timeZone,
  );

  const localTimeAsUtc = Date.UTC(
    parts.year,
    parts.month - 1,
    parts.day,
    parts.hour,
    parts.minute,
    parts.second,
  );

  return localTimeAsUtc - roundedTimestamp;
}

function getZonedDateTimeUtc(
  parts: DateParts,
  timeZone: string,
): number {
  const localDateTimeAsUtc = Date.UTC(
    parts.year,
    parts.month - 1,
    parts.day,
    parts.hour,
    parts.minute,
    parts.second,
  );

  let estimate = localDateTimeAsUtc;

  // Recalculate the timezone offset around the target date.
  for (let attempt = 0; attempt < 4; attempt += 1) {
    const offset = getTimeZoneOffset(estimate, timeZone);
    estimate = localDateTimeAsUtc - offset;
  }

  return estimate;
}

function getZonedMidnightUtc(
  year: number,
  month: number,
  day: number,
  timeZone: string,
): number {
  return getZonedDateTimeUtc(
    { year, month, day, hour: 0, minute: 0, second: 0 },
    timeZone,
  );
}

export function getTodayUtcRange(
  timeZone: string,
  now: Date = new Date(),
) {
  const today = getDateParts(now, timeZone);

  const fromUtc = getZonedMidnightUtc(
    today.year,
    today.month,
    today.day,
    timeZone,
  );

  return {
    fromUtc,
    toUtc: now.getTime(),
  };
}

/*
 * Yesterday's range for a fair comparison with "today so far".
 *
 * It starts at yesterday's local midnight and ends at the same local
 * time of day as `now`, including across daylight-saving transitions.
 */
export function getYesterdayUtcRange(
  timeZone: string,
  now: Date = new Date(),
) {
  const today = getDateParts(now, timeZone);

  // Date.UTC normalises day 0 / negative days into the previous month.
  const previous = new Date(
    Date.UTC(today.year, today.month - 1, today.day - 1),
  );

  const yesterday = {
    year: previous.getUTCFullYear(),
    month: previous.getUTCMonth() + 1,
    day: previous.getUTCDate(),
    hour: today.hour,
    minute: today.minute,
    second: today.second,
  };

  const fromUtc = getZonedMidnightUtc(
    yesterday.year,
    yesterday.month,
    yesterday.day,
    timeZone,
  );

  return {
    fromUtc,
    toUtc:
      getZonedDateTimeUtc(yesterday, timeZone) +
      now.getUTCMilliseconds(),
  };
}
