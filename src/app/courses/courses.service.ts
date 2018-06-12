import { Injectable } from '@angular/core';
import { Course } from '../api';
import { Observable, of } from 'rxjs/index';
import { CrmHttpService } from '../core/crm-http.service';
import { tap } from 'rxjs/internal/operators';

@Injectable({
  providedIn: 'root'
})
export class CoursesService {

  list: Course[] = null;

  constructor(private http: CrmHttpService) {
  }

  getFullList(): Observable<Course[]> {
    if (this.list) {
      return of(this.list);
    } else {
      return this.getList();
    }
  }

  getList(): Observable<Course[]> {
    return this.http.get<Course[]>('courses')
      .pipe(
        tap(list => this.list = list)
      );
  }
}
