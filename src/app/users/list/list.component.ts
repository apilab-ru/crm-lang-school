import { Component, OnInit, ViewChild } from '@angular/core';
import { EMPLOYEE_ROLE_LIST, RoleDto, StudentData, User, UserClient, UserRole } from '../../../api';
import { UsersService } from '../users.service';
import { UsersEditComponent } from '../edit/edit.component';
import { filterByString } from '../../shared/utils/filters-utils';
import { ConfirmService } from '../../core/services/confirm.service';
import { Router } from '@angular/router';

@Component({
  selector: 'app-list',
  templateUrl: './list.component.html',
  styleUrls: ['./list.component.scss']
})
export class UsersListComponent implements OnInit {

  loading = false;

  users: UserClient[] = [];

  name: string;

  email: string;

  readonly roleList = EMPLOYEE_ROLE_LIST;

  @ViewChild(UsersEditComponent) userEdit: UsersEditComponent;

  constructor(
    private usersService: UsersService,
    private confirmService: ConfirmService,
    private router: Router,
  ) {
  }

  get listFromFilter(): User[] {
    return this.users
      .filter(this.filterByName.bind(this))
      .filter(this.filterByEmail.bind(this));
  }

  ngOnInit(): void {
    this.reload();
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
        this.loading = false;
      }, error => {
        this.loading = false;
      });
  }

  onSave(): void {
    this.reload();
  }

  filterByName(item: StudentData): boolean {
    if (!this.name) {
      return true;
    }
    return filterByString(item.name, this.name);
  }

  filterByEmail(item: StudentData): boolean {
    if (!this.email) {
      return true;
    }
    return filterByString(item.email, this.email);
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
