import { Injectable } from '@angular/core';
import { BaseResponse, Lead, LeadData } from '../../api';
import { forkJoin, Observable, of } from 'rxjs/index';
import { map, tap } from 'rxjs/internal/operators';
import { CrmHttpService } from '../core/crm-http.service';
import { SourcesService } from '../core/services/sources.service';
import { filterByIds } from '../shared/utils/filters-utils';

export const LeadsStatuses = [
  {
    key: 'new',
    name: 'Новый'
  },
  {
    key: 'work',
    name: 'В работе'
  },
  {
    key: 'cancel',
    name: 'Отменён'
  },
  {
    key: 'complete',
    name: 'Завершён'
  }
];

@Injectable({
  providedIn: 'root'
})
export class LeadsService {

  list: Lead[] = null;

  constructor(private http: CrmHttpService,
              private sourcesService: SourcesService) {
  }

  getFullList(): Observable<Lead[]> {
    if (this.list) {
      return of(this.list);
    } else {
      return this.getList();
    }
  }

  getList(): Observable<Lead[]> {
    return this.http.get<Lead[]>('leads')
      .pipe(
        tap(list => this.list = list)
      );
  }

  getListData(): Observable<LeadData[]> {
    return forkJoin(
      this.getList(),
      this.sourcesService.getList()
    ).pipe(
      map(data => {
        const [leads, sources] = data;
        const list: LeadData[] = [];
        leads.forEach(item => {
          list.push({
            ...item,
            source: sources.filter(filterByIds(item.sources))
          });
        });
        return list;
      })
    );
  }

  delete(id: number): Observable<BaseResponse> {
    return this.http.delete<BaseResponse>(`leads/${id}`);
  }

  add(lead: Lead): Observable<BaseResponse> {
    return this.http.post<BaseResponse>('leads', lead);
  }

  update(lead: Lead, id: number): Observable<BaseResponse> {
    return this.http.patch<BaseResponse>(`leads/${id}`, lead);
  }
}
