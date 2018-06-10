import {NgModule} from '@angular/core';
import {CommonModule} from '@angular/common';
import {GroupsRoutingModule} from './groups-routing.module';
import {GroupsListComponent} from './list/list.component';
import {SharedModule} from '../shared/shared.module';
import {NgxDatatableModule} from '@swimlane/ngx-datatable';

@NgModule({
    imports: [
        CommonModule,
        GroupsRoutingModule,
        NgxDatatableModule,
        SharedModule
    ],
    declarations: [GroupsListComponent]
})
export class GroupsModule {
}
