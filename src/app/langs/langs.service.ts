import { Injectable } from '@angular/core';
import { CrmHttpService } from '../core/crm-http.service';
import { Lang } from '../api';
import { map, tap } from 'rxjs/operators';
import { Observable, of } from 'rxjs/index';

@Injectable({
  providedIn: 'root'
})
export class LangsService {

  private list: Lang[] = null;

  constructor(private http: CrmHttpService) {
  }

  getFullList(): Observable<Lang[]> {
    if (this.list) {
      return of(this.list);
    } else {
      return this.getList()
        .pipe(
          tap(list => this.list = list),
          map(() => this.list)
        );
    }
  }

  getList(): Observable<Lang[]> {
    return this.http.get<Lang[]>('langs');
  }
}
