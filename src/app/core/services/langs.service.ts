import { Injectable } from '@angular/core';
import { CrmHttpService } from '../crm-http.service';
import { BaseResponse, Lang } from '../../../api';
import { tap } from 'rxjs/operators';
import { Observable } from 'rxjs';
import { CacheService } from './cache.service';

@Injectable({
  providedIn: 'root'
})
export class LangsService {

  private readonly keyList = 'langs-list';

  constructor(
    private http: CrmHttpService,
    private cache: CacheService,
  ) {
    this.cache.register<Lang[]>(
      this.keyList,
      this.getList.bind(this)
    );
  }

  getFullList(): Observable<Lang[]> {
    return this.cache.get<Lang[]>(this.keyList);
  }

  getList(): Observable<Lang[]> {
    return this.http.get<Lang[]>('langs');
  }

  updateLang(form: Lang, id: number): Observable<BaseResponse> {
    return this.http.patch<BaseResponse>(`langs/${id}`, form)
      .pipe(
        tap(() => this.cache.clear(this.keyList))
      );
  }

  addLang(form: Lang): Observable<BaseResponse> {
    return this.http.post<BaseResponse>(`langs`, form)
      .pipe(
        tap(() => this.cache.clear(this.keyList))
      );
  }

  delete(id: number): Observable<BaseResponse> {
    return this.http.delete<BaseResponse>(`langs/${id}`)
      .pipe(
        tap(() => this.cache.clear(this.keyList))
      );
  }
}
