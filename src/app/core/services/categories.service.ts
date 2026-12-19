import { Injectable } from '@angular/core';
import { CrmHttpService } from '../crm-http.service';
import { Category } from '../../../api';
import { catchError, shareReplay } from 'rxjs/operators';
import { Observable, throwError } from 'rxjs';

@Injectable({
  providedIn: 'root'
})
export class CategoriesService {

  /** Cached list, shared between all concurrent subscribers. */
  private list$: Observable<Category[]> = null;

  constructor(private http: CrmHttpService) {
  }

  getList(): Observable<Category[]> {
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

  loadList(): Observable<Category[]> {
    return this.http.get<Category[]>('categories');
  }
}
