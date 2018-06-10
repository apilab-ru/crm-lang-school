import {NgModule} from '@angular/core';
import {CommonModule} from '@angular/common';
import {UsersListComponent} from './list/list.component';
import {UsersRoutingModule} from './users-routing.module';
import {NgxDatatableModule} from '@swimlane/ngx-datatable';

@NgModule({
    imports: [
        CommonModule,
        UsersRoutingModule,
        NgxDatatableModule
    ],
    declarations: [UsersListComponent]
})
export class UsersModule {
}
