import { NgModule } from '@angular/core';
import { RouterModule, Routes } from '@angular/router';
import { GroupsListComponent } from './list/list.component';
import { GroupBrowseComponent } from './browse/browse.component';
import { GroupAttendanceComponent } from './browse/attendance/attendance.component';
import { GroupScheduleComponent } from './browse/schedule/schedule.component';
import { GroupStudentsComponent } from './browse/students/students.component';
import { RouteData } from '../menu-items';
import { GroupStatisticComponent } from './browse/statistic/statistic.component';


const routes: Routes = [
  {
    path: '',
    component: GroupsListComponent
  },
  {
    path: ':id',
    component: GroupBrowseComponent,
    data: new RouteData('Группа'),
    children: [
      {
        path: 'attendance',
        component: GroupAttendanceComponent,
        data: new RouteData('Посещения')
      },
      {
        path: 'statistic',
        component: GroupStatisticComponent,
        data: new RouteData('Статистика')
      },
      {
        path: 'schedule',
        component: GroupScheduleComponent,
        data: new RouteData('Расписание')
      },
      {
        path: 'students',
        component: GroupStudentsComponent,
        data: new RouteData('Участники')
      },
      {
        path: '',
        redirectTo: 'attendance'
      }
    ]
  }
];

@NgModule({
  imports: [RouterModule.forChild(routes)],
  exports: [RouterModule]
})
export class GroupsRoutingModule {
}
