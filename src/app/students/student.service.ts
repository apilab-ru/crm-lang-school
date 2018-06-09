import { Injectable } from '@angular/core';
import { Student } from '../api';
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
}
