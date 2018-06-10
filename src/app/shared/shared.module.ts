import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';
import { AppFormsModule } from './forms/forms.module';
import { SideBarComponent } from './side-bar/side-bar.component';
import { UserPhotoComponent } from './user/photo/photo.component';
import { UserComponent } from './user/user.component';
import { StubComponent } from './stub/stub.component';
import { RouterModule } from '@angular/router';
import { PipesModule } from './pipes/pipes.module';
import { FiltersComponent } from './filters/filters.component';
import { ModalModule } from './modal/modal.module';
import { MatRadioModule } from '@angular/material/radio';
import { MatSelectModule } from '@angular/material/select'

@NgModule({
  imports: [
    CommonModule,
    AppFormsModule,
    RouterModule,
    PipesModule,
    ModalModule,
    MatRadioModule,
    MatSelectModule
  ],
  declarations: [
    SideBarComponent,
    UserComponent,
    UserPhotoComponent,
    StubComponent,
    FiltersComponent
  ],
  exports: [
    AppFormsModule,
    UserComponent,
    UserPhotoComponent,
    SideBarComponent,
    PipesModule,
    FiltersComponent,
    ModalModule,
    MatRadioModule,
    MatSelectModule
  ]
})
export class SharedModule {
}
