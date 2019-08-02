import { Component, ElementRef, HostBinding, Input, Optional, Self, ViewEncapsulation } from '@angular/core';
import { ControlValueAccessor, NgControl } from '@angular/forms';
import { DateDto } from '../../../../api';
import { DateService } from '../../../core/date.service';
import { DateAdapter, MAT_DATE_FORMATS, MAT_DATE_LOCALE, MatFormFieldControl } from '@angular/material';
import { MAT_MOMENT_DATE_FORMATS, MomentDateAdapter } from '@angular/material-moment-adapter';
import { MatFieldBase } from '../mat-field-base';
import { FocusMonitor } from '@angular/cdk/a11y';
import * as moment from 'moment';

export type CheckDateFunction = (date: moment.Moment) => boolean;

@Component({
  selector: 'app-datepicker',
  templateUrl: './datepicker.component.html',
  styleUrls: ['./datepicker.component.scss'],
  providers: [
    { provide: MatFormFieldControl, useExisting: DatepickerComponent },
    { provide: MAT_DATE_LOCALE, useValue: 'ru' },
    { provide: DateAdapter, useClass: MomentDateAdapter, deps: [MAT_DATE_LOCALE] },
    { provide: MAT_DATE_FORMATS, useValue: MAT_MOMENT_DATE_FORMATS }
  ],
  encapsulation: ViewEncapsulation.None
})
export class DatepickerComponent extends MatFieldBase implements ControlValueAccessor  {

  @Input() placeholder = '';

  value: DateDto;

  controlType = 'my-date-picker';

  @Input() opened = false;

  @Input() checkDate: CheckDateFunction;

  @HostBinding() id = `mmy-date-picker-${DatepickerComponent.nextId++}`;

  protected lastStringDate: moment.Moment = null;

  constructor(private dateService: DateService,
              @Optional() @Self() public ngControl: NgControl,
              protected fm: FocusMonitor,
              protected elRef: ElementRef) {
    super(ngControl, fm, elRef);
  }

  writeValue(value: DateDto): void {
    this.value = value;
    this.lastStringDate = null;
  }

  get stringDate(): moment.Moment {
    if (!this.value) {
      return null;
    }
    if (!this.lastStringDate) {
      this.lastStringDate = moment( this.dateService.getDateFromDto(this.value) );
    }
    return this.lastStringDate;
  }

  set stringDate(date: moment.Moment) {
    this.lastStringDate = date;
    if (date) {
      const dateDto = {
        year: date.year(),
        month: date.month() + 1,
        day: date.date()
      };
      this.value = dateDto;
      this.updateValue(dateDto);
    } else {
      this.value = null;
      this.updateValue(null);
    }
  }

  updateValue(value: DateDto): void {
    setTimeout(() => {
      this.propagateChange(value);
    });
  }

  get dateClass(): (date: moment.Moment) => string {
    return (date: moment.Moment) => {
      return this.checkDate
        ? (this.checkDate(date) ? 'highlight-date' : null)
        : null;
    };
  }

}
