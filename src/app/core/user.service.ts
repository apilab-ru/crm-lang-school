import { Injectable } from '@angular/core';
import { CrmHttpService } from './crm-http.service';
import { Observable, ReplaySubject } from 'rxjs';
import { AuthSend, UserClient, UserRole } from '../../api';
import { take, tap } from 'rxjs/internal/operators';
import { CookieService } from 'ngx-cookie-service';

@Injectable({
  providedIn: 'root'
})
export class UserService {

  userSubject = new ReplaySubject<UserClient>(1);

  currentRole: UserRole;

  constructor(private http: CrmHttpService,
              private cookieService: CookieService) {
  }

  loadUser(): Observable<UserClient> {
    return this.http.get<UserClient>('user')
      .pipe(
        take(1),
        tap(user => {
          this.userSubject.next(user && user.id ? user : null);
          this.currentRole = user.role;
        })
      );
  }

  getUser(): Observable<UserClient> {
    return this.userSubject.asObservable();
  }

  auth(form: AuthSend): Observable<UserClient> {
    return this.http.post<UserClient>('auth', form)
      .pipe(
        tap((user: UserClient) => {
          this.userSubject.next(user);
          if (form.remember) {
            this.cookieService.set('auth', user.cookie);
            this.cookieService.set('type', form.type);
          }
        }),
        take(1)
      );
  }

  logout(): void {
    this.cookieService.set('auth', null);
    this.cookieService.set('type', null);
    this.userSubject.next(null);
    this.http.get('user/logout').subscribe();
  }
}
