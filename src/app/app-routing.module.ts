import { NgModule } from '@angular/core';
import { RouterModule, Routes } from '@angular/router';
import { StubComponent } from './shared/stub/stub.component';
import { DashboardComponent } from './dashboard/dashboard.component';

const routes: Routes = [
  {
    path: '',
    component: DashboardComponent,
  },
  {
    path: 'leads',
    loadChildren: './leads/leads.module#LeadsModule',
  },
  {
    path: 'users',
    loadChildren: './users/users.module#UsersModule',
  },
  {
    path: 'students',
    loadChildren: './students/students.module#StudentsModule',
  },
  {
    path: 'groups',
    loadChildren: './groups/groups.module#GroupsModule',
  },
  {
    path: 'teachers',
    loadChildren: './teachers/teachers.module#TeachersModule',
  },
  {
    path: '**',
    component: StubComponent
  }
];

@NgModule({
  imports: [RouterModule.forRoot(routes)],
  exports: [RouterModule]
})
export class AppRoutingModule {
}
