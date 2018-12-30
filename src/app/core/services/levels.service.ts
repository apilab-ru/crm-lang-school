import { Injectable } from '@angular/core';
import { CrmHttpService } from '../crm-http.service';
import { Level } from '../../../api';
import { map, tap } from 'rxjs/operators';
import { Observable, of } from 'rxjs/index';

@Injectable({
  providedIn: 'root'
})
export class LevelsService {

  private list: Level[] = null;

  constructor(private http: CrmHttpService) {
  }

  getList(): Observable<Level[]> {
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

  loadList(): Observable<Level[]> {
    return this.http.get<Level[]>('levels');
  }
}
