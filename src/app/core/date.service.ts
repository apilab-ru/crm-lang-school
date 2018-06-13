import { Injectable } from '@angular/core';
import { DateDto } from '../api';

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

  getDateFromDto(dateDto: DateDto): Date {
    if (!dateDto) {
      return null;
    }
    return new Date(dateDto.year,
      dateDto.month - 1,
      dateDto.day);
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

}
