import { ElementRef, HostBinding, Input, OnDestroy, Optional, Self } from '@angular/core';
import { FocusMonitor } from '@angular/cdk/a11y';
import { NgControl } from '@angular/forms';
import { coerceBooleanProperty } from '@angular/cdk/coercion';
import { Subject } from 'rxjs';
import { DateDto, TimeDto } from '../../../api';

type ChangeValueListener = (value: string) => void;
type TouchInputListener = () => void;

const NOOP = _ => {
};

export type valueType = string | TimeDto | DateDto;

export class MatFieldBase implements OnDestroy {

  static nextId = 0;
  controlType = 'custom-control';
  focused = false;
  stateChanges = new Subject<void>();
  errorState = false;
  @HostBinding('attr.aria-describedby') describedBy = '';
  protected propagateChange = NOOP;

  constructor(
    @Optional() @Self() public ngControl: NgControl,
    protected fm: FocusMonitor,
    protected elRef: ElementRef,
  ) {
    if (this.ngControl != null) {
      this.ngControl.valueAccessor = this;
    }

    fm.monitor(elRef.nativeElement, true).subscribe(origin => {
      this.focused = !!origin;
      this.stateChanges.next();
    });
  }

  get empty(): boolean {
    return !this.value;
  }

  @HostBinding('class.floating')
  get shouldLabelFloat() {
    return this.focused || !this.empty;
  }

  protected _value: valueType;

  get value(): valueType {
    return this._value;
  }

  set value(value: valueType) {
    this._value = value;
    this.stateChanges.next();
  }

  protected _placeholder: string;

  @Input()
  get placeholder() {
    return this._placeholder;
  }

  set placeholder(plh) {
    this._placeholder = plh;
    this.stateChanges.next();
  }

  protected _disabled = false;

  @Input()
  get disabled() {
    return this._disabled || this.ngControl.disabled;
  }

  set disabled(dis) {
    this._disabled = coerceBooleanProperty(dis);
    this.stateChanges.next();
  }

  protected _required = false;

  @Input()
  get required() {
    return this._required;
  }

  set required(req) {
    this._required = coerceBooleanProperty(req);
    this.stateChanges.next();
  }

  onContainerClick(event: MouseEvent) {
  }

  setDescribedByIds(ids: string[]) {
    this.describedBy = ids.join(' ');
  }

  writeValue(value: valueType): void {
    this.value = value;
  }

  updateValue(value: valueType): void {
    this.value = value;
    this.propagateChange(value);
  }

  registerOnChange(fn: ChangeValueListener): void {
    this.propagateChange = fn;
  }

  registerOnTouched(fb: TouchInputListener): void {
  }

  ngOnDestroy() {
    this.stateChanges.complete();
    this.fm.stopMonitoring(this.elRef.nativeElement);
  }

}
