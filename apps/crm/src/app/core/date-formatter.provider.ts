import { CalendarDateFormatter, DateFormatterParams } from 'angular-calendar';
import { DatePipe } from '@angular/common';
import { getISOWeek, endOfWeek, startOfWeek } from 'date-fns';

export class CustomDateFormatter extends CalendarDateFormatter {
  public weekViewTitle({ date, locale }: DateFormatterParams): string {
    // const weekNumber: number = getISOWeek(date);
    const dayStartDate = startOfWeek(date, {
      weekStartsOn: 1
    });
    const dayEndDate = endOfWeek(date, {
      weekStartsOn: 1
    });

    const dayStart = new DatePipe(locale).transform(dayStartDate, 'dd.MM.yyyy', locale);
    const dayEnd = new DatePipe(locale).transform(dayEndDate, 'dd.MM.yyyy', locale);

    return `${dayStart} - ${dayEnd}`;
  }

  public dayViewHour({ date, locale }: DateFormatterParams): string {
    return new DatePipe(locale).transform(date, 'HH:mm', locale);
  }
}
