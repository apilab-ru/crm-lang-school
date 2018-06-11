import { Component, Input, OnInit } from '@angular/core';

@Component({
  selector: 'app-button',
  templateUrl: './button.component.html',
  styleUrls: ['./button.component.scss']
})
export class ButtonComponent implements OnInit {

  @Input() type: string = 'submit';

  @Input() subtype: string = 'primary';

  @Input() icon: string;

  constructor() { }

  ngOnInit() {
  }

}
