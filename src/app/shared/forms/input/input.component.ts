import { Component, forwardRef, HostBinding, HostListener, Input } from '@angular/core';
import { ControlValueAccessor, NG_VALUE_ACCESSOR } from '@angular/forms';
import { MatFieldBase } from '../mat-field-base';
import { MatFormFieldControl } from '@angular/material';

const NOOP = _ => {
};

type ChangeValueListener = (value: string) => void;
type TouchInputListener = () => void;

@Component({
  selector: 'app-input',
  templateUrl: './input.component.html',
  styleUrls: ['./input.component.scss'],
  providers: [
    { provide: MatFormFieldControl, useExisting: AppInputComponent },
  ]
})
export class AppInputComponent extends MatFieldBase implements ControlValueAccessor {

  value: string;

  error: string;

  @Input() type = 'text';

  @Input() placeholder = '';

  @Input() icon: string = null;

  protected propagateChange = NOOP;

  get classIcon(): string {
    return `icon-${this.icon}`;
  }

  writeValue(value: string): void {
    this.value = value;
  }

  @HostBinding('class.include-icon') get includeIcon(): boolean {
    return !!this.icon;
  }

  @HostListener('input') update(): void {
    this.updateValue(this.value);
  }

  updateValue(value: string): void {
    this.value = value;
    this.propagateChange(value);
  }

  registerOnChange(fn: ChangeValueListener): void {
    this.propagateChange = fn;
  }

  registerOnTouched(fb: TouchInputListener): void {
  }

}
