import { Injectable } from '@angular/core';
import { BaseResponse, Course, CourseData, Link } from '../../../api';
import { forkJoin, Observable, of } from 'rxjs';
import { CrmHttpService } from '../crm-http.service';
import { map, tap } from 'rxjs/internal/operators';
import { LangsService } from './langs.service';
import { findById } from '../../shared/utils/filters-utils';
import { CacheService } from './cache.service';

const EXPIRED = 60 * 60 * 24 * 30;

@Injectable({
  providedIn: 'root'
})
export class CoursesService {

  private readonly keyList = 'courses-list';

  constructor(
    private http: CrmHttpService,
    private langsService: LangsService,
    private cache: CacheService,
  ) {
    this.cache.register<Course[]>(
      this.keyList,
      this.getList.bind(this),
      EXPIRED
    );
  }

  getFullList(): Observable<Course[]> {
    return this.cache.get<Course[]>(this.keyList);
  }

  getList(): Observable<Course[]> {
    return this.http.get<Course[]>('courses');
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
