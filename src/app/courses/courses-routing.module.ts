import { NgModule } from '@angular/core';
import { RouterModule, Routes } from '@angular/router';
import { CoursesListComponent } from './list/list.component';

const routes: Routes = [
  {
    path: '',
    component: CoursesListComponent
  },
  /*{
    path: ':id',
    loadChildren: './browse/student-browse.module#StudentBrowseModule'
  }*/
];

@NgModule({
  imports: [RouterModule.forChild(routes)],
  exports: [RouterModule]
})
export class CoursesRoutingModule {
}
