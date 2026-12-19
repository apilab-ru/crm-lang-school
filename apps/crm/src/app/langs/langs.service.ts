import { Injectable } from '@angular/core';
import { CrmHttpService } from '../core/crm-http.service';
import { BaseResponse, Lang } from '../../api';
import { catchError, shareReplay, tap } from 'rxjs/operators';
import { Observable, throwError } from 'rxjs';

@Injectable({
  providedIn: 'root'
})
export class LangsService {

  /** Cached list, shared between all concurrent subscribers. */
  private list$: Observable<Lang[]> = null;

  constructor(private http: CrmHttpService) {
  }

  getFullList(): Observable<Lang[]> {
    if (!this.list$) {
      this.list$ = this.getList().pipe(
        shareReplay(1),
        catchError(error => {
          this.resetCache();
          return throwError(error);
        })
      );
    }
    return this.list$;
  }

  getList(): Observable<Lang[]> {
    return this.http.get<Lang[]>('langs');
  }

  updateLang(form: Lang, id: number): Observable<BaseResponse> {
    return this.http.patch<BaseResponse>(`langs/${id}`, form)
      .pipe(tap(() => this.resetCache()));
  }

  addLang(form: Lang): Observable<BaseResponse> {
    return this.http.post<BaseResponse>(`langs`, form)
      .pipe(tap(() => this.resetCache()));
  }

  delete(id: number): Observable<BaseResponse> {
    return this.http.delete<BaseResponse>(`langs/${id}`)
      .pipe(tap(() => this.resetCache()));
  }

  resetCache(): void {
    this.list$ = null;
  }
}
