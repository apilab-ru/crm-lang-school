import { Injectable } from '@angular/core';
import { Observable, ReplaySubject } from 'rxjs/index';
import { tap } from 'rxjs/internal/operators';
import { TeacherDetail } from '../api';
import { TeachersService } from './teachers.service';

@Injectable({
  providedIn: 'root'
})
export class TeacherBrowseService {

  teacher = new ReplaySubject<TeacherDetail>(1);

  constructor(private teachersService: TeachersService) {
  }

  loadTeacher(id: number): Observable<TeacherDetail> {
    return this.teachersService.loadTeacher(id)
      .pipe(
        tap(item => this.teacher.next(item))
      );
  }

  getTeacher(): Observable<TeacherDetail> {
    return this.teacher.asObservable();
  }

}
