import { NgModule } from '@angular/core';
import { RouterModule, Routes } from '@angular/router';
import { CoursesListComponent } from './list/list.component';
import { RouteData } from '../menu-items';

const routes: Routes = [
  {
    path: '',
    component: CoursesListComponent,
    data: new RouteData('Список')
  },
];

@NgModule({
  imports: [RouterModule.forChild(routes)],
  exports: [RouterModule]
})
export class CoursesRoutingModule {
}
