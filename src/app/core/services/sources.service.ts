import { Injectable } from '@angular/core';
import { Observable, of } from 'rxjs/index';
import { CrmHttpService } from '../crm-http.service';
import { Source } from '../../../api';
import { map, tap } from 'rxjs/operators';

@Injectable({
  providedIn: 'root'
})
export class SourcesService {

  private list: Source[] = null;

  constructor(private http: CrmHttpService) {
  }

  getList(): Observable<Source[]> {
    if (this.list) {
      return of(this.list);
    } else {
      return this.loadList()
        .pipe(
          tap(list => this.list = list),
          map(() => this.list)
        );
    }
  }

  loadList(): Observable<Source[]> {
    return this.http.get<Source[]>('sources');
  }
}
