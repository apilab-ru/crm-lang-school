import { Component, Input, OnInit } from '@angular/core';
import { ItemsService, PaginationItem } from '../items.service';

@Component({
  selector: 'grid-pagination',
  templateUrl: './pagination.component.html',
  styleUrls: ['./pagination.component.scss']
})
export class PaginationComponent<T> {

  @Input() isShowTotal = true;

  constructor(private itemsService: ItemsService<T>) { }

  get pages(): PaginationItem[] {
    return this.itemsService.pages;
  }

  navigateTo(page: number) {
    this.itemsService.page = page;
  }

  back(): void {
    this.navigateTo(this.itemsService.page - 1);
  }

  forward(): void {
    this.navigateTo(this.itemsService.page + 1);
  }

  get first(): boolean {
    return this.itemsService.page === 1;
  }

  get last(): boolean {
    return this.itemsService.page === this.itemsService.pagesCount;
  }

  get showPagination(): boolean {
    return this.itemsService.pagesCount > 1;
  }

  get total(): number {
    return this.itemsService.data.length;
  }

}
