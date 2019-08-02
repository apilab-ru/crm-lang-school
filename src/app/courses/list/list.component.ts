import { Component, OnInit, ViewChild, ViewEncapsulation } from '@angular/core';
import { CourseData, UserRole } from '../../../api';
import { CoursesService } from '../../core/services/courses.service';
import { filterByString } from '../../shared/utils/filters-utils';
import { CoursesEditComponent } from '../edit/edit.component';
import { NoticeService } from '../../shared/notice.service';
import { ConfirmService } from '../../core/services/confirm.service';
import { sortByName } from '../../shared/sort.utils';
import { Router } from '@angular/router';
import { FilterQueryService } from '../../core/services/filter-query.service';
import { FormBuilder, FormGroup } from '@angular/forms';
import { GridComponent } from '../../shared/grid/grid.component';
import { GridState } from '../../shared/grid/interfaces';
import { UserService } from '../../core/user.service';
import { LayoutService } from '../../core/services/layout.service';

interface Filter {
  name: string;
  lang: string;
}

@Component({
  selector: 'app-courses-list',
  templateUrl: './list.component.html',
  styleUrls: ['./list.component.scss'],
  providers: [
    FilterQueryService
  ],
  encapsulation: ViewEncapsulation.None,
})
export class CoursesListComponent implements OnInit {

  loading = false;

  list: CourseData[] = [];
  listFromFilter: CourseData[];
  form: FormGroup;

  sortByName = sortByName;
  state: GridState;

  get role(): UserRole {
    return this.userService.currentRole;
  }

  private readonly filterBase = {
    name: '',
    lang: ''
  };

  @ViewChild(GridComponent) private grid: GridComponent<CourseData>;
  @ViewChild(CoursesEditComponent) private coursesEdit: CoursesEditComponent;

  constructor(
    private confirmService: ConfirmService,
    private coursesService: CoursesService,
    private notice: NoticeService,
    private router: Router,
    private fb: FormBuilder,
    private filterQueryService: FilterQueryService<Filter>,
    private userService: UserService,
    private layoutService: LayoutService,
  ) {
    this.form = this.fb.group(this.filterBase);
  }

  get formValue(): Filter {
    return this.form.getRawValue();
  }

  get isStudent(): boolean {
    return this.role === UserRole.student;
  }

  get isMobile(): boolean {
    return this.layoutService.isMobile;
  }

  ngOnInit() {
    this.reload();

    this.filterQueryService
      .connect(this.form, this.filterBase, this.grid)
      .dataChanges
      .subscribe(res => {
        this.state = res.state;
        this.listFromFilter = this.getListFromFilter();
      });
  }

  getListFromFilter(): CourseData[] {
    return this.list
      .filter(this.filterByName.bind(this))
      .filter(this.filterByLang.bind(this));
  }

  filterByName(item: CourseData): boolean {
    if (!this.formValue.name) {
      return true;
    }
    return filterByString(item.name, this.formValue.name);
  }

  filterByLang(item: CourseData): boolean {
    if (!this.formValue.lang) {
      return true;
    }
    return item.lang ? filterByString(item.lang.name, this.formValue.lang) : false;
  }

  reload(): void {
    this.loading = true;
    this.coursesService
      .getListData()
      .subscribe(list => {
        this.list = list;
        this.listFromFilter = this.getListFromFilter();
        this.loading = false;
      }, error => {
        this.loading = false;
      });
  }

  openCourse(id: number): void {
    if (!this.isStudent) {
      this.router.navigate(['courses', id]);
    }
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
