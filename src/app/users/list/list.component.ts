import { Component, OnInit, ViewChild } from '@angular/core';
import { StudentData, User } from '../../api';
import { UsersService } from '../users.service';
import { UsersEditComponent } from '../edit/edit.component';
import { filterByString } from '../../shared/utils/filters-utils';
import { ConfirmService } from '../../core/services/confirm.service';

@Component({
  selector: 'app-list',
  templateUrl: './list.component.html',
  styleUrls: ['./list.component.scss']
})
export class UsersListComponent implements OnInit {

  loading = false;

  users: User[] = [];

  name: string;

  email: string;

  @ViewChild(UsersEditComponent) userEdit: UsersEditComponent;

  constructor(private usersService: UsersService,
              private confirmService: ConfirmService) {
  }

  get listFromFilter(): User[] {
    return this.users
      .filter(this.filterByName.bind(this))
      .filter(this.filterByEmail.bind(this));
  }

  ngOnInit(): void {
    this.reload();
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
