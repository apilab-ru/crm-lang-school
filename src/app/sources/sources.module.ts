import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';
import { SourceListComponent } from './source-list/source-list.component';
import { SourcesRoutingModule } from './sources-routing.module';
import { SharedModule } from '../shared/shared.module';
import { SourceEditComponent } from './source-edit/source-edit.component';

@NgModule({
  declarations: [
    SourceListComponent,
    SourceEditComponent
  ],
  imports: [
    CommonModule,
    SourcesRoutingModule,
    SharedModule,
  ]
})
export class SourcesModule {
}
