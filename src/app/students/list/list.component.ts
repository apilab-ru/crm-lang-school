import { Component, OnInit, ViewChild } from '@angular/core';
import { Category, DateDto, StudentData } from '../../api';
import { StudentService } from '../student.service';
import { Router } from '@angular/router';
import { filterByString } from '../../shared/utils/filters-utils';
import { StudentsEditComponent } from '../edit/edit.component';
import { NoticeService } from '../../shared/notice.service';
import { ConfirmService } from '../../core/services/confirm.service';
import { mergeMap } from 'rxjs/internal/operators';
import { SortFunction } from '../../shared/grid/utils';
import { DateService } from '../../core/date.service';
import { sortString } from '../../shared/sort.utils';

interface TableEvent {
  row: StudentData;
  type: string;
}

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

  @ViewChild(StudentsEditComponent) studentEdit: StudentsEditComponent;

  constructor(private studentService: StudentService,
              private router: Router,
              private noticeService: NoticeService,
              private dateService: DateService,
              private confirmService: ConfirmService) {
  }

  get listFromFilter(): StudentData[] {
    return this.students
      .filter(this.filterByName.bind(this))
      .filter(this.filterByPhone.bind(this));
  }

  ngOnInit(): void {
    this.reload();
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

  onClick(event: TableEvent): void {
    if (event.type === 'click') {
      this.router.navigate(['students', event.row.id]);
    }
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
        succes => {
          this.noticeService.complete('Ученик удалён');
          this.reload();
        },
        error => {
          this.noticeService.error('Ошибка удаления');
        }
      );
  }

  get dateSort(): SortFunction {
    return (a: DateDto, b: DateDto) => {
      return this.dateService.dateDtoCompare(a, b);
    };
  }

  get categorySort(): SortFunction {
    return (a: Category, b: Category) => {
      return sortString(a ? a.name : null, b ? b.name : null);
    };
  }
}
