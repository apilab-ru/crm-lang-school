import { Injectable } from '@angular/core';
import { BaseResponse, Lead, LeadData, LeadStatusDto } from '../../../api';
import { forkJoin, Observable, of } from 'rxjs';
import { map, tap } from 'rxjs/operators';
import { CrmHttpService } from '../crm-http.service';
import { SourcesService } from './sources.service';
import { filterByIds } from '../../shared/utils/filters-utils';
import { CacheService } from './cache.service';

@Injectable({
  providedIn: 'root'
})
export class LeadsService {

  readonly keyStatus = 'lead-status-list';
  readonly keyLeadList = 'leads-list';

  constructor(
    private http: CrmHttpService,
    private sourcesService: SourcesService,
    private cache: CacheService,
  ) {
    this.cache.register<LeadStatusDto[]>(
      this.keyStatus,
      this.loadLeadStatusList.bind(this)
    );

    this.cache.register<Lead[]>(
      this.keyLeadList,
      this.getList.bind(this)
    );
  }

  getStatusList(): Observable<LeadStatusDto[]> {
    return this.cache.get<LeadStatusDto[]>(this.keyStatus);
  }

  deleteStatus(id: number): Observable<BaseResponse> {
    return this.http.delete<BaseResponse>(`leads/statuses/${id}`);
  }

  addStatus(form: LeadStatusDto): Observable<BaseResponse> {
    return this.http.post(`leads/statuses`, form);
  }

  editStatus(form: LeadStatusDto, id: number): Observable<BaseResponse> {
    return this.http.patch(`leads/statuses/${id}`, form);
  }

  refreshStatusList(): Observable<LeadStatusDto[]> {
    this.cache.clear(this.keyStatus);
    return this.getStatusList();
  }

  getFullList(): Observable<Lead[]> {
    return this.cache.get<Lead[]>(this.keyLeadList);
  }

  getList(): Observable<Lead[]> {
    return this.http.get<Lead[]>('leads');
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
    return this.http.delete<BaseResponse>(`leads/${id}`)
      .pipe(
        tap(() => this.cache.clear(this.keyLeadList))
      );
  }

  add(lead: Lead): Observable<BaseResponse> {
    return this.http.post<BaseResponse>('leads', lead)
      .pipe(
        tap(() => this.cache.clear(this.keyLeadList))
      );
  }

  update(lead: Lead, id: number): Observable<BaseResponse> {
    return this.http.patch<BaseResponse>(`leads/${id}`, lead)
      .pipe(
        tap(() => this.cache.clear(this.keyLeadList))
      );
  }

  private loadLeadStatusList(): Observable<LeadStatusDto[]> {
    return this.http.get<LeadStatusDto[]>(`leads/statuses`);
  }
}
