/**
 * The API sends dates and times as ISO 8601 strings (docs/api-spec.md §1.5). The application keeps
 * DateDto / TimeDto objects, which the date and time controls bind to. CrmHttpService converts
 * between the two forms with these functions.
 */

/** Response fields that hold a date, a time or a moment. Text in other fields is never converted. */
const WIRE_FIELDS = [
  'birthday',
  'employment_date',
  'date_start',
  'date_end',
  'date',
  'date_create',
  'date_change',
  'keys',
  'time',
  'time_start',
  'time_end'
];

const DATE = /^(\d{4})-(\d{2})-(\d{2})(?:T(\d{2}):(\d{2}):\d{2}\+00:00)?$/;

const TIME = /^(\d{2}):(\d{2})$/;

/** Replaces the strings of date and time fields in a response with objects. */
export function fromWire(value: any, field?: string): any {
  if (Array.isArray(value)) {
    return value.map(item => fromWire(item, field));
  }
  if (value !== null && typeof value === 'object') {
    const result = {};
    Object.keys(value).forEach(key => (result[key] = fromWire(value[key], key)));
    return result;
  }
  return typeof value === 'string' && WIRE_FIELDS.indexOf(field) !== -1 ? parse(value) : value;
}

/** Replaces the date and time objects in a request body with strings. */
export function toWire(value: any): any {
  if (Array.isArray(value)) {
    return value.map(toWire);
  }
  // Objects with their own JSON form (Date) and binary bodies stay as they are.
  if (
    value === null ||
    typeof value !== 'object' ||
    'toJSON' in value ||
    value instanceof Blob ||
    value instanceof FormData
  ) {
    return value;
  }

  const shape = Object.keys(value).sort().join();
  if (Object.keys(value).every(key => Number.isInteger(value[key]))) {
    if (shape === 'day,month,year') {
      return formatDate(value);
    }
    if (shape === 'hour,minute') {
      return formatTime(value);
    }
    if (shape === 'day,hour,minute,month,year') {
      return `${formatDate(value)}T${formatTime(value)}:00+00:00`;
    }
  }

  const result = {};
  Object.keys(value).forEach(key => (result[key] = toWire(value[key])));
  return result;
}

function parse(value: string): any {
  const time = TIME.exec(value);
  if (time) {
    return { hour: +time[1], minute: +time[2] };
  }

  const date = DATE.exec(value);
  if (!date) {
    return value;
  }
  const result = { year: +date[1], month: +date[2], day: +date[3] };
  return date[4] ? { ...result, hour: +date[4], minute: +date[5] } : result;
}

function formatDate(date: { year: number; month: number; day: number }): string {
  return `${pad(date.year, 4)}-${pad(date.month, 2)}-${pad(date.day, 2)}`;
}

function formatTime(time: { hour: number; minute: number }): string {
  return `${pad(time.hour, 2)}:${pad(time.minute, 2)}`;
}

function pad(value: number, length: number): string {
  return ('000' + value).slice(-length);
}
