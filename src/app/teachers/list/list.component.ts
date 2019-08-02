import { Component, OnInit, ViewChild, ViewEncapsulation } from '@angular/core';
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
import { FormBuilder, FormGroup } from '@angular/forms';
import { FilterQueryService } from '../../core/services/filter-query.service';
import { GridComponent } from '../../shared/grid/grid.component';
import { GridState } from '../../shared/grid/interfaces';
import { LayoutService } from '../../core/services/layout.service';

interface Filter {
  name: string;
  phone: string;
}

@Component({
  selector: 'app-list',
  templateUrl: './list.component.html',
  styleUrls: ['./list.component.scss'],
  providers: [
    FilterQueryService
  ],
  encapsulation: ViewEncapsulation.None,
})
export class TeachersListComponent implements OnInit {

  loading = false;

  form: FormGroup;
  state: GridState;
  list: Teacher[] = [];
  listFromFilter: Teacher[];

  private readonly filterBase = {
    name: '',
    phone: ''
  };

  @ViewChild(TeachersEditComponent) private teachersEdit: TeachersEditComponent;
  @ViewChild(GridComponent) private grid: GridComponent<Teacher>;

  constructor(
    private teachersService: TeachersService,
    private confirmService: ConfirmService,
    private router: Router,
    private dateService: DateService,
    private spinner: SpinnerService,
    private fb: FormBuilder,
    private filterQueryService: FilterQueryService<Filter>,
    private layoutService: LayoutService,
  ) {
    this.form = this.fb.group(this.filterBase);
  }

  get formValues(): Filter {
    return this.form.getRawValue();
  }

  get isMobile(): boolean {
    return this.layoutService.isMobile;
  }

  ngOnInit(): void {
    this.reload();

    this.filterQueryService
      .connect(this.form, this.filterBase, this.grid)
      .dataChanges
      .subscribe(res => {
        this.state = res.state;
        this.listFromFilter = this.getListFromFilter();
      });

    this.filterQueryService
      .dataChanges
      .subscribe(() => {
        this.listFromFilter = this.getListFromFilter();
      });
  }

  getListFromFilter(): Teacher[] {
    return this.list
      .filter(this.filterByName.bind(this))
      .filter(this.filterByPhone.bind(this));
  }

  reload(): void {
    this.teachersService
      .getList()
      .subscribe(list => {
        this.list = list;
        this.listFromFilter = this.getListFromFilter();
      });
  }

  openTeacher(id: number): void {
    this.router.navigate(['teachers', id]);
  }

  filterByName(item: StudentData): boolean {
    if (!this.formValues.name) {
      return true;
    }
    return filterByString(item.name, this.formValues.name);
  }

  filterByPhone(item: StudentData): boolean {
    if (!this.formValues.phone) {
      return true;
    }
    return filterByString(item.phone, this.formValues.phone);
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
