import { Injectable } from '@angular/core';
import { CrmHttpService } from '../core/crm-http.service';
import { Observable, ReplaySubject } from 'rxjs';
import { CourseData } from '../../api';
import { CoursesService } from '../core/services/courses.service';
import { take, tap } from 'rxjs/operators';

@Injectable({
  providedIn: 'root'
})
export class CoursesBrowseService {

  private course = new ReplaySubject<CourseData>(1);

  constructor(
    private coursesService: CoursesService,
    private http: CrmHttpService
  ) {
  }

  loadCourse(id: number): Observable<CourseData> {
    return this.coursesService
      .loadData(id)
      .pipe(
        tap(course => this.course.next(course))
      );
  }

  getCourse(): Observable<CourseData> {
    return this.course.asObservable()
      .pipe(
        take(1)
      );
  }
}
