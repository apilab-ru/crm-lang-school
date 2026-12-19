import { Component, OnInit, ViewChild } from '@angular/core';
import { Course, CourseData, Teacher } from '../../../api';
import { CoursesService } from '../courses.service';
import { filterByString } from '../../shared/utils/filters-utils';
import { CoursesEditComponent } from '../edit/edit.component';
import { NoticeService } from '../../shared/notice.service';
import { ConfirmService } from '../../core/services/confirm.service';
import { sortByName } from '../../shared/sort.utils';
import { Router } from '@angular/router';

@Component({
  selector: 'app-courses-list',
  templateUrl: './list.component.html',
})
export class CoursesListComponent implements OnInit {

  loading = false;

  list: CourseData[] = [];

  name: string;

  lang: string;

  sortByName = sortByName;

  @ViewChild(CoursesEditComponent) coursesEdit: CoursesEditComponent;

  constructor(
    private confirmService: ConfirmService,
    private coursesService: CoursesService,
    private notice: NoticeService,
    private router: Router,
  ) {
  }

  get listFromFilter(): Course[] {
    return this.list
      .filter(this.filterByName.bind(this))
      .filter(this.filterByLang.bind(this));
  }

  ngOnInit() {
    this.reload();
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

  openCourse(id: number): void {
    this.router.navigate(['courses', id]);
  }

  add(): void {
    this.coursesEdit.open();
  }

  edit(id: number): void {
    this.coursesEdit.open(this.list.find(it => it.id === id));
  }

  onSave(): void {
    this.reload();
  }

  delete(id: number): void {
    this.confirmService
      .confirm('Удалить?', 'Удалить')
      .subscribe(() => {
        this.coursesService.delete(id).subscribe(() => {
          this.reload();
          this.notice.complete('Курс удалён');
        });
      });
  }
}
