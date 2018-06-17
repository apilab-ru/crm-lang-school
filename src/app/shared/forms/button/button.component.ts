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
export class ButtonComponent implements OnInit {

  @Input() type: string = 'submit';

  @Input() subtype: ButtonSubtype = ButtonSubtype.primary;

  @Input() icon: string;

  constructor() { }

  ngOnInit() {
  }

}
