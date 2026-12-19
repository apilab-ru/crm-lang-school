import { NgModule } from '@angular/core';
import { RouterModule, Routes } from '@angular/router';
import { StudentsListComponent } from './list/list.component';
import { StudentsBrowseComponent } from './browse/browse.component';
import { RouteData } from '../menu-items';
import { StudentTransactionsComponent } from './browse/transactions/transactions.component';
import { StudentAttendanceComponent } from './browse/attendance/attendance.component';
import { StudentGroupsComponent } from './browse/groups/groups.component';
import { RoleGuard } from '../core/role.guard';
import { UserRole } from '../../api';
import { StudentCoursesComponent } from './browse/courses/courses.component';
import { StudentBrowseManualsComponent } from './browse/manuals/manuals.component';

const routes: Routes = [
  {
    path: '',
    component: StudentsListComponent,
    data: {
      roles: [UserRole.admin, UserRole.manager, UserRole.teacher]
    },
    canActivate: [RoleGuard]
  },
  {
    path: ':id',
    component: StudentsBrowseComponent,
    data: new RouteData('Ученик'),
    children: [
      {
        path: 'transactions',
        component: StudentTransactionsComponent,
        data: new RouteData('Баланс'),
      },
      {
        path: 'attendance',
        component: StudentAttendanceComponent,
        data: new RouteData('Посещения'),
      },
      {
        path: 'courses',
        component: StudentCoursesComponent,
        data: new RouteData('Курсы'),
      },
      {
        path: 'groups',
        component: StudentGroupsComponent,
        data: new RouteData('Группы'),
      },
      {
        path: 'manuals',
        component: StudentBrowseManualsComponent,
        data: new RouteData('Полезные материалы'),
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
export class StudentsRoutingModule {
}
