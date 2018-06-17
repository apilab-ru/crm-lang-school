import { Injectable } from '@angular/core';
import {BaseResponse, Course, CourseData, Teacher} from '../api';
import { forkJoin, Observable, of } from 'rxjs/index';
import { CrmHttpService } from '../core/crm-http.service';
import { map, tap } from 'rxjs/internal/operators';
import { LangsService } from '../langs/langs.service';
import { findById } from '../shared/utils/filters-utils';

@Injectable({
  providedIn: 'root'
})
export class CoursesService {

  list: Course[] = null;

  constructor(private http: CrmHttpService,
              private langsService: LangsService) {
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

  getListData(): Observable<CourseData[]> {
    return forkJoin(
      this.getList(),
      this.langsService.getFullList()
    ).pipe(
      map(data => {
        const [courses, langs] = data;
        const list: CourseData[] = [];
        courses.forEach(item => {
          list.push({
            ...item,
            lang: langs.find(findById(item.lang_id))
          });
        });
        return list;
      })
    );
  }

    updateTeacher(form: Course, id: number): Observable<BaseResponse> {
        return this.http.patch<BaseResponse>(`courses/${id}`, form);
    }

    addTeacher(form: Course): Observable<BaseResponse> {
        return this.http.post<BaseResponse>(`courses`, form);
    }

    delete(id: number): Observable<BaseResponse> {
        return this.http.delete<BaseResponse>(`courses/${id}`);
    }
}
