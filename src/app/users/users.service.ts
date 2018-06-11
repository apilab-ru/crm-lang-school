import { Injectable } from '@angular/core';
import { CrmHttpService } from '../core/crm-http.service';
import { BaseResponse, User } from '../api';
import { Observable } from 'rxjs';
import { take } from 'rxjs/operators';

@Injectable({
  providedIn: 'root'
})
export class UsersService {

  constructor(private http: CrmHttpService) {
  }

  getList(): Observable<User[]> {
    return this.http.get<User[]>('users');
  }

  addUser(user: User): Observable<BaseResponse> {
    return this.http.post<BaseResponse>('users', user)
      .pipe(
        take(1)
      );
  }

  updateUser(user: User, id: number): Observable<BaseResponse> {
    return this.http.patch<BaseResponse>(`users/${id}`, user)
      .pipe(
        take(1)
      );
  }

  deleteUser(id: number): Observable<BaseResponse> {
    return this.http.delete<BaseResponse>(`users/${id}`)
      .pipe(
        take(1)
      );
  }
}
