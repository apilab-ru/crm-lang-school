import { Injectable } from '@angular/core';
import { CrmHttpService } from '../crm-http.service';
import { Level } from '../../../api';
import { catchError, shareReplay } from 'rxjs/operators';
import { Observable, throwError } from 'rxjs';

@Injectable({
  providedIn: 'root'
})
export class LevelsService {

  /** Cached list, shared between all concurrent subscribers. */
  private list$: Observable<Level[]> = null;

  constructor(private http: CrmHttpService) {
  }

  getList(): Observable<Level[]> {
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

  loadList(): Observable<Level[]> {
    return this.http.get<Level[]>('levels');
  }
}
