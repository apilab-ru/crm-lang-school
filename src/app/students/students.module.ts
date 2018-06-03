import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';
import { StudentsListComponent } from './list/list.component';
import { StudentsRoutingModule } from './students-routing.module';
import { NgxDatatableModule } from '@swimlane/ngx-datatable';
import { SharedModule } from '../shared/shared.module';
import { StudentsBrowseComponent } from './browse/browse.component';
import { StudentsEditComponent } from './edit/edit.component';

@NgModule({
  imports: [
    CommonModule,
    StudentsRoutingModule,
    NgxDatatableModule,
    SharedModule
  ],
  declarations: [
    StudentsListComponent,
    StudentsBrowseComponent,
    StudentsEditComponent
  ]
})
export class StudentsModule {
}
