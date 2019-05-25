import { Injectable } from '@angular/core';
import { CrmHttpService } from '../crm-http.service';
import { Level } from '../../../api';
import { Observable } from 'rxjs';
import { CacheService } from './cache.service';

const EXPIRED = 60 * 60 * 24 * 30;

@Injectable({
  providedIn: 'root'
})
export class LevelsService {

  private readonly keyList = 'levels-list';

  constructor(
    private http: CrmHttpService,
    private cache: CacheService,
  ) {
    this.cache.register<Level[]>(
      this.keyList,
      this.loadList.bind(this),
      EXPIRED
    );
  }

  getList(): Observable<Level[]> {
    return this.cache.get<Level[]>(this.keyList);
  }

  loadList(): Observable<Level[]> {
    return this.http.get<Level[]>('levels');
  }
}
