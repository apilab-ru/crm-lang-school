import {NgModule} from '@angular/core';
import {CommonModule} from '@angular/common';
import {CoursesListComponent} from './list/list.component';
import {CoursesRoutingModule} from './courses-routing.module';
import {SharedModule} from '../shared/shared.module';
import {CoursesEditComponent} from './edit/edit.component';

@NgModule({
    imports: [
        CommonModule,
        CoursesRoutingModule,
        SharedModule
    ],
    declarations: [CoursesListComponent, CoursesEditComponent]
})
export class CoursesModule {
}
