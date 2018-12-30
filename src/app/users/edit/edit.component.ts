import { Component, EventEmitter, Output, ViewChild } from '@angular/core';
import { BaseResponse, EMPLOYEE_ROLE_LIST, User, UserClient, UserRole } from '../../../api';
import { FormBuilder, FormGroup } from '@angular/forms';
import { assignDataToForm } from '../../shared/forms/form-utils';
import { ModalComponent } from '../../shared/modal/modal.component';
import { Observable } from 'rxjs';
import { UsersService } from '../users.service';
import { take, tap } from 'rxjs/internal/operators';
import { NoticeService } from '../../shared/notice.service';

export type EventSave = number | null;

@Component({
  selector: 'app-users-edit',
  templateUrl: './edit.component.html',
  styleUrls: ['./edit.component.scss']
})
export class UsersEditComponent {

  user: User;

  form: FormGroup;

  @Output() save = new EventEmitter<EventSave>();

  readonly roleList = EMPLOYEE_ROLE_LIST;

  @ViewChild(ModalComponent) private modal: ModalComponent;

  constructor(private fb: FormBuilder,
              private usersService: UsersService,
              private noticeService: NoticeService) {
    this.initForm();
  }

  get type(): UserRole {
    return this.form && this.form.get('role').value as UserRole;
  }

  get isCorporate(): boolean {
    return this.type && this.type === UserRole.corporate;
  }

  init(user?: User): void {
    if (user) {
      this.user = user;
      assignDataToForm(user, this.form);
    } else {
      this.user = null;
      assignDataToForm({
        role: 'manager'
      }, this.form);
    }
  }

  initForm(): void {
    this.form = this.fb.group({
      name: '',
      company: '',
      email: '',
      role: '',
      password: ''
    });
  }

  open(user?: User): void {
    this.form.reset();
    this.init(user);
    this.modal.open();
  }

  close(): void {
    this.modal.close();
  }

  send(): void {
    this.addOrUpdate(this.form.value)
      .pipe(take(1))
      .subscribe(result => {
        this.close();
      }, response => {
        this.noticeService.error('Ошибка');
      });
  }

  addOrUpdate(form: UserClient): Observable<BaseResponse> {
    if (this.user) {
      return this.usersService.updateUser(form, this.user.id)
        .pipe(
          tap(result => this.save.emit(null))
        );
    } else {
      return this.usersService.addUser(form)
        .pipe(
          tap(result => this.save.emit(null))
        );
    }

  }

}
