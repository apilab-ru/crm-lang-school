import { Component, ElementRef, HostBinding, Optional, Self } from '@angular/core';
import { MatFieldBase } from '../mat-field-base';
import { TimeDto } from '../../../../api';
import { FocusMonitor } from '@angular/cdk/a11y';
import { NgControl } from '@angular/forms';
import { DateService } from '../../../core/date.service';
import { MatFormFieldControl } from '@angular/material';

@Component({
  selector: 'app-time-edit',
  templateUrl: './time-edit.component.html',
  styleUrls: ['./time-edit.component.scss'],
  providers: [
    { provide: MatFormFieldControl, useExisting: TimeEditComponent }
  ]
})
export class TimeEditComponent extends MatFieldBase {

  controlType = 'my-time-edit';

  @HostBinding() id = `my-time-edit-${TimeEditComponent.nextId++}`;

  protected _value: TimeDto;

  private lastTime: string;

  constructor(@Optional() @Self() public ngControl: NgControl,
              protected fm: FocusMonitor,
              protected elRef: ElementRef,
              private dateService: DateService) {
    super(ngControl, fm, elRef);
  }

  get value(): TimeDto {
    return this._value;
  }

  set value(value: TimeDto) {
    this._value = value;
    this.stateChanges.next();
  }

  writeValue(value: TimeDto): void {
    this.lastTime = null;
    this.updateValue(value);
  }

  updateValue(value: TimeDto): void {
    this.value = value;
    this.propagateChange(value);
  }

  get preset() {
    return {
      mask: [/[0-9]/, /[0-9]/, ':', /[0-9]/, /[0-9]/],
      guide: true,
    };
  }

  get stringTime(): string {
    return (this.lastTime) ? this.lastTime : this.dateService.timeToString(this.value);
  }

  set stringTime(time: string) {
    if (!this.lastTime  || this.lastTime !== time) {
      this.lastTime = time;
      const timeDto = this.dateService.stringToTime(time);
      if (time && timeDto) {
        this.updateValue(timeDto);
      } else {
        this.updateValue(null);
      }
    }
  }
}
