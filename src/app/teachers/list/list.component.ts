import { Component, OnInit } from '@angular/core';
import { Teacher, UserRole } from '../../api';

@Component({
  selector: 'app-list',
  templateUrl: './list.component.html',
  styleUrls: ['./list.component.scss']
})
export class TeachersListComponent implements OnInit {

  mock: Teacher[] = [
    {
      id: 1,
      name: 'Василий',
      role: UserRole.teacher,
      email: 'vasay@vasya.ru',
      info: 'Василий иванович',
      birthday: {
        year: 1960,
        month: 1,
        day: 14
      }
    }
  ];

  constructor() { }

  ngOnInit() {
  }

  get listFromFilter(): Teacher[] {
    return this.mock;
  }
}
