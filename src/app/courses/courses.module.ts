import {NgModule} from '@angular/core';
import {CommonModule} from '@angular/common';
import {CoursesListComponent} from './list/list.component';
import {CoursesRoutingModule} from './courses-routing.module';
import {SharedModule} from '../shared/shared.module';
import {NgxDatatableModule} from '@swimlane/ngx-datatable';
import {CoursesEditComponent} from './edit/edit.component';

@NgModule({
    imports: [
        CommonModule,
        CoursesRoutingModule,
        NgxDatatableModule,
        SharedModule
    ],
    declarations: [CoursesListComponent, CoursesEditComponent]
})
export class CoursesModule {
}
