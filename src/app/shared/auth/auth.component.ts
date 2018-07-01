import { Component, HostBinding, OnInit } from '@angular/core';
import { UserService } from '../../core/user.service';
import { FormBuilder, FormGroup, Validators } from '@angular/forms';
import { User } from '../../api';
import { NoticeService } from '../notice.service';
import { SpinnerService } from '../../core/spinner.service';
import { Router } from '@angular/router';

@Component({
  selector: 'app-auth',
  templateUrl: './auth.component.html',
  styleUrls: ['./auth.component.scss']
})
export class AuthComponent implements OnInit {

  form: FormGroup;

  user: User = null;

  type = 'admin';

  constructor(private userService: UserService,
              private noticeService: NoticeService,
              private spinner: SpinnerService,
              private router: Router,
              private fb: FormBuilder) {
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

    this.userService.loadUser().subscribe(null, error => {});
  }

  auth(): void {
    if (this.form.invalid) {
      this.noticeService.error('Заполните обязательные поля!');
    }

    const form = {
      ...this.form.getRawValue(),
      type: this.type
    };

    this.spinner.show();

    this.userService.auth(form)
      .subscribe(
        complete => {
          this.noticeService.complete('Добро пожаловать !');
          switch (form.type) {
            case 'admin':
              this.router.navigate(['/']);
              break;

            case 'student':
              this.router.navigate(['/students', this.user.id]);
              break;

            case 'teacher':
              this.router.navigate(['/teachers', this.user.id]);
              break;
          }
        },
        response => {
          this.noticeService.error('Логин или пароль не верны');
        })
      .add(() => this.spinner.hide());
  }

}
