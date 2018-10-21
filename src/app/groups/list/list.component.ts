import { Component, OnInit, ViewChild } from '@angular/core';
import { DateDto, Entity, GroupData } from '../../api';
import { GroupsService, GroupStatuses } from '../groups.service';
import { filterByString } from '../../shared/utils/filters-utils';
import { GroupsEditComponent } from '../edit/edit.component';
import { Router } from '@angular/router';
import { mergeMap } from 'rxjs/internal/operators';
import { ConfirmService } from '../../core/services/confirm.service';
import { SortFunction } from '../../shared/grid/utils';
import { DateService } from '../../core/date.service';
import { compareString } from '../../shared/sort.utils';

@Component({
  selector: 'app-list',
  templateUrl: './list.component.html',
  styleUrls: ['./list.component.scss']
})
export class GroupsListComponent implements OnInit {

  loading = false;

  groups: GroupData[] = [];

  name: string;

  teacher: string;

  statuses = GroupStatuses;

  @ViewChild(GroupsEditComponent) groupEdit: GroupsEditComponent;

  constructor(
    private groupsService: GroupsService,
    private confirmService: ConfirmService,
    private router: Router,
    private dateService: DateService,
  ) {
  }

  get listFromFilter(): GroupData[] {
    return this.groups
      .filter(this.filterByName.bind(this))
      .filter(this.filterByTeacher.bind(this));
  }

  get dateSort(): SortFunction {
    return (a: DateDto, b: DateDto) => {
      return this.dateService.dateDtoCompare(a, b);
    };
  }

  get sortByName(): SortFunction {
    return (a: Entity, b: Entity) => {
      return compareString(a.name, b.name);
    };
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
      .getList()
      .pipe(
        mergeMap(list => this.groupsService.getListData(list))
      )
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

  openGroup(id: number): void {
    this.router.navigate(['groups', id]);
  }

  edit(id: number): void {
    this.groupEdit.open(this.groups.find(it => it.id === id));
  }

  delete(id: number): void {
    this.confirmService
      .confirm('Удалить группу?')
      .pipe(mergeMap(() => this.groupsService.delete(id)))
      .subscribe(() => this.reload());
  }
}
