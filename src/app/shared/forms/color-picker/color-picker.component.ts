import { Component, ElementRef, HostBinding, OnDestroy, Optional, Self, ViewEncapsulation } from '@angular/core';
import { MatFieldBase } from '../mat-field-base';
import { ControlValueAccessor, NgControl } from '@angular/forms';
import { MatFormFieldControl } from '@angular/material';
import { LayoutService } from '../../../core/services/layout.service';
import { FocusMonitor } from '@angular/cdk/a11y';

enum ColorPickerPosition {
  RIGHT = 'right',
  LEFT = 'left',
  TOP = 'top',
  BOTTOM = 'bottom'
}

@Component({
  selector: 'app-color-picker',
  templateUrl: './color-picker.component.html',
  styleUrls: ['./color-picker.component.scss'],
  providers: [
    { provide: MatFormFieldControl, useExisting: ColorPickerComponent }
  ],
  encapsulation: ViewEncapsulation.None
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

  get position(): ColorPickerPosition {
    return this.layoutService.isMobile ? ColorPickerPosition.TOP : ColorPickerPosition.RIGHT;
  }

  get offset(): string {
    return 'top: 50px';
  }

  @HostBinding() id = `my-color-picker-${ColorPickerComponent.nextId++}`;

  constructor(
    @Optional() @Self() public ngControl: NgControl,
    protected fm: FocusMonitor,
    protected elRef: ElementRef,
    private layoutService: LayoutService
  ) {
    super(ngControl, fm, elRef);
  }

}
