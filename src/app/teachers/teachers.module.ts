import {NgModule} from '@angular/core';
import {CommonModule} from '@angular/common';
import {TeachersRoutingModule} from './teachers-routing.module';
import {TeachersListComponent} from './list/list.component';
import {NgxDatatableModule} from '@swimlane/ngx-datatable';
import {SharedModule} from '../shared/shared.module';

@NgModule({
    imports: [
        CommonModule,
        TeachersRoutingModule,
        NgxDatatableModule,
        SharedModule
    ],
    declarations: [TeachersListComponent]
})
export class TeachersModule {
}
