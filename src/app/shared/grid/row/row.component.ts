import { Component, HostBinding, Input } from '@angular/core';

@Component({
  selector: 'grid-row',
  templateUrl: './row.component.html',
  styleUrls: ['./row.component.scss']
})
export class RowComponent {

  @Input()
  @HostBinding('class.pointer') point;

}
