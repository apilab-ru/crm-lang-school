import { NgModule } from '@angular/core';
import { RouterModule, Routes } from '@angular/router';
import { UserRole } from '../../api';
import { RoleGuard } from '../core/role.guard';
import { DeliveryListComponent } from './list/list.component';

const routes: Routes = [
  {
    path: '',
    component: DeliveryListComponent,
    data: {
      roles: [UserRole.manager, UserRole.admin]
    },
    canActivate: [RoleGuard]
  }
];

@NgModule({
  imports: [RouterModule.forChild(routes)],
  exports: [RouterModule]
})
export class DeliveryRoutingModule {
}
