import { Injectable } from '@angular/core';
import { DateDto, TimeDto } from '../../api';
import * as moment from 'moment';

export enum TimeUnit {
  YEAR,
  MONTH,
  DAY,
  HOUR,
  MINUTE
}

@Injectable({
  providedIn: 'root'
})
export class DateService {

  months = [
    'Январь',
    'Февраль',
    'Март',
    'Апрель',
    'Май',
    'Июнь',
    'Июль',
    'Август',
    'Сентябрь',
    'Октябрь',
    'Ноябрь',
    'Декабрь',
  ];

  private readonly minutesInHour = 60;

  getDateDtoFromString(date: string): DateDto {
    const [year, month, day] = date.split('-');
    return {
      day: day ? +day : null,
      month: month ? +month : null,
      year: year ? +year : null
    };
  }

  /**
   *  return 1 если dateBig > dateSmall, если dateSmall > dateBig -1, 0 если эквивалентны
   * */
  dateDtoCompare(dateBig: DateDto, dateSmall: DateDto): number {
    if (!dateBig && !dateSmall) {
      return 0;
    }

    if (!dateBig || !dateSmall) {
      return dateBig ? 1 : -1;
    }

    if (this.isSameDateDto(dateBig, dateSmall)) {
      return 0;
    }

    if (this.getDateFromDto(dateBig) > this.getDateFromDto(dateSmall)) {
      return 1;
    } else {
      return this.dateDtoEq(dateBig, dateSmall) ? 0 : -1;
    }
  }

  isSameDateDto(d1: DateDto, d2: DateDto): boolean {
    if (!d1 || !d2) {
      return null;
    }
    return d1.year === d2.year && d1.month === d2.month && d1.day === d2.day;
  }

  getDateFromDto(dateDto: DateDto, time?: TimeDto): Date {
    if (!dateDto) {
      return null;
    }

    const hour = time ? time.hour : 0;

    const minute = time ? time.minute : 0;

    return new Date(dateDto.year,
      dateDto.month - 1,
      dateDto.day,
      hour,
      minute);
  }

  dateDtoEq(dateOne: DateDto, dateTwo: DateDto): boolean {
    return (dateOne) && (dateTwo) && (dateOne.year === dateTwo.year
      && dateOne.month === dateTwo.month
      && dateOne.day === dateTwo.day);
  }

  getStringFromMoment(date: moment.Moment): string {
    return date.format('DD.MM.YYYY');
  }

  getStringFromDto(date: DateDto, padStr: boolean = false): string {
    if (!date || !date.day || !date.month || !date.year) {
      return null;
    }

    let day = date.day.toString();
    let month = date.month.toString();
    if (padStr) {
      day = day.padStart(2, '0');
      month = month.padStart(2, '0');
    }

    return `${day}.${month}.${date.year}`;
  }

  getIsoDate(date: DateDto): string {
    if (!date || !date.day || !date.month || !date.year) {
      return null;
    }
    return `${date.year}-${date.month}-${date.day}`;
  }

  getPadString(num: string | number, length: number = 2, template: string = '0'): string {
    let numString;
    if (typeof num === 'number') {
      numString = num.toString();
    } else {
      numString = num;
    }
    return numString.padStart(length, template);
  }

  getDtoFromDate(date: Date): DateDto {
    return {
      year: date.getFullYear(),
      month: date.getMonth() + 1,
      day: date.getDate(),
    };
  }

  getDtoNow(): DateDto {
    return this.getDtoFromDate(new Date());
  }

  timeToString(time: TimeDto): string {
    if (!time) {
      return '';
    }
    const minuteStrRequiredLength = 2;
    const hour = time.hour.toString().padStart(minuteStrRequiredLength, '0');
    const minute = time.minute.toString().padStart(minuteStrRequiredLength, '0');
    return `${hour}:${minute}`;
  }

  getTimeNow(): TimeDto {
    const date = new Date();
    return {
      hour: date.getHours(),
      minute: date.getMinutes()
    };
  }

  stringToTime(time: string): TimeDto {
    if (!time) {
      return null;
    }
    const [hour, minute] = time.split(':');

    if (!hour || !minute) {
      return null;
    }

    return {
      hour: +hour,
      minute: +minute,
    };
  }

  getDayWeek(date: Date): number {
    let week = date.getDay();
    if (week === 0) {
      week = 7;
    }
    return week;
  }

  getWeekdayFromDateDto(dateDto: DateDto): number {
    return this.jsDateDayToDateDtoDay(
      this.getDateFromDto(dateDto).getDay(),
    );
  }

  /**
   * Js Date days: 0 - воскресенье, .. , 6 - суббота
   * REST DateDto days: 1 - понедельник, .. , 7 - воскресенье
   */
  jsDateDayToDateDtoDay(jsDay: number): number {

    const monday = 1;
    const tuesday = 2;
    const wednesday = 3;
    const thursday = 4;
    const friday = 5;
    const saturday = 6;
    const sunday = 7;

    const dayMapping = [sunday, monday, tuesday, wednesday, thursday, friday, saturday];

    return dayMapping[jsDay];
  }

  getDtoFromWeek(week: number, date?: Date): DateDto {
    if (!date) {
      date = new Date();
    }

    const day = this.getDayWeek(date);

    const diff = week - day;

    date.setDate(date.getDate() + diff);

    return this.getDtoFromDate(date);
  }

  /**
   *  return 1 если timeBig > TimeDto, если TimeDto > timeBig -1, 0 если эквивалентны
   *  NULL - если одно из них NULL
   * */
  timeDtoCompare(timeBig: TimeDto, timeSmall: TimeDto): number {
    if (!timeBig && !timeSmall) {
      return 0;
    }

    if (!timeBig || !timeSmall) {
      return null;
    }

    if (this.isSameTimeDto(timeBig, timeSmall)) {
      return 0;
    }

    const minutesBig = this.getMinutesFromTimeDto(timeBig);
    const minutesSmall = this.getMinutesFromTimeDto(timeSmall);

    return (minutesBig > minutesSmall) ? 1 : -1;
  }

  isSameTimeDto(t1: TimeDto, t2: TimeDto): boolean {
    return t1.hour === t2.hour && t1.minute === t2.minute;
  }

  getMinutesFromTimeDto(timeDto: TimeDto): number {
    return timeDto.hour * this.minutesInHour + timeDto.minute;
  }

  getTimeDtoFromMinutes(minutes: number): TimeDto {
    const hour = Math.floor(minutes / this.minutesInHour);
    return {
      hour,
      minute: minutes - (hour * this.minutesInHour)
    };
  }

  add(date: DateDto, amount: number, component: TimeUnit): DateDto {
    const jsDate = this.getDateFromDto(date);
    switch (component) {
      case TimeUnit.YEAR:
        jsDate.setFullYear(jsDate.getFullYear() + amount);
        break;

      case TimeUnit.MONTH:
        jsDate.setMonth(jsDate.getMonth() + amount);
        break;

      case TimeUnit.DAY:
        jsDate.setDate(jsDate.getDate() + amount);
        break;

      case TimeUnit.HOUR:
        jsDate.setHours(jsDate.getHours() + amount);
        break;

      case TimeUnit.MINUTE:
        jsDate.setMinutes(jsDate.getMinutes() + amount);
        break;
    }

    return this.getDtoFromDate(jsDate);
  }

}
