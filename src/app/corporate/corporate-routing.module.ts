import { NgModule } from '@angular/core';
import { RouterModule, Routes } from '@angular/router';
import { CorporateComponent } from './corporate.component';
import { RouteData } from '../menu-items';
import { CorporateGroupsComponent } from './groups/groups.component';
import { CorporateTransactionsComponent } from './transactions/transactions.component';

const routes: Routes = [
  {
    path: ':id',
    component: CorporateComponent,
    data: new RouteData('Личный кабинет'),
    children: [
      {
        path: 'groups',
        data: new RouteData('Группы'),
        component: CorporateGroupsComponent
      },
      {
        path: 'transactions',
        data: new RouteData('Финансы'),
        component: CorporateTransactionsComponent
      },
      {
        path: '',
        redirectTo: 'groups'
      }
    ]
  }
];

@NgModule({
  imports: [RouterModule.forChild(routes)],
  exports: [RouterModule]
})
export class CorporateRoutingModule {
}
