import { Pipe, PipeTransform } from '@angular/core';
import { DateDto } from '../../../api';

@Pipe({
  name: 'appDate'
})
export class AppDatePipe implements PipeTransform {

  constructor() {
  }

  transform(dateDto: DateDto, format: string = 'dd MMMM yyyy'): string {
    if (!dateDto) {
      return '';
    }
    return `${dateDto.day}.${dateDto.month}.${dateDto.year}`;
  }

}
