import { Injectable } from '@angular/core';
import { Teacher } from '../api';
import { Observable, of } from 'rxjs/index';
import { tap } from 'rxjs/internal/operators';
import { CrmHttpService } from '../core/crm-http.service';

@Injectable({
  providedIn: 'root'
})
export class TeachersService {

  list: Teacher[] = null;

  constructor(private http: CrmHttpService) {
  }

  getFullList(): Observable<Teacher[]> {
    if (this.list) {
      return of(this.list);
    } else {
      return this.getList()
        .pipe(
          tap(list => this.list = list)
        );
    }
  }

  getList(): Observable<Teacher[]> {
    return this.http.get<Teacher[]>('teachers');
  }
}
