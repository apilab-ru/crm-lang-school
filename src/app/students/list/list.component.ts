import { Component, OnInit, ViewChild } from '@angular/core';
import { Category, DateDto, Sex, STUDENT_TYPE_LIST, StudentData, StudentType } from '../../../api';
import { StudentService } from '../student.service';
import { Router } from '@angular/router';
import { filterByString } from '../../shared/utils/filters-utils';
import { StudentsEditComponent } from '../edit/edit.component';
import { NoticeService } from '../../shared/notice.service';
import { ConfirmService } from '../../core/services/confirm.service';
import { mergeMap } from 'rxjs/internal/operators';
import { SortFunction } from '../../shared/grid/utils';
import { DateService } from '../../core/date.service';
import { compareString } from '../../shared/sort.utils';
import { CategoriesService } from '../../core/services/categories.service';

@Component({
  selector: 'app-list',
  templateUrl: './list.component.html',
  styleUrls: ['./list.component.css']
})
export class StudentsListComponent implements OnInit {

  students: StudentData[] = [];

  name: string;

  phone: string;

  loading = true;

  categories: Category[];

  type: StudentType;

  sex: Sex;

  category: number;

  readonly typeList = STUDENT_TYPE_LIST;

  @ViewChild(StudentsEditComponent) private studentEdit: StudentsEditComponent;

  constructor(
    private studentService: StudentService,
    private router: Router,
    private noticeService: NoticeService,
    private dateService: DateService,
    private confirmService: ConfirmService,
    private categoriesService: CategoriesService
  ) {
  }

  get listFromFilter(): StudentData[] {
    return this.students
      .filter(this.filterByName.bind(this))
      .filter(this.filterBySex.bind(this))
      .filter(this.filterByCategory.bind(this))
      .filter(this.filterByType.bind(this))
      .filter(this.filterByPhone.bind(this));
  }

  get dateSort(): SortFunction {
    return (a: DateDto, b: DateDto) => {
      return this.dateService.dateDtoCompare(a, b);
    };
  }

  get categorySort(): SortFunction {
    return (a: Category, b: Category) => {
      return compareString(a ? a.name : null, b ? b.name : null);
    };
  }

  ngOnInit(): void {
    this.reload();

    this.categoriesService
      .getList()
      .subscribe(list => this.categories = list);
  }

  filterByName(item: StudentData): boolean {
    if (!this.name) {
      return true;
    }
    return filterByString(item.name, this.name);
  }

  filterByPhone(item: StudentData): boolean {
    if (!this.phone) {
      return true;
    }
    return filterByString(item.phone, this.phone);
  }

  filterBySex(item: StudentData): boolean {
    if (!this.sex) {
      return true;
    }
    return item.sex === this.sex;
  }

  filterByCategory(item: StudentData): boolean {
    if (!this.category) {
      return true;
    }
    return item.category_id === this.category;
  }

  filterByType(item: StudentData): boolean {
    if (!this.type) {
      return true;
    }
    return item.type === this.type;
  }

  reload(): void {
    this.loading = true;
    this.studentService
      .getListData()
      .subscribe(list => {
        this.students = list;
        this.loading = false;
      }, error => {
        this.loading = false;
      });
  }

  openStudent(id: number): void {
    this.router.navigate(['students', id]);
  }

  addStudent(): void {
    this.studentEdit.open();
  }

  editStudent(id: number): void {
    this.studentEdit.open(this.students.find(it => it.id === id));
  }

  onSave(): void {
    this.reload();
  }

  deleteStudent(id: number): void {
    this.confirmService
      .confirm('Удалить ученика?')
      .pipe(
        mergeMap(() => this.studentService.deleteStudent(id))
      )
      .subscribe(
        success => {
          this.noticeService.complete('Ученик удалён');
          this.reload();
        },
        error => {
          this.noticeService.error('Ошибка удаления');
        }
      );
  }
}
