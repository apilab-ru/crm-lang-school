import { Component, HostBinding, Input } from '@angular/core';

@Component({
  selector: 'grid-row',
  templateUrl: './row.component.html',
  styleUrls: ['./row.component.scss']
})
export class RowComponent {
  @HostBinding('class.point')
  @Input()
  point = false;

  @HostBinding('class.multiline')
  @Input()
  multiline = false;
}
