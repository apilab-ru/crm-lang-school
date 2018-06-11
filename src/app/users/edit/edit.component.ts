import { Component, EventEmitter, Output, ViewChild } from '@angular/core';
import { BaseResponse, User } from '../../api';
import { FormBuilder, FormGroup } from '@angular/forms';
import { assignDataToForm } from '../../shared/forms/form-utils';
import { ModalComponent } from '../../shared/modal/modal.component';
import { Observable } from 'rxjs/index';
import { UsersService } from '../users.service';
import { take, tap } from 'rxjs/internal/operators';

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

  @ViewChild(ModalComponent) modal: ModalComponent;

  constructor(private fb: FormBuilder,
              private usersService: UsersService) {
    this.initForm();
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
        alert('Ошибка' + response.error.error);
      });
  }

  addOrUpdate(form: User): Observable<BaseResponse> {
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
