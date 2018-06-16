import { Component, OnInit } from '@angular/core';
import { Course, CourseData } from '../../api';
import { CoursesService } from '../courses.service';
import { filterByString } from '../../shared/utils/filters-utils';

@Component({
  selector: 'app-courses-list',
  templateUrl: './list.component.html',
  styleUrls: ['./list.component.css']
})
export class CoursesListComponent implements OnInit {

  loading = false;

  list: CourseData[] = [];

  name: string;

  lang: string;

  constructor(private coursesService: CoursesService) {
  }

  ngOnInit() {
    this.reload();
  }

  get listFromFilter(): Course[] {
    return this.list
      .filter(this.filterByName.bind(this))
      .filter(this.filterByLang.bind(this));
  }

  filterByName(item: CourseData): boolean {
    if (!this.name) {
      return true;
    }
    return filterByString(item.name, this.name);
  }

  filterByLang(item: CourseData): boolean {
    if (!this.lang) {
      return true;
    }
    return item.lang ? filterByString(item.lang.name, this.lang) : false;
  }

  reload(): void {
    this.loading = true;
    this.coursesService
      .getListData()
      .subscribe(list => {
        this.list = list;
        this.loading = false;
      }, error => {
        this.loading = false;
      });
  }

  onClick(event): void {
  }
}
