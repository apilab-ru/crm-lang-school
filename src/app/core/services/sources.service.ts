import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { CrmHttpService } from '../crm-http.service';
import { BaseResponse, Source } from '../../../api';
import { CacheService } from './cache.service';

@Injectable({
  providedIn: 'root'
})
export class SourcesService {

  private readonly key = 'sourceList';

  constructor(
    private http: CrmHttpService,
    private cache: CacheService,
  ) {
    this.cache.register<Source[]>(this.key, this.loadList.bind(this));
  }

  getList(): Observable<Source[]> {
    return this.cache.get<Source[]>(this.key);
  }

  refresh(): Observable<Source[]> {
    this.cache.clear(this.key);
    return this.getList();
  }

  delete(id: number): Observable<BaseResponse> {
    return this.http.delete<BaseResponse>(`sources/${id}`);
  }

  addSource(form: Source): Observable<BaseResponse> {
    return this.http.post<BaseResponse>(`sources`, form);
  }

  editSource(form: Source, id: number): Observable<BaseResponse> {
    return this.http.patch<BaseResponse>(`sources/${id}`, form);
  }

  private loadList(): Observable<Source[]> {
    return this.http.get<Source[]>('sources');
  }
}
