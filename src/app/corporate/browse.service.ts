import { Injectable } from '@angular/core';
import { UsersService } from '../users/users.service';
import { Observable, ReplaySubject } from 'rxjs';
import { UserClient } from '../../api';
import { mergeMap, take, tap } from 'rxjs/operators';
import { CorporateUserService } from '../core/services/corporate-user.service';

@Injectable({
  providedIn: 'root'
})
export class CorporateBrowseService {

  balance: number;

  private userChangeSubject = new ReplaySubject<number>(1);

  private userSubject = new ReplaySubject<UserClient>(1);

  constructor(
    private usersService: UsersService,
    private corporateUserService: CorporateUserService
  ) {
  }

  get userChange(): Observable<number> {
    return this.userChangeSubject.asObservable();
  }

  get user(): Observable<UserClient> {
    return this.userSubject
      .asObservable()
      .pipe(take(1));
  }

  loadUser(id: number): Observable<UserClient> {
    this.userChangeSubject.next(id);
    return this.usersService
      .loadUser(id)
      .pipe(
        tap(user => this.userSubject.next(user))
      );
  }

  refreshBalance(): Observable<number> {
    return this.userChange
      .pipe(
        take(1),
        mergeMap(userId => this.corporateUserService.loadBalance(userId)),
        tap(balance => {
          this.balance = balance;
        })
      );
  }
}
