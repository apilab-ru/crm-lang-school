import { CalendarDateFormatter, DateFormatterParams } from 'angular-calendar';
import { DatePipe } from '@angular/common';
import { endOfWeek, startOfWeek } from 'date-fns';
import { LayoutService } from './services/layout.service';
import * as moment from 'moment';

declare global {
  interface Window {
    layoutService: LayoutService;
  }
}

export class CustomDateFormatter extends CalendarDateFormatter {

  get layoutService(): LayoutService {
    return window.layoutService;
  }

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

  weekViewColumnHeader({ date, locale }: DateFormatterParams): string {
    return !this.layoutService.isMobile
      ? super.weekViewColumnHeader({ date, locale })
      : moment(date, null, 'ru').format('dd');
  }

  weekViewColumnSubHeader({date, locale}: DateFormatterParams): string {
    return !this.layoutService.isMobile
      ? super.weekViewColumnHeader({ date, locale })
      : moment(date, null, 'ru').format('DD');
  }

  monthViewColumnHeader({date, locale}: DateFormatterParams) {
    return !this.layoutService.isMobile
      ? super.monthViewColumnHeader({ date, locale })
      : moment(date, null, 'ru').format('dd');
  }
}
