import { Component, HostBinding, ViewEncapsulation } from '@angular/core';
import { PageEvent } from '@angular/material';
import { GridStateService } from '../grid-state.service';
import { ItemsService } from '../items.service';

@Component({
  selector: 'app-paginator',
  templateUrl: './paginator.component.html',
  styleUrls: ['./paginator.component.scss'],
  encapsulation: ViewEncapsulation.None,
})
export class PaginatorComponent<T> {

  pageSizeOptions = [10, 14, 20, 50];

  @HostBinding('class.grid-paginator') isMainCss = true;

  constructor(
    private stateService: GridStateService,
    private itemsService: ItemsService<T>,
  ) {
  }

  get length(): number {
    return this.itemsService.itemsCount;
  }

  get pageIndex(): number {
    return this.stateService.page - 1;
  }

  get pageSize(): number {
    return this.stateService.itemsPerPage;
  }

  setPage(page: PageEvent): void {
    this.stateService.setPage(page.pageIndex + 1, page.pageSize);
  }

}
