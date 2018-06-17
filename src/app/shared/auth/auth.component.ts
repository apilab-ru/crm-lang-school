import { Component, HostBinding, OnInit } from '@angular/core';
import { UserService } from '../../core/user.service';
import { FormBuilder, FormGroup, Validators } from '@angular/forms';
import { User } from '../../api';
import { NoticeService } from '../notice.service';

@Component({
  selector: 'app-auth',
  templateUrl: './auth.component.html',
  styleUrls: ['./auth.component.scss']
})
export class AuthComponent implements OnInit {

  form: FormGroup;

  user: User = null;

  constructor(private userService: UserService,
              private noticeService: NoticeService,
              private fb: FormBuilder) {
    this.form = this.fb.group({
      login: ['admin@admin.ru', Validators.required],
      password: ['admin', Validators.required],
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
    const form = this.form.getRawValue();
    this.userService.auth(form)
      .subscribe(complete => {
      }, response => {
        this.noticeService.error(response);
      });
  }

}
