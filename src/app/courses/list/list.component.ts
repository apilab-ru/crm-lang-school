import { Component, OnInit } from '@angular/core';
import { Course } from '../../api';

@Component({
  selector: 'app-courses-list',
  templateUrl: './list.component.html',
  styleUrls: ['./list.component.css']
})
export class CoursesListComponent implements OnInit {

  loading = false;

  mock: Course[] = [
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

  get listFromFilter(): Course[] {
    return this.mock;
  }

  ngOnInit() {
  }

  onClick(event): void {}
}
