import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';
import { AppFormsModule } from './forms/forms.module';
import { SideBarComponent } from './sidebar/sidebar.component';
import { UserPhotoComponent } from './user/photo/photo.component';
import { UserComponent } from './user/user.component';
import { StubComponent } from './stub/stub.component';
import { RouterModule } from '@angular/router';
import { PipesModule } from './pipes/pipes.module';
import { FiltersComponent } from './filters/filters.component';
import { ModalModule } from './modal/modal.module';
import { MatRadioModule } from '@angular/material/radio';
import { MatSelectModule } from '@angular/material/select';
import { BreadcrumbsComponent } from './breadcrumbs/breadcrumbs.component';
import { TabsComponent } from './tabs/tabs.component';
import { TabComponent } from './tabs/tab/tab.component';
import { MatProgressSpinnerModule, MatSnackBar, MatSnackBarModule } from '@angular/material';
import { ConfirmComponent } from './confirm/confirm.component';
import { HeaderComponent } from './header/header.component';
import { HeaderContentDirective } from './header/header-content.directive';
import { EntityComponent } from './entity/entity.component';
import { RoleDirective } from './role.directive';
import { GridComponent } from './grid/grid.component';
import { GridModule } from './grid/grid.module';

@NgModule({
  imports: [
    CommonModule,
    AppFormsModule,
    RouterModule,
    PipesModule,
    ModalModule,
    MatRadioModule,
    MatSelectModule,
    MatSnackBarModule,
    MatProgressSpinnerModule,
    GridModule,
  ],
  entryComponents: [
    ConfirmComponent
  ],
  declarations: [
    ConfirmComponent,
    SideBarComponent,
    UserComponent,
    UserPhotoComponent,
    StubComponent,
    FiltersComponent,
    BreadcrumbsComponent,
    TabsComponent,
    TabComponent,
    HeaderComponent,
    HeaderContentDirective,
    EntityComponent,
    RoleDirective,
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
    MatSelectModule,
    BreadcrumbsComponent,
    TabsComponent,
    TabComponent,
    MatSnackBarModule,
    MatProgressSpinnerModule,
    HeaderComponent,
    HeaderContentDirective,
    EntityComponent,
    RoleDirective,
    GridModule,
  ],
  providers: [
    MatSnackBar
  ]
})
export class SharedModule {
}
