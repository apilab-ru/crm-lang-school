import { Component, OnInit } from '@angular/core';
import { Lang } from '../../api';

@Component({
  selector: 'app-langs-list',
  templateUrl: './list.component.html',
  styleUrls: ['./list.component.css']
})
export class LangsListComponent implements OnInit {

  loading = false;

  mock: Lang[] = [
    {
      id: 1,
      name: 'Английский',
    },
    {
      id: 2,
      name: 'Французский',
    }
  ];

  constructor() {
  }

  get listFromFilter(): Lang[] {
    return this.mock;
  }

  ngOnInit() {
  }

  onClick(event): void {}
}
