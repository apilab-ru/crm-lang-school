import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';
import { LangsListComponent } from './list/list.component';
import { LangsRoutingModule } from './langs-routing.module';
import { SharedModule } from '../shared/shared.module';
import { LangsEditComponent } from './edit/edit.component';

@NgModule({
  imports: [
    CommonModule,
    LangsRoutingModule,
    SharedModule
  ],
  declarations: [
    LangsListComponent,
    LangsEditComponent
  ]
})
export class LangsModule {
}
