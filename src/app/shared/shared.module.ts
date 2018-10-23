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
import { GridModule } from './grid/grid.module';
import { DocsComponent } from '../docs/docs.component';

@NgModule({
  imports: [
    AppFormsModule,
    CommonModule,
    GridModule,
    MatProgressSpinnerModule,
    MatRadioModule,
    MatSelectModule,
    MatSnackBarModule,
    ModalModule,
    PipesModule,
    RouterModule,
  ],
  entryComponents: [
    ConfirmComponent
  ],
  declarations: [
    BreadcrumbsComponent,
    ConfirmComponent,
    DocsComponent,
    EntityComponent,
    FiltersComponent,
    HeaderComponent,
    HeaderContentDirective,
    RoleDirective,
    SideBarComponent,
    StubComponent,
    TabComponent,
    TabsComponent,
    UserComponent,
    UserPhotoComponent,
  ],
  exports: [
    AppFormsModule,
    BreadcrumbsComponent,
    DocsComponent,
    EntityComponent,
    FiltersComponent,
    GridModule,
    HeaderComponent,
    HeaderContentDirective,
    MatProgressSpinnerModule,
    MatRadioModule,
    MatSelectModule,
    MatSnackBarModule,
    ModalModule,
    PipesModule,
    RoleDirective,
    SideBarComponent,
    TabComponent,
    TabsComponent,
    UserComponent,
    UserPhotoComponent,
  ],
  providers: [
    MatSnackBar
  ]
})
export class SharedModule {
}
