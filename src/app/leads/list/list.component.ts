import { Component, OnInit } from '@angular/core';
import { Lead } from '../../api';

@Component({
  selector: 'app-list',
  templateUrl: './list.component.html',
  styleUrls: ['./list.component.css']
})
export class LeadsListComponent implements OnInit {

  loading = false;

  mock: Lead[] = [
    {
      id: 1,
      name: 'Максим',
      source_id: 0,
      email: 'maks@maks.ru',
      comment: 'Максим'
    },
    {
      id: 1,
      name: 'Иван',
      source_id: 1,
      email: 'ivan@ivan.ru',
      comment: 'Иван'
    }
  ];

  constructor() {
  }

  get listFromFilter(): Lead[] {
    return this.mock;
  }

  ngOnInit() {
  }

  onClick(event): void {}
}
