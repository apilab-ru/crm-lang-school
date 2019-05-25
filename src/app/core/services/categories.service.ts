import { Injectable } from '@angular/core';
import { CrmHttpService } from '../crm-http.service';
import { Category } from '../../../api';
import { Observable } from 'rxjs';
import { CacheService } from './cache.service';

const EXPIRED = 60 * 60 * 24 * 30;

@Injectable({
  providedIn: 'root'
})
export class CategoriesService {

  private readonly keyList = 'categories-list';

  constructor(
    private http: CrmHttpService,
    private cache: CacheService,
  ) {
    this.cache.register(
      this.keyList,
      this.loadList.bind(this),
      EXPIRED
    );
  }

  getList(): Observable<Category[]> {
    return this.cache.get<Category[]>(this.keyList);
  }

  loadList(): Observable<Category[]> {
    return this.http.get<Category[]>('categories');
  }
}
