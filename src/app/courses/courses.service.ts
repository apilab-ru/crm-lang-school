import { Injectable } from '@angular/core';
import { BaseResponse, Course, CourseData, Link } from '../../api';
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

  constructor(
    private http: CrmHttpService,
    private langsService: LangsService,
  ) {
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

  load(id: number): Observable<Course> {
    return this.http.get<Course>(`courses/${id}`);
  }

  loadData(id: number): Observable<CourseData> {
    return forkJoin(
      this.langsService.getFullList(),
      this.load(id)
    ).pipe(
      map(data => {
        const [langs, course] = data;
        return {
          ...course,
          lang: langs.find(findById(course.lang_id))
        };
      })
    );
  }

  update(form: Course, id: number): Observable<BaseResponse> {
    return this.http.patch<BaseResponse>(`courses/${id}`, form);
  }

  add(form: Course): Observable<BaseResponse> {
    return this.http.post<BaseResponse>(`courses`, form);
  }

  delete(id: number): Observable<BaseResponse> {
    return this.http.delete<BaseResponse>(`courses/${id}`);
  }

  loadLinksForCourse(courseId: number): Observable<Link[]> {
    return this.http.get<Link[]>(`links/course/${courseId}`);
  }

  saveLinksForCourse(courseId: number, links: Link[]): Observable<BaseResponse> {
    return this.http.post<BaseResponse>(`links/course/${courseId}`, {
      links: links
    });
  }
}
