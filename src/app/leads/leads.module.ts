import {NgModule} from '@angular/core';
import {CommonModule} from '@angular/common';
import {LeadsListComponent} from './list/list.component';
import {LeadsRoutingModule} from './leads-routing.module';
import {SharedModule} from '../shared/shared.module';
import {NgxDatatableModule} from '@swimlane/ngx-datatable';

@NgModule({
    imports: [
        CommonModule,
        LeadsRoutingModule,
        NgxDatatableModule,
        SharedModule
    ],
    declarations: [LeadsListComponent]
})
export class LeadsModule {
}
