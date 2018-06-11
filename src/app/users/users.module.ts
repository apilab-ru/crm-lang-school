import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';
import { UsersListComponent } from './list/list.component';
import { UsersRoutingModule } from './users-routing.module';
import { NgxDatatableModule } from '@swimlane/ngx-datatable';
import { SharedModule } from '../shared/shared.module';
import { UsersEditComponent } from './edit/edit.component';

@NgModule({
  imports: [
    CommonModule,
    UsersRoutingModule,
    NgxDatatableModule,
    SharedModule
  ],
  declarations: [
    UsersListComponent,
    UsersEditComponent
  ]
})
export class UsersModule {
}
