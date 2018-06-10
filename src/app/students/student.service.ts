import { Injectable } from '@angular/core';
import { BaseResponse, Student } from '../api';
import { Observable } from 'rxjs/index';
import { CrmHttpService } from '../core/crm-http.service';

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
}
