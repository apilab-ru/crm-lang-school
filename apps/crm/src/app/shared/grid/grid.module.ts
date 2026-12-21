import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';
import { GridComponent } from './grid.component';
import { MatProgressSpinnerModule } from '@angular/material';
import { RowComponent } from './row/row.component';
import { HeaderComponent } from './header/header.component';
import { GridCellComponent } from './cell/cell.component';
import { PaginationComponent } from './pagination/pagination.component';
import { GridIteratorDirective } from './iterator.directive';

@NgModule({
  imports: [
    CommonModule,
    MatProgressSpinnerModule
  ],
  declarations: [
    GridComponent,
    RowComponent,
    HeaderComponent,
    GridCellComponent,
    PaginationComponent,
    GridIteratorDirective,
  ],
  exports: [
    GridComponent,
    GridIteratorDirective,
    RowComponent,
    HeaderComponent,
    GridCellComponent,
    PaginationComponent,
  ]
})
export class GridModule {
}
