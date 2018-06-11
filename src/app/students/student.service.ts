import { Injectable } from '@angular/core';
import { BaseResponse, Student } from '../api';
import { Observable } from 'rxjs/index';
import { CrmHttpService } from '../core/crm-http.service';
import { take } from 'rxjs/internal/operators';

@Injectable({
  providedIn: 'root'
})
export class StudentService {

  constructor(private http: CrmHttpService) {
  }

  getList(): Observable<Student[]> {
    return this.http.get<Student[]>('students');
  }

  addStudent(student: Student): Observable<BaseResponse> {
    return this.http.post<BaseResponse>('students', student);
  }

  updateStudent(student: Student, id: number): Observable<BaseResponse> {
    return this.http.patch<BaseResponse>(`students/${id}`, student);
  }

  deleteStudent(id: number): Observable<BaseResponse> {
    return this.http.delete<BaseResponse>(`students/${id}`)
      .pipe(
        take(1)
      );
  }
}
