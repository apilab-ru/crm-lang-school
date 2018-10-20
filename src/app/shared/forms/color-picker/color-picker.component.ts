import { Component, HostBinding, OnDestroy, OnInit } from '@angular/core';
import { MatFieldBase } from '../mat-field-base';
import { ControlValueAccessor } from '@angular/forms';
import { MatFormFieldControl } from '@angular/material';

@Component({
  selector: 'app-color-picker',
  templateUrl: './color-picker.component.html',
  styleUrls: ['./color-picker.component.scss'],
  providers: [
    { provide: MatFormFieldControl, useExisting: ColorPickerComponent }
  ]
})
export class ColorPickerComponent
  extends MatFieldBase
  implements ControlValueAccessor, MatFormFieldControl<string>, OnDestroy {

  controlType = 'my-color-picker';

  protected _value: string;

  get value(): string {
    return this._value;
  }

  set value(value: string) {
    this._value = value;
    this.propagateChange(value);
    this.stateChanges.next();
  }

  @HostBinding() id = `my-color-picker-${ColorPickerComponent.nextId++}`;

}
