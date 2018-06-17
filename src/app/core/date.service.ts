import { Injectable } from '@angular/core';
import { DateDto, TimeDto } from '../api';

@Injectable({
  providedIn: 'root'
})
export class DateService {

  constructor() {
  }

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
   *  NULL - если одно из них NULL
   * */
  dateDtoCompare(dateBig: DateDto, dateSmall: DateDto): number {
    if (!dateBig && !dateSmall) {
      return 0;
    }

    if (!dateBig || !dateSmall) {
      return null;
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

  getStringFromDto(date: DateDto): string {
    if (!date || !date.day || !date.month || !date.year) {
      return null;
    }
    return `${date.year}-${this.getPadString(date.month - 1)}-${this.getPadString(date.day)}`;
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

  getDtoFromWeek(week: number, date?: Date): DateDto {
    if (!date) {
      date = new Date();
    }

    const day = this.getDayWeek(date);

    const diff = week - day;

    date.setDate(date.getDate() + diff);

    return this.getDtoFromDate(date);
  }

}
