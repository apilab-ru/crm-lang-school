import { Component, ElementRef, HostBinding, OnDestroy, ViewChild } from '@angular/core';
import { ControlValueAccessor} from '@angular/forms';
import { MatFormFieldControl } from '@angular/material';
import { MatFieldBase } from '../mat-field-base';

@Component({
  selector: 'app-textarea',
  templateUrl: './textarea.component.html',
  styleUrls: ['./textarea.component.scss'],
  providers: [
    { provide: MatFormFieldControl, useExisting: TextareaComponent }
  ]
})
export class TextareaComponent
  extends MatFieldBase
  implements ControlValueAccessor, MatFormFieldControl<string>, OnDestroy {

  controlType = 'my-text-area';

  protected _value: string;

  get value(): string {
    return this._value;
  }

  set value(value: string) {
    this._value = value;
    this.propagateChange(value);
    this.stateChanges.next();
  }

  @HostBinding() id = `my-tel-input-${TextareaComponent.nextId++}`;

  @ViewChild('textarea') private textarea: ElementRef;

  insertInCursorPosition(value: string): void {
    const position = this.textarea.nativeElement.selectionStart;
    if (!this.value) {
      this.value = '';
    }
    this.value = this.value.substr(0, position) + value + this.value.substr(position);
  }
}
