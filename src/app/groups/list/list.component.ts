import { Component, OnInit, ViewChild } from '@angular/core';
import { DateDto, GroupData } from '../../../api';
import { GroupsService } from '../../core/services/groups.service';
import { filterByString } from '../../shared/utils/filters-utils';
import { GroupsEditComponent } from '../edit/edit.component';
import { Router } from '@angular/router';
import { mergeMap } from 'rxjs/internal/operators';
import { ConfirmService } from '../../core/services/confirm.service';
import { SortFunction } from '../../shared/grid/utils';
import { DateService } from '../../core/date.service';
import { sortByName } from '../../shared/sort.utils';
import { GroupStatusEnum, GroupStatuses } from '../group.statuses';
import { SpinnerService } from '../../core/spinner.service';
import { FilterQueryService } from '../../core/services/filter-query.service';
import { FormBuilder, FormGroup } from '@angular/forms';
import { GridComponent } from '../../shared/grid/grid.component';
import { GridState } from '../../shared/grid/interfaces';
import { LayoutService } from '../../core/services/layout.service';

enum GroupStatus {
  active = 'active',
  archive = 'archive'
}

interface Filter {
  name: string;
  teacher: string;
  status: GroupStatus;
}

@Component({
  selector: 'app-list',
  templateUrl: './list.component.html',
  styleUrls: ['./list.component.scss'],
  providers: [
    FilterQueryService
  ]
})
export class GroupsListComponent implements OnInit {

  loading = false;

  groups: GroupData[] = [];
  listFromFilter: GroupData[];
  form: FormGroup;

  statuses = GroupStatuses;
  state: GridState;
  sortByName = sortByName;

  private readonly baseFilter = {
    status: GroupStatus.active,
    name: '',
    teacher: ''
  };

  @ViewChild(GroupsEditComponent) private groupEdit: GroupsEditComponent;
  @ViewChild(GridComponent) private grid: GridComponent<GroupData>;

  constructor(
    private groupsService: GroupsService,
    private confirmService: ConfirmService,
    private router: Router,
    private dateService: DateService,
    private spinner: SpinnerService,
    private fb: FormBuilder,
    private filterQueryService: FilterQueryService<Filter>,
    private layoutService: LayoutService,
  ) {
    this.form = this.fb.group(this.baseFilter);
  }

  get dateSort(): SortFunction {
    return (a: DateDto, b: DateDto) => {
      return this.dateService.dateDtoCompare(a, b);
    };
  }

  get isStatusArchive(): boolean {
    return this.formValue.status === GroupStatus.archive;
  }

  get formValue(): Filter {
    return this.form.getRawValue();
  }

  get isMobile(): boolean {
    return this.layoutService.isMobile;
  }

  ngOnInit(): void {
    this.reload();

    this.filterQueryService
      .connect(this.form, this.baseFilter, this.grid)
      .dataChanges
      .subscribe(res => {
        this.state = res.state;
        this.listFromFilter = this.getListFromFilter();
      });
  }

  getListFromFilter(): GroupData[] {
    return this.groups
      .filter(this.filterByName.bind(this))
      .filter(this.filterByTeacher.bind(this))
      .filter(this.filterByActivity.bind(this));
  }

  filterByName(item: GroupData): boolean {
    if (!this.formValue.name) {
      return true;
    }
    return filterByString(item.name, this.formValue.name);
  }

  filterByTeacher(item: GroupData): boolean {
    if (!this.formValue.teacher) {
      return true;
    }
    return item.teacher ? filterByString(item.teacher.name, this.formValue.teacher) : false;
  }

  filterByActivity(item: GroupData): boolean {
    return this.isStatusArchive
      ? item.status === 'archive'
      : item.status !== 'archive';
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
        this.listFromFilter = this.getListFromFilter();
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

  archive(id: number): void {
    this.spinner.show();
    this.groupsService
      .updateStatus(id, GroupStatusEnum.archive)
      .subscribe(() => this.reload())
      .add(() => this.spinner.hide());
  }

  restore(id: number): void {
    this.spinner.show();
    this.groupsService
      .updateStatus(id, GroupStatusEnum.recruiting)
      .subscribe(() => this.reload())
      .add(() => this.spinner.hide());
  }
}
