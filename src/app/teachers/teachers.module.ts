import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';
import { TeachersRoutingModule } from './teachers-routing.module';
import { TeachersListComponent } from './list/list.component';
import { NgxDatatableModule } from '@swimlane/ngx-datatable';

@NgModule({
  imports: [
    CommonModule,
    TeachersRoutingModule,
    NgxDatatableModule
  ],
  declarations: [TeachersListComponent]
})
export class TeachersModule { }
