import { Injectable } from '@angular/core';
import { BaseResponse, Teacher, TeacherDetail } from '../api';
import { Observable, of } from 'rxjs/index';
import { take, tap } from 'rxjs/internal/operators';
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
      return this.getList();
    }
  }

  getList(): Observable<Teacher[]> {
    return this.http.get<Teacher[]>('teachers')
      .pipe(
        tap(list => this.list = list)
      );
  }

  loadTeacher(id: number): Observable<TeacherDetail> {
    return this.http.get<TeacherDetail>(`teachers/${id}`)
      .pipe(take(1));
  }

  updateTeacher(form: TeacherDetail, id: number): Observable<BaseResponse> {
    return this.http.patch<BaseResponse>(`teachers/${id}`, form);
  }

  addTeacher(form: TeacherDetail): Observable<BaseResponse> {
    return this.http.post<BaseResponse>(`teachers`, form);
  }

  delete(id: number): Observable<BaseResponse> {
    return this.http.delete<BaseResponse>(`teachers/${id}`);
  }

  /*loadTeacher(id: number): Observable<Teacher> {
    return of({});
  }*/
}
