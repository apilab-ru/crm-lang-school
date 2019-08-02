import { Component, HostBinding, ViewEncapsulation } from '@angular/core';

@Component({
  selector: 'grid-header',
  templateUrl: './header.component.html',
})
export class HeaderComponent {

  @HostBinding('class.grid__header') isMainClass = true;

}
