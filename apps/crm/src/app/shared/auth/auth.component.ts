import { Component, HostBinding, OnInit } from '@angular/core';
import { UserService } from '../../core/user.service';
import { FormBuilder, FormGroup, Validators } from '@angular/forms';
import { AuthSend, User, USER_AUTH_TYPE_LIST, UserAuthType } from '../../../api';
import { NoticeService } from '../notice.service';
import { SpinnerService } from '../../core/spinner.service';
import { Router } from '@angular/router';
import { HttpErrorResponse } from '@angular/common/http';

@Component({
  selector: 'app-auth',
  templateUrl: './auth.component.html',
  styleUrls: ['./auth.component.scss']
})
export class AuthComponent implements OnInit {

  form: FormGroup;

  user: User = null;

  type = UserAuthType.user;

  typeList = USER_AUTH_TYPE_LIST;

  constructor(
    private fb: FormBuilder,
    private noticeService: NoticeService,
    private router: Router,
    private spinner: SpinnerService,
    private userService: UserService,
  ) {
    this.form = this.fb.group({
      login: ['', Validators.required], // admin@admin.ru
      password: ['', Validators.required], // admin
      remember: true
    });
  }

  @HostBinding('class.show') get isAuth(): boolean {
    return !this.user;
  }

  ngOnInit() {
    this.userService
      .getUser()
      .subscribe(user => this.user = user);

    this.userService.loadUser().subscribe(null, error => {
    });
  }

  auth(): void {
    if (this.form.invalid) {
      this.noticeService.error('Заполните обязательные поля!');
      return;
    }

    const { login, password, remember } = this.form.getRawValue();
    const form: AuthSend = { login, password, type: this.type };

    this.spinner.show();

    this.userService.auth(form, remember)
      .subscribe(
        () => {
          this.noticeService.complete('Добро пожаловать !');
          switch (form.type) {
            case UserAuthType.user:
              this.router.navigate(['/']);
              break;

            case UserAuthType.student:
              this.router.navigate(['/students', this.user.id]);
              break;

            case UserAuthType.teacher:
              this.router.navigate(['/teachers', this.user.id]);
              break;
          }
        },
        (error: HttpErrorResponse) => {
          // Only 401 means wrong credentials. Other errors (server down, 500, ...)
          // are already shown by CrmHttpService via NoticeService.
          if (error && error.status === 401) {
            this.noticeService.error('Логин или пароль не верны');
          }
        })
      .add(() => this.spinner.hide());
  }

}
