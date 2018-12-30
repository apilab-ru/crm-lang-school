import { Injectable } from '@angular/core';
import { ActivatedRouteSnapshot, CanActivate, Router } from '@angular/router';
import { UserService } from './user.service';
import { Observable } from 'rxjs';
import { map } from 'rxjs/internal/operators';
import { UserRole } from '../../api';

@Injectable()
export class RoleGuard implements CanActivate {

  constructor(private userService: UserService,
              private router: Router) {
  }

  canActivate(snapshot: ActivatedRouteSnapshot): Observable<boolean> {
    return this.userService
      .getUser()
      .pipe(
        map(user => {
          const access = !!snapshot.data.roles.find(it => it === user.role);

          if (!access) {
            switch (user.role) {
              case UserRole.student:
                this.router.navigate(['/students', user.id]);
                break;

              case UserRole.teacher:
                this.router.navigate(['/teachers', user.id]);
                break;

              case UserRole.corporate:
                this.router.navigate(['/users/corporate', user.id]);
                break;
            }
          }

          return access;
        })
      );
  }

}
