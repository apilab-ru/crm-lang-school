import { Pipe, PipeTransform } from '@angular/core';
import { DateDto } from '../../../api';

@Pipe({
  name: 'appDate'
})
export class AppDatePipe implements PipeTransform {

  transform(dateDto: DateDto, format: string = 'dd MMMM yyyy'): string {
    if (!dateDto) {
      return '';
    }
    return `${this.padStart(dateDto.day)}.${this.padStart(dateDto.month)}.${dateDto.year}`;
  }

  padStart(num: number): string {
    return (num + '').padStart(2, '0');
  }

}
