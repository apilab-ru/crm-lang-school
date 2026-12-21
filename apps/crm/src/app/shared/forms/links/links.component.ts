import { Component, forwardRef } from '@angular/core';
import { Link } from '../../../../api';
import { ControlValueAccessor, NG_VALUE_ACCESSOR } from '@angular/forms';

const NOOP = _ => {
};

@Component({
  selector: 'app-links',
  templateUrl: './links.component.html',
  styleUrls: ['./links.component.scss'],
  providers: [
    { provide: NG_VALUE_ACCESSOR, useExisting: forwardRef(() => LinksComponent), multi: true },
  ]
})
export class LinksComponent implements ControlValueAccessor {

  links: Link[] = [];

  private propagateChange = NOOP;

  registerOnChange(fn): void {
    this.propagateChange = fn;
  }

  registerOnTouched(fb): void {
  }

  writeValue(value: Link[]): void {
    this.links = value;
  }

  update(): void {
    this.propagateChange(this.links);
  }

  addLink(): void {
    this.links.push({
      id: null,
      name: '',
      link: ''
    });

    this.propagateChange(this.links);
  }

  removeLink(index: number): void {
    this.links.splice(index, 1);
    this.propagateChange(this.links);
  }

}
