import { Component, forwardRef, HostBinding, HostListener, Input } from '@angular/core';
import { ControlValueAccessor, NG_VALUE_ACCESSOR } from '@angular/forms';

const NOOP = _ => {
};

type ChangeValueListener = (value: string) => void;
type TouchInputListener = () => void;

@Component({
  selector: 'app-input',
  templateUrl: './input.component.html',
  styleUrls: ['./input.component.scss'],
  providers: [
    { provide: NG_VALUE_ACCESSOR, useExisting: forwardRef(() => AppInputComponent), multi: true },
  ]
})
export class AppInputComponent implements ControlValueAccessor {

  value: string;

  error: string;

  @Input() type: string = 'text';

  @Input() placeholder: string = '';

  @Input() icon: string = null;

  private propagateChange = NOOP;

  constructor() {
  }

  get classIcon(): string {
    return `glyphicon-${this.icon}`;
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
