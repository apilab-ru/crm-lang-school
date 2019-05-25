import { Injectable } from '@angular/core';
import { CrmHttpService } from '../crm-http.service';
import { Observable } from 'rxjs';
import { LeadFilter, ResponseLeadStatistic, Statistic } from '../../../api';

@Injectable({
  providedIn: 'root'
})
export class StatisticService {

  constructor(
    private http: CrmHttpService,
  ) {
  }

  loadTotal(): Observable<Statistic> {
    return this.http.get<Statistic>('statistic');
  }

  loadStatistic(filter: LeadFilter): Observable<ResponseLeadStatistic> {
    return this.http.get<ResponseLeadStatistic>(`leads/statistic`, filter);
  }
}
