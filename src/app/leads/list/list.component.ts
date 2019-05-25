import { Component, OnInit, ViewChild } from '@angular/core';
import { DateDto, LeadData } from '../../../api';
import { LeadsService } from '../../core/services/leads.service';
import { LeadsEditComponent } from '../edit/edit.component';
import { filterByString, findById } from '../../shared/utils/filters-utils';
import { NoticeService } from '../../shared/notice.service';
import { ConfirmService } from '../../core/services/confirm.service';
import { mergeMap } from 'rxjs/internal/operators';
import { DateService } from '../../core/date.service';
import { SortFunction } from '../../shared/grid/utils';
import { StudentsEditComponent } from '../../students/edit/edit.component';
import { FormBuilder, FormGroup } from '@angular/forms';
import { SourcesService } from '../../core/services/sources.service';
import { FilterQueryService } from '../../core/services/filter-query.service';
import { GridComponent } from '../../shared/grid/grid.component';
import { GridState } from '../../shared/grid/interfaces';

export interface LeadFilterForm {
  onlyActual: boolean;
  name: string;
  status_list: number[];
  source_list: number[];
  from: DateDto;
  to: DateDto;
}

@Component({
  selector: 'app-list',
  templateUrl: './list.component.html',
  styleUrls: ['./list.component.css'],
  providers: [FilterQueryService]
})
export class LeadsListComponent implements OnInit {

  loading = false;
  list: LeadData[] = [];
  listFromFilter: LeadData[];
  state: GridState;

  statuses$ = this.leadsService.getStatusList();
  sources$ = this.sourcesService.getList();

  form: FormGroup;

  @ViewChild(GridComponent) private grid: GridComponent<LeadData>;
  @ViewChild(LeadsEditComponent) private leadsEdit: LeadsEditComponent;
  @ViewChild(StudentsEditComponent) private studentEdit: StudentsEditComponent;

  private readonly baseState = {
    onlyActual: false,
    name: '',
    status_list: null,
    source_list: null,
    from: null,
    to: null
  };

  constructor(
    private confirmService: ConfirmService,
    private noticeService: NoticeService,
    private dateService: DateService,
    private leadsService: LeadsService,
    private fb: FormBuilder,
    private sourcesService: SourcesService,
    private filterQueryService: FilterQueryService<LeadFilterForm>,
  ) {
    this.initForm();
  }

  get dateCompare(): SortFunction {
    return (a: DateDto, b: DateDto) => {
      return this.dateService.dateDtoCompare(a, b);
    };
  }

  get formValue(): LeadFilterForm {
    return this.form.getRawValue() as LeadFilterForm;
  }

  ngOnInit(): void {
    this.reload();

    this.filterQueryService
      .connect(this.form, this.baseState, this.grid);

    this.filterQueryService
      .dataChanges
      .subscribe(res => {
        this.state = res.state;
        this.listFromFilter = this.getListFromFilter();
      });
  }

  getListFromFilter(): LeadData[] {
    return this.list
      .filter(this.filterByName.bind(this))
      .filter(this.filterByActual.bind(this))
      .filter(this.filterByStatus.bind(this))
      .filter(this.filterBySource.bind(this))
      .filter(this.filterByDateChangeFrom.bind(this))
      .filter(this.filterByDateChangeTo.bind(this));
  }

  reload(): void {
    this.loading = true;
    this.leadsService
      .getListData()
      .subscribe(list => {
        this.list = list;
        this.listFromFilter = this.getListFromFilter();
        this.loading = false;
      }, error => {
        this.loading = false;
        this.noticeService.error(error);
      });
  }

  filterByName(item: LeadData): boolean {
    if (!this.formValue.name) {
      return true;
    }
    return filterByString(item.name, this.formValue.name);
  }

  filterByActual(item: LeadData): boolean {
    if (!this.formValue.onlyActual) {
      return true;
    }
    return !item.student_id;
  }

  filterByStatus(item: LeadData): boolean {
    if (!this.formValue.status_list || !this.formValue.status_list.length) {
      return true;
    }
    return this.formValue.status_list.indexOf(item.status) !== -1;
  }

  filterBySource(item: LeadData): boolean {
    if (!this.formValue.source_list || !this.formValue.source_list.length) {
      return true;
    }
    return !!item.source
      .find(s => !!this.formValue.source_list
        .find(source => s.id === source)
      );
  }

  filterByDateChangeFrom(item: LeadData): boolean {
    if (!this.formValue.from) {
      return true;
    }
    return this.dateService
      .dateDtoCompare(item.date_change, this.formValue.from) !== -1;
  }

  filterByDateChangeTo(item: LeadData): boolean {
    if (!this.formValue.to) {
      return true;
    }
    return this.dateService
      .dateDtoCompare(this.formValue.to, item.date_change) !== -1;
  }

  onSave(): void {
    this.reload();
  }

  add(): void {
    this.leadsEdit.open();
  }

  edit(id: number): void {
    this.leadsEdit.open(this.list.find(findById(id)));
  }

  delete(id: number): void {
    this.confirmService
      .confirm('Удалить лида?')
      .pipe(mergeMap(() => this.leadsService.delete(id)))
      .subscribe(
        () => {
          this.noticeService.complete('Удалён');
          this.reload();
        });
  }

  createStudent(lead: LeadData): void {
    this.studentEdit.openFromLead(lead);
  }

  private initForm(): void {
    this.form = this.fb.group(this.baseState);
  }
}
