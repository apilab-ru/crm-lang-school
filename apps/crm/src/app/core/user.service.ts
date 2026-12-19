import { Injectable } from '@angular/core';
import { CrmHttpService } from './crm-http.service';
import { Observable, ReplaySubject } from 'rxjs';
import { AuthResponse, AuthSend, UserClient, UserRole } from '../../api';
import { map, take, tap } from 'rxjs/operators';
import { clearToken, saveToken } from './auth-token';

@Injectable({
  providedIn: 'root'
})
export class UserService {

  userSubject = new ReplaySubject<UserClient>(1);

  currentRole: UserRole;

  constructor(private http: CrmHttpService) {
    // Token expired or revoked on the server: drop it and show the login form.
    this.http.unauthorized.subscribe(() => {
      clearToken();
      this.userSubject.next(null);
    });
  }

  loadUser(): Observable<UserClient> {
    return this.http.get<UserClient>('auth/me')
      .pipe(
        take(1),
        tap(user => this.setUser(user))
      );
  }

  getUser(): Observable<UserClient> {
    return this.userSubject.asObservable();
  }

  auth(form: AuthSend, remember: boolean): Observable<UserClient> {
    return this.http.post<AuthResponse>('auth/login', form)
      .pipe(
        take(1),
        tap(response => saveToken(response.token, remember)),
        map(response => response.user),
        tap(user => this.setUser(user))
      );
  }

  logout(): void {
    // Send the request first, while the token is still attached by the interceptor.
    this.http.post('auth/logout').subscribe();
    clearToken();
    this.userSubject.next(null);
  }

  private setUser(user: UserClient): void {
    this.userSubject.next(user);
    this.currentRole = user.role;
  }
}
