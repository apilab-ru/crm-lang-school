import { Injectable } from '@angular/core';
import { CrmHttpService } from './crm-http.service';
import { Observable, ReplaySubject } from 'rxjs/index';
import { AuthSend, User } from '../api';
import { take, tap } from 'rxjs/internal/operators';
import { CookieService } from 'ngx-cookie-service';

@Injectable({
  providedIn: 'root'
})
export class UserService {

  userSubject = new ReplaySubject<User>(1);

  constructor(private http: CrmHttpService,
              private cookieService: CookieService) {
  }

  loadUser(): Observable<User> {
    return this.http.get<User>('user')
      .pipe(
        take(1),
        tap(user => this.userSubject.next(user)),
        // tap(user => console.log('user', user))
      );
  }

  getUser(): Observable<User> {
    return this.userSubject.asObservable();
  }

  auth(form: AuthSend): Observable<User> {
    return this.http.post<User>('auth', form)
      .pipe(
        tap((user: User) => {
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
