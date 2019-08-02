import { Component, OnInit, ViewChild, ViewEncapsulation } from '@angular/core';
import { EMPLOYEE_ROLE_LIST, RoleDto, StudentData, User, UserClient, UserRole } from '../../../api';
import { UsersService } from '../users.service';
import { UsersEditComponent } from '../edit/edit.component';
import { filterByString } from '../../shared/utils/filters-utils';
import { ConfirmService } from '../../core/services/confirm.service';
import { Router } from '@angular/router';
import { FormBuilder, FormGroup } from '@angular/forms';
import { FilterQueryService } from '../../core/services/filter-query.service';
import { GridComponent } from '../../shared/grid/grid.component';
import { GridState } from '../../shared/grid/interfaces';
import { LayoutService } from '../../core/services/layout.service';

interface Filter {
  name: string;
  email: string;
}

@Component({
  selector: 'app-list',
  templateUrl: './list.component.html',
  styleUrls: ['./list.component.scss'],
  providers: [
    FilterQueryService
  ],
  encapsulation: ViewEncapsulation.None
})
export class UsersListComponent implements OnInit {

  loading = false;

  users: UserClient[] = [];
  listFromFilter: UserClient[];

  form: FormGroup;
  state: GridState;

  readonly baseForm = {
    name: '',
    email: ''
  };
  readonly roleList = EMPLOYEE_ROLE_LIST;

  @ViewChild(UsersEditComponent) private userEdit: UsersEditComponent;
  @ViewChild(GridComponent) private grid: GridComponent<UserClient>;

  constructor(
    private usersService: UsersService,
    private confirmService: ConfirmService,
    private router: Router,
    private fb: FormBuilder,
    private filterQueryService: FilterQueryService<Filter>,
    private layoutService: LayoutService,
  ) {
    this.form = this.fb.group(this.baseForm);
  }

  get formValue(): Filter {
    return this.form.getRawValue() as Filter;
  }

  get isMobile(): boolean {
    return this.layoutService.isMobile;
  }

  ngOnInit(): void {
    this.reload();

    this.filterQueryService
      .connect(this.form, this.baseForm, this.grid);

    this.filterQueryService
      .dataChanges
      .subscribe(res => {
        this.state = res.state;
        this.listFromFilter = this.getListFromFilter();
      });
  }

  getRole(key: UserRole): RoleDto {
    return this.roleList.find(role => role.key === key);
  }

  isOpenedUser(user: User): boolean {
    return user.role === UserRole.corporate;
  }

  openUser(user: User): void {
    if (user.role === UserRole.corporate) {
      this.router.navigate(['users', 'corporate', user.id]);
    }
  }

  reload(): void {
    this.loading = true;
    this.usersService
      .getList()
      .subscribe(list => {
        this.users = list;
        this.listFromFilter = this.getListFromFilter();
        this.loading = false;
      }, error => {
        this.loading = false;
      });
  }

  getListFromFilter(): UserClient[] {
    return this.users
      .filter(this.filterByName.bind(this))
      .filter(this.filterByEmail.bind(this));
  }

  onSave(): void {
    this.reload();
  }

  filterByName(item: StudentData): boolean {
    if (!this.formValue.name) {
      return true;
    }
    return filterByString(item.name, this.formValue.name);
  }

  filterByEmail(item: StudentData): boolean {
    if (!this.formValue.email) {
      return true;
    }
    return filterByString(item.email, this.formValue.email);
  }

  onClick(event): void {
  }

  add(): void {
    this.userEdit.open();
  }

  edit(id: number): void {
    this.userEdit.open(this.users.find(it => it.id === id));
  }

  delete(id: number): void {
    this.confirmService
      .confirm('Удалить пользователя?', 'Удалить')
      .subscribe(() => {
        this.usersService.deleteUser(id)
          .subscribe(result => this.reload());
      });
  }
}
