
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

function getZonedMidnightUtc(
  year: number,
  month: number,
  day: number,
  timeZone: string,
): number {
  const localMidnightAsUtc = Date.UTC(
    year,
    month - 1,
    day,
    0,
    0,
    0,
  );

  let estimate = localMidnightAsUtc;

  // Recalculate the timezone offset around the target date.
  for (let attempt = 0; attempt < 4; attempt += 1) {
    const offset = getTimeZoneOffset(estimate, timeZone);
    estimate = localMidnightAsUtc - offset;
  }

  return estimate;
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
