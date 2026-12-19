import { Component, forwardRef } from '@angular/core';
import { ControlValueAccessor, NG_VALUE_ACCESSOR } from '@angular/forms';

type CheckboxValueChangeListener = (value: boolean) => void;
type CheckboxTouchListener = () => void;
const NOOP = _ => {
};

@Component({
  selector: 'app-checkbox',
  templateUrl: './checkbox.component.html',
  styleUrls: ['./checkbox.component.scss'],
  providers: [
    { provide: NG_VALUE_ACCESSOR, useExisting: forwardRef(() => AppCheckboxComponent), multi: true }
  ]
})
export class AppCheckboxComponent implements ControlValueAccessor {

  disabled = false;

  private propagateChange = NOOP;

  private _checkboxValue: boolean = false;

  get checkboxValue(): boolean {
    return this._checkboxValue;
  }

  set checkboxValue(value: boolean) {
    this._checkboxValue = value;
    this.propagateChange(value);
  }

  writeValue(value: boolean): void {
    if (typeof value !== 'undefined') {
      setTimeout(() => this.checkboxValue = value);
    }
  }

  registerOnChange(fn: CheckboxValueChangeListener): void {
    this.propagateChange = fn;
  }

  registerOnTouched(fn: CheckboxTouchListener): void {
  }

  setDisabledState(isDisabled: boolean): void {
    this.disabled = isDisabled;
  }

}
