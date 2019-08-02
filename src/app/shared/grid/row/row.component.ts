import { Component, HostBinding, Input, ViewEncapsulation } from '@angular/core';

@Component({
  selector: 'grid-row',
  templateUrl: './row.component.html',
})
export class RowComponent {

  @Input()
  @HostBinding('class.pointer') point;

  @HostBinding('class.grid__row') isMainClass = true;

}
