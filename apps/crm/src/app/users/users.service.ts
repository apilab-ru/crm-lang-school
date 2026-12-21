import { Injectable } from '@angular/core';
import { CrmHttpService } from '../core/crm-http.service';
import { BaseResponse, UserClient } from '../../api';
import { Observable } from 'rxjs';
import { take } from 'rxjs/operators';

@Injectable({
  providedIn: 'root'
})
export class UsersService {

  constructor(private http: CrmHttpService) {
  }

  loadUser(id: number): Observable<UserClient> {
    return this.http.get<UserClient>(`users/${id}`);
  }

  getList(): Observable<UserClient[]> {
    return this.http.get<UserClient[]>('users');
  }

  addUser(user: UserClient): Observable<BaseResponse> {
    return this.http.post<BaseResponse>('users', user)
      .pipe(
        take(1)
      );
  }

  updateUser(user: UserClient, id: number): Observable<BaseResponse> {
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
