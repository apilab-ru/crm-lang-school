import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';
import { CorporateComponent } from './corporate.component';
import { CorporateRoutingModule } from './corporate-routing.module';
import { SharedModule } from '../shared/shared.module';
import { CorporateGroupsComponent } from './groups/groups.component';
import { CorporateTransactionsComponent } from './transactions/transactions.component';
import { CorporateTransactionsAddComponent } from './transactions/add/add.component';

@NgModule({
  imports: [
    CommonModule,
    CorporateRoutingModule,
    SharedModule
  ],
  declarations: [
    CorporateComponent,
    CorporateGroupsComponent,
    CorporateTransactionsComponent,
    CorporateTransactionsAddComponent
  ]
})
export class CorporateUserModule {
}
