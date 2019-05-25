import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';
import { GridComponent } from './grid.component';
import { RowComponent } from './row/row.component';
import { HeaderComponent } from './header/header.component';
import { GridCellComponent } from './cell/cell.component';
import { GridIteratorDirective } from './iterator.directive';
import { MatPaginatorIntl, MatPaginatorModule, MatProgressSpinnerModule } from '@angular/material';
import { PaginatorComponent } from './paginator/paginator.component';
import { MatPaginatorI18nService } from './mat-paginator-i18n.service';

@NgModule({
  imports: [
    CommonModule,
    MatPaginatorModule,
    MatProgressSpinnerModule,
  ],
  declarations: [
    GridCellComponent,
    GridComponent,
    GridIteratorDirective,
    HeaderComponent,
    RowComponent,
    PaginatorComponent,
  ],
  exports: [
    GridCellComponent,
    GridComponent,
    GridIteratorDirective,
    HeaderComponent,
    RowComponent,
  ],
  providers: [
    {
      provide: MatPaginatorIntl,
      useClass: MatPaginatorI18nService,
    },
  ]
})
export class GridModule {
}
