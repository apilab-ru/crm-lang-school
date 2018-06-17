import { Injectable } from '@angular/core';
import { GroupData } from '../../api';
import { Observable, ReplaySubject } from 'rxjs/index';
import { GroupsService } from '../groups.service';
import { tap } from 'rxjs/internal/operators';

@Injectable({
  providedIn: 'root'
})
export class GroupBrowseService {

  group = new ReplaySubject<GroupData>(1);

  constructor(private groupsService: GroupsService) {
  }

  loadGroup(id: number): Observable<GroupData> {
    return this.groupsService.loadGroupData(id)
      .pipe(
        tap(group => this.group.next(group))
      );
  }

  getGroup(): Observable<GroupData> {
    return this.group.asObservable();
  }
}
