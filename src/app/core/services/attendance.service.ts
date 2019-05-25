import { Injectable } from '@angular/core';
import { CrmHttpService } from '../crm-http.service';
import { AttendanceStatus } from '../../../api';
import { Observable, ReplaySubject } from 'rxjs';
import { take } from 'rxjs/internal/operators';

@Injectable({
  providedIn: 'root'
})
export class AttendanceService {

  statuses = new ReplaySubject<AttendanceStatus[]>(1);

  constructor(
    private http: CrmHttpService
  ) {
    this.loadStatuses()
      .subscribe(list => this.statuses.next(list));
  }

  loadStatuses(): Observable<AttendanceStatus[]> {
    return this.http.get<AttendanceStatus[]>('attendances/statuses')
      .pipe(take(1));
  }

  getStatuses(): Observable<AttendanceStatus[]> {
    return this.statuses.asObservable();
  }
}
