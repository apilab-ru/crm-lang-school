import { Injectable } from '@angular/core';
import { CrmHttpService } from '../core/crm-http.service';
import { forkJoin, Observable } from 'rxjs/index';
import { BaseResponse, Group, GroupData, Student } from '../api';
import { map } from 'rxjs/internal/operators';
import { LevelsService } from '../core/services/levels.service';
import { LangsService } from '../langs/langs.service';
import { CoursesService } from '../courses/courses.service';
import { TeachersService } from '../teachers/teachers.service';
import { take } from 'rxjs/operators';

export const GroupStatuses = [
  {
    key: 'other',
    name: 'Другое'
  },
  {
    key: 'work',
    name: 'В работе'
  },
  {
    key: 'recruiting',
    name: 'Набирается'
  }
];

@Injectable({
  providedIn: 'root'
})
export class GroupsService {

  constructor(private http: CrmHttpService,
              private levelsService: LevelsService,
              private langsService: LangsService,
              private coursesService: CoursesService,
              private teachersService: TeachersService) {
  }

  getList(): Observable<Group[]> {
    return this.http.get<Group[]>('groups');
  }

  getListData(): Observable<GroupData[]> {
    return forkJoin(
      this.getList(),
      this.levelsService.getList(),
      this.langsService.getList(),
      this.coursesService.getFullList(),
      this.teachersService.getFullList()
    ).pipe(
      map(data => {
        const [groups, levels, langs, courses, teachers] = data;
        const list: GroupData[] = [];
        groups.forEach(group => {
          list.push({
            ...group,
            level: levels ? levels.find(it => it.id === group.level_id) : null,
            lang: langs ? langs.find(it => it.id === group.lang_id) : null,
            course: courses ? courses.find(it => it.id === group.courses_id) : null,
            teacher: teachers ? teachers.find(it => it.id === group.teacher_id) : null
          });
        });
        return list;
      })
    );
  }

  add(group: Group): Observable<BaseResponse> {
    return this.http.post<BaseResponse>('groups', group);
  }

  update(group: Group, id: number): Observable<BaseResponse> {
    return this.http.patch<BaseResponse>(`groups/${id}`, group);
  }

  delete(id: number): Observable<BaseResponse> {
    return this.http.delete<BaseResponse>(`groups/${id}`)
      .pipe(
        take(1)
      );
  }
}
