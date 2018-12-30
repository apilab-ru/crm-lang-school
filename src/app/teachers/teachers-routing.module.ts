import { NgModule } from '@angular/core';
import { RouterModule, Routes } from '@angular/router';
import { TeachersListComponent } from './list/list.component';
import { TeacherBrowseComponent } from './browse/browse.component';
import { RouteData } from '../menu-items';
import { TeacherGroupsComponent } from './browse/groups/groups.component';
import { TeacherLessonsComponent } from './browse/lessons/lessons.component';
import { TeacherScheduleComponent } from './browse/schedule/schedule.component';
import { UserRole } from '../../api';
import { RoleGuard } from '../core/role.guard';

const routes: Routes = [
  {
    path: '',
    component: TeachersListComponent,
    data: {
      roles: [UserRole.manager, UserRole.admin]
    },
    canActivate: [RoleGuard]
  },
  {
    path: ':id',
    component: TeacherBrowseComponent,
    children: [
      {
        path: 'schedule',
        component: TeacherScheduleComponent,
        data: new RouteData('Расписание'),
      },
      {
        path: 'groups',
        component: TeacherGroupsComponent,
        data: new RouteData('Группы'),
      },
      {
        path: 'lessons',
        component: TeacherLessonsComponent,
        data: new RouteData('Проведённые занятия'),
      },
      {
        path: '',
        redirectTo: 'schedule'
      }
    ]
  }
];

@NgModule({
  imports: [RouterModule.forChild(routes)],
  exports: [RouterModule]
})
export class TeachersRoutingModule {
}
