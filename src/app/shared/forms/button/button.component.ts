import { Component, Input, OnInit } from '@angular/core';

export enum ButtonSubtype {
  primary = 'primary',
  success = 'success',
  info = 'info',
  danger = 'danger',
  warning = 'warning'
}

@Component({
  selector: 'app-button',
  templateUrl: './button.component.html',
  styleUrls: ['./button.component.scss']
})
export class ButtonComponent {

  @Input() type = 'submit';

  @Input() disabled = false;

  @Input() subtype: ButtonSubtype = ButtonSubtype.primary;

  @Input() icon: string;

}
