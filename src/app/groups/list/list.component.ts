import { Component, OnInit, ViewChild } from '@angular/core';
import { GroupData } from '../../api';
import { GroupsService, GroupStatuses } from '../groups.service';
import { filterByString } from '../../shared/utils/filters-utils';
import { GroupsEditComponent } from '../edit/edit.component';

@Component({
  selector: 'app-list',
  templateUrl: './list.component.html',
  styleUrls: ['./list.component.css']
})
export class GroupsListComponent implements OnInit {

  loading = false;

  groups: GroupData[] = [];

  name: string;

  teacher: string;

  statuses = GroupStatuses;

  @ViewChild(GroupsEditComponent) groupEdit: GroupsEditComponent;

  constructor(private groupsService: GroupsService) {
  }

  get listFromFilter(): GroupData[] {
    return this.groups
      .filter(this.filterByName.bind(this))
      .filter(this.filterByTeacher.bind(this));
  }

  ngOnInit(): void {
    this.reload();
  }

  filterByName(item: GroupData): boolean {
    if (!this.name) {
      return true;
    }
    return filterByString(item.name, this.name);
  }

  filterByTeacher(item: GroupData): boolean {
    if (!this.teacher) {
      return true;
    }
    return item.teacher ? filterByString(item.teacher.name, this.teacher) : false;
  }

  reload(): void {
    this.loading = true;
    this.groupsService
      .getListData()
      .subscribe(list => {
        this.groups = list;
        this.loading = false;
      }, () => {
        this.loading = false;
      });
  }

  add(): void {
    this.groupEdit.open();
  }

  onSave(): void {
    this.reload();
  }

  onClick(event): void {
  }

  edit(id: number): void {
    this.groupEdit.open(this.groups.find(it => it.id === id));
  }

  delete(id: number): void {
    if (confirm('Удалить группу?')) {
      this.groupsService
        .delete(id)
        .subscribe(() => this.reload());
    }
  }
}
