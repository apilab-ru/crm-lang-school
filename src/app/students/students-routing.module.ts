import { NgModule } from '@angular/core';
import { RouterModule, Routes } from '@angular/router';
import { StudentsListComponent } from './list/list.component';
import { StudentsBrowseComponent } from './browse/browse.component';
import { RouteData } from '../menu-items';

const routes: Routes = [
  {
    path: '',
    component: StudentsListComponent
  },
  {
    path: ':id',
    component: StudentsBrowseComponent,
    data: new RouteData('Ученик')
  }
];

@NgModule({
  imports: [RouterModule.forChild(routes)],
  exports: [RouterModule]
})
export class StudentsRoutingModule {
}
