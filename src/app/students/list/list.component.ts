import { Component, OnInit, ViewChild } from '@angular/core';
import { Category, DateDto, DeliveryContactType, Sex, STUDENT_TYPE_LIST, StudentData, StudentType } from '../../../api';
import { StudentService } from '../../core/services/student.service';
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
import { FilterQueryService } from '../../core/services/filter-query.service';
import { FormBuilder, FormGroup } from '@angular/forms';
import { GridComponent } from '../../shared/grid/grid.component';
import { GridState } from '../../shared/grid/interfaces';
import { LayoutService } from '../../core/services/layout.service';
import { DeliveryEditComponent } from '../../delivery/delivery-edit/delivery-edit.component';

interface Filter {
  name: string;
  phone: string;
  type: StudentType;
  sex: Sex;
  category: number;
  havePhone: boolean;
}

@Component({
  selector: 'app-list',
  templateUrl: './list.component.html',
  styleUrls: ['./list.component.scss'],
  providers: [ FilterQueryService ]
})
export class StudentsListComponent implements OnInit {

  students: StudentData[] = [];
  listFromFilter: StudentData[];
  loading = true;
  categories: Category[];
  form: FormGroup;

  state: GridState;

  get isMobile(): boolean {
    return this.layoutService.isMobile;
  }

  readonly typeList = STUDENT_TYPE_LIST;

  private readonly baseFilter: Filter = {
    name: '',
    phone: '',
    type: null,
    sex: null,
    category: null,
    havePhone: false
  };

  @ViewChild(GridComponent) private grid: GridComponent<StudentData>;
  @ViewChild(StudentsEditComponent) private studentEdit: StudentsEditComponent;
  @ViewChild(DeliveryEditComponent) private deliveryEdit: DeliveryEditComponent;

  constructor(
    private studentService: StudentService,
    private router: Router,
    private noticeService: NoticeService,
    private dateService: DateService,
    private confirmService: ConfirmService,
    private categoriesService: CategoriesService,
    private filterQueryService: FilterQueryService<Filter>,
    private fb: FormBuilder,
    private layoutService: LayoutService,
  ) {
    this.initForm();
  }

  getListFromFilter(): StudentData[] {
    return this.students
      .filter(this.filterByName.bind(this))
      .filter(this.filterBySex.bind(this))
      .filter(this.filterByCategory.bind(this))
      .filter(this.filterByType.bind(this))
      .filter(this.filterByPhone.bind(this))
      .filter(this.filterByHavePhone.bind(this));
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

  get formValue(): Filter {
    return this.form.getRawValue() as Filter;
  }

  ngOnInit(): void {
    this.reload();

    this.categoriesService
      .getList()
      .subscribe(list => this.categories = list);

    this.filterQueryService
      .connect(this.form, this.baseFilter, this.grid);

    this.filterQueryService
      .dataChanges
      .subscribe(res => {
        this.listFromFilter = this.getListFromFilter();
        this.state = res.state;
      });
  }

  reload(): void {
    this.loading = true;
    this.studentService
      .getListData()
      .subscribe(list => {
        this.students = list;
        this.listFromFilter = this.getListFromFilter();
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

  createDelivery(): void {
    this.form.patchValue({ havePhone: true });
    this.listFromFilter = this.getListFromFilter();
    this.deliveryEdit.create(
      DeliveryContactType.STUDENTS,
      this.formValue,
      this.listFromFilter.length
    );
  }

  private filterByName(item: StudentData): boolean {
    if (!this.formValue.name) {
      return true;
    }
    return filterByString(item.name, this.formValue.name);
  }

  private filterByPhone(item: StudentData): boolean {
    if (!this.formValue.phone) {
      return true;
    }
    return filterByString(item.phone, this.formValue.phone);
  }

  private filterBySex(item: StudentData): boolean {
    if (!this.formValue.sex) {
      return true;
    }
    return item.sex === this.formValue.sex;
  }

  private filterByCategory(item: StudentData): boolean {
    if (!this.formValue.category) {
      return true;
    }
    return item.category_id === this.formValue.category;
  }

  private filterByType(item: StudentData): boolean {
    if (!this.formValue.type) {
      return true;
    }
    return item.type === this.formValue.type;
  }

  private filterByHavePhone(item: StudentData): boolean {
    if (!this.formValue.havePhone) {
      return true;
    }
    return !!item.phone;
  }

  private initForm(): void {
    this.form = this.fb.group(this.baseFilter);
  }
}
