import { NgModule } from '@angular/core';
import { RouterModule, Routes } from '@angular/router';
import { GroupsListComponent } from './list/list.component';


const routes: Routes = [
  {
    path: '',
    component: GroupsListComponent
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
export class GroupsRoutingModule {
}
