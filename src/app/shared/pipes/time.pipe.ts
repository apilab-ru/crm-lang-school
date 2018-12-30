import { Pipe, PipeTransform } from '@angular/core';
import { DateService } from '../../core/date.service';
import { TimeDto } from '../../../api';

@Pipe({
  name: 'appTime'
})
export class TimePipe implements PipeTransform {

  constructor(private dateService: DateService) {
  }

  transform(value: TimeDto): string {
    return this.dateService.timeToString(value);
  }

}
