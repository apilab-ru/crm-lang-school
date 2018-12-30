import { Injectable } from '@angular/core';
import { CrmHttpService } from '../crm-http.service';
import { Category } from '../../../api';
import { map, tap } from 'rxjs/operators';
import { Observable, of } from 'rxjs/index';

@Injectable({
  providedIn: 'root'
})
export class CategoriesService {

  private list: Category[] = null;

  constructor(private http: CrmHttpService) {
  }

  getList(): Observable<Category[]> {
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

  loadList(): Observable<Category[]> {
    return this.http.get<Category[]>('categories');
  }
}
