import { Injectable } from '@angular/core';
import { CrmHttpService } from '../crm-http.service';
import { Source } from '../../../api';
import { catchError, shareReplay } from 'rxjs/operators';
import { Observable, throwError } from 'rxjs';

@Injectable({
  providedIn: 'root'
})
export class SourcesService {

  /** Cached list, shared between all concurrent subscribers. */
  private list$: Observable<Source[]> = null;

  constructor(private http: CrmHttpService) {
  }

  getList(): Observable<Source[]> {
    if (!this.list$) {
      this.list$ = this.loadList().pipe(
        shareReplay(1),
        catchError(error => {
          this.list$ = null;
          return throwError(error);
        })
      );
    }
    return this.list$;
  }

  loadList(): Observable<Source[]> {
    return this.http.get<Source[]>('sources');
  }
}
