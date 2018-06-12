import {NgModule} from '@angular/core';
import {CommonModule} from '@angular/common';
import {GroupsRoutingModule} from './groups-routing.module';
import {GroupsListComponent} from './list/list.component';
import {SharedModule} from '../shared/shared.module';
import {NgxDatatableModule} from '@swimlane/ngx-datatable';
import { GroupsEditComponent } from './edit/edit.component';

@NgModule({
    imports: [
        CommonModule,
        GroupsRoutingModule,
        NgxDatatableModule,
        SharedModule
    ],
    declarations: [GroupsListComponent, GroupsEditComponent]
})
export class GroupsModule {
}
