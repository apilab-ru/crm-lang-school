import { Component, OnInit, ViewChild } from '@angular/core';
import { StudentData, Teacher } from '../../api';
import { TeachersService } from '../teachers.service';
import { TeachersEditComponent } from '../edit/edit.component';
import { filterByString } from '../../shared/utils/filters-utils';

interface TableEvent {
  row: Teacher;
  type: string;
}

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

  constructor(private teachersService: TeachersService) {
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

  onClick(event: TableEvent): void {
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
    this.teachersEdit.open(this.list.find(it => it.id === id));
  }

  onSave(): void {
    this.reload();
  }

  delete(id: number): void {
    if (confirm('Удалить педагога?')) {
      this.teachersService.delete(id).subscribe(() => this.reload());
    }
  }
}
