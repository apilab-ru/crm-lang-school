import { Component, forwardRef, Input, OnInit } from '@angular/core';
import { ControlValueAccessor, NG_VALUE_ACCESSOR } from '@angular/forms';
import { DateDto } from '../../../api';
import { DateService } from '../../../core/date.service';

const NOOP = _ => {
};
type ChangeValueListener = (value: DateDto) => void;
type TouchInputListener = () => void;

@Component({
  selector: 'app-datepicker',
  templateUrl: './datepicker.component.html',
  styleUrls: ['./datepicker.component.scss'],
  providers: [
    { provide: NG_VALUE_ACCESSOR, useExisting: forwardRef(() => DatepickerComponent), multi: true },
  ]
})
export class DatepickerComponent  implements ControlValueAccessor  {

  @Input() placeholder = '';

  value: DateDto;

  private lastStringDate = null;

  private propagateChange = NOOP;

  constructor(private dateService: DateService) { }

  writeValue(value: DateDto): void {
    this.value = value;
  }

  registerOnChange(fn: ChangeValueListener): void {
    this.propagateChange = fn;
  }

  registerOnTouched(fn: TouchInputListener): void {
  }

  get stringDate(): string {
    if (this.lastStringDate) {
      const date = this.dateService.getDateDtoFromString(this.lastStringDate);
      if (this.dateService.dateDtoCompare(date, this.value) === 0) {
        return this.lastStringDate;
      }
    }
    return this.dateService.getStringFromDto(this.value);
  }

  set stringDate(date: string) {
    if (date) {
      if (date !== this.lastStringDate) {
        this.lastStringDate = date;
        const dateDto = this.dateService.getDateDtoFromString(date);
        this.value = dateDto;
        this.updateValue(dateDto);
      }
    } else {
      this.value = null;
      this.lastStringDate = null;
      this.updateValue(null);
    }
  }

  updateValue(value: DateDto): void {
    setTimeout(() => {
      this.propagateChange(value);
    });
  }

}
