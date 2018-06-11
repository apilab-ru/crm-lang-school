import { Injectable } from '@angular/core';
import { CrmHttpService } from '../core/crm-http.service';
import { User } from '../api';
import { Observable } from 'rxjs';

@Injectable({
  providedIn: 'root'
})
export class UsersService {

  constructor(private http: CrmHttpService) {
  }

  getList(): Observable<User[]> {
    return this.http.get<User[]>('users');
  }
}
