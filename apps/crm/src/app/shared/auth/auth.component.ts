import { Component, HostBinding, OnInit } from '@angular/core';
import { UserService } from '../../core/user.service';
import { FormBuilder, FormGroup } from '@angular/forms';
import { User, USER_ROLE_LIST, UserRole } from '../../../api';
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

  roleList = USER_ROLE_LIST;

  constructor(
    private fb: FormBuilder,
    private noticeService: NoticeService,
    private router: Router,
    private spinner: SpinnerService,
    private userService: UserService,
  ) {
    this.form = this.fb.group({
      role: UserRole.admin,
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
    const { role, remember } = this.form.getRawValue();

    this.spinner.show();

    this.userService.auth({ role }, remember)
      .subscribe(
        user => {
          this.noticeService.complete('Добро пожаловать !');
          switch (user.role) {
            case UserRole.student:
              this.router.navigate(['/students', user.id]);
              break;

            case UserRole.teacher:
              this.router.navigate(['/teachers', user.id]);
              break;

            default:
              this.router.navigate(['/']);
          }
        },
        () => {
          // Errors are already shown by CrmHttpService via NoticeService.
        })
      .add(() => this.spinner.hide());
  }

}
