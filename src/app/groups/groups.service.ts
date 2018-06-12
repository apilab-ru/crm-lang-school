import { Injectable } from '@angular/core';
import { CrmHttpService } from '../core/crm-http.service';
import { forkJoin, Observable } from 'rxjs/index';
import { Group, GroupData } from '../api';
import { map } from 'rxjs/internal/operators';
import { LevelsService } from '../core/services/levels.service';
import { LangsService } from '../langs/langs.service';

@Injectable({
  providedIn: 'root'
})
export class GroupsService {

  constructor(private http: CrmHttpService,
              private levelsService: LevelsService,
              private langsService: LangsService) {
  }

  getList(): Observable<Group[]> {
    return this.http.get<Group[]>('groups');
  }

  getListData(): Observable<GroupData[]> {
    return forkJoin(
      this.getList(),
      this.levelsService.getList(),
      this.langsService.getList()
    ).pipe(
      map(data => {
        const [groups, levels, langs] = data;
        const list: GroupData[] = [];
        groups.forEach(group => {
          list.push({
            ...group,
            level: levels.find(it => it.id === group.level_id),
            lang: langs.find(it => it.id === group.lang_id)
          });
        });
        return list;
      })
    );
  }
}
