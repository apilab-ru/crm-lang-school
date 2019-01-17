import { Injectable } from '@angular/core';
import { CrmHttpService } from '../core/crm-http.service';
import { Observable } from 'rxjs/index';
import { DateDto, LeadStatistic, ResponseLeadStatistic, Statistic } from '../../api';
import { DateService } from '../core/date.service';

@Injectable({
  providedIn: 'root'
})
export class StatisticService {

  constructor(private http: CrmHttpService,
              private dateService: DateService) {
  }

  loadTotal(): Observable<Statistic> {
    return this.http.get<Statistic>('statistic');
  }

  loadStatistic(dateFrom: DateDto, dateTo: DateDto, mode): Observable<ResponseLeadStatistic> {
    const from = this.dateService.getIsoDate(dateFrom);
    const to = this.dateService.getIsoDate(dateTo);
    return this.http.get<ResponseLeadStatistic>(`leads/statistic/${from}/${to}/${mode}`);
  }
}
