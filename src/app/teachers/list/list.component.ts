import { Component, OnInit, ViewChild } from '@angular/core';
import { DateDto, StudentData, Teacher } from '../../../api';
import { TeachersService } from '../teachers.service';
import { TeachersEditComponent } from '../edit/edit.component';
import { filterByString } from '../../shared/utils/filters-utils';
import { SpinnerService } from '../../core/spinner.service';
import { Router } from '@angular/router';
import { ConfirmService } from '../../core/services/confirm.service';
import { mergeMap, tap } from 'rxjs/internal/operators';
import { SortFunction } from '../../shared/grid/utils';
import { DateService } from '../../core/date.service';

@Component({
  selector: 'app-list',
  templateUrl: './list.component.html',
  styleUrls: ['./list.component.scss']
})
export class TeachersListComponent implements OnInit {

  loading = false;

  name: string;

  phone: string;

  list: Teacher[] = [];

  @ViewChild(TeachersEditComponent) teachersEdit: TeachersEditComponent;

  constructor(private teachersService: TeachersService,
              private confirmService: ConfirmService,
              private router: Router,
              private dateService: DateService,
              private spinner: SpinnerService) {
  }

  get listFromFilter(): Teacher[] {
    return this.list
      .filter(this.filterByName.bind(this))
      .filter(this.filterByPhone.bind(this));
  }

  ngOnInit(): void {
    this.reload();
  }

  reload(): void {
    this.teachersService
      .getList()
      .subscribe(list => this.list = list);
  }

  openTeacher(id: number): void {
    this.router.navigate(['teachers', id]);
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

  add(): void {
    this.teachersEdit.open();
  }

  edit(id: number): void {
    this.spinner.show();
    this.teachersService
      .loadTeacher(id)
      .subscribe(teacher => {
        this.teachersEdit.open(teacher);
      });
  }

  onSave(): void {
    this.reload();
  }

  delete(id: number): void {
    this.confirmService
      .confirm('Удалить педагога?', 'Удаление')
      .pipe(
        tap(() => this.spinner.show()),
        mergeMap(() => this.teachersService.delete(id)),
        tap(() => this.spinner.hide())
      )
      .subscribe(() => this.reload());
  }

  get dateSort(): SortFunction {
    return (a: DateDto, b: DateDto) => {
      return this.dateService.dateDtoCompare(a, b);
    };
  }
}
