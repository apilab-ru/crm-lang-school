import { NgModule } from '@angular/core';
import { RouterModule, Routes } from '@angular/router';
import { StudentsListComponent } from './list/list.component';
import { StudentsBrowseComponent } from './browse/browse.component';

const routes: Routes = [
  {
    path: '',
    component: StudentsListComponent
  },
  {
    path: ':id',
    component: StudentsBrowseComponent
  }
];

@NgModule({
  imports: [RouterModule.forChild(routes)],
  exports: [RouterModule]
})
export class StudentsRoutingModule {
}
