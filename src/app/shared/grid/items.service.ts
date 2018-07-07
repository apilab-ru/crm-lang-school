import { Injectable } from '@angular/core';
import { GridCellComponent } from './cell/cell.component';
import { baseSort, SortFunction } from './utils';

export interface PaginationItem {
  caption: string;
  number?: number;
  active?: boolean;
  separator?: boolean;
}

export enum SortType {
  DESC, ASC
}

const firstPage = 1;
const SEPARATOR_CAPTION = '...';
const DEFAULT_PAGINATION_OFFSET = 2;

@Injectable({
  providedIn: 'root'
})
export class ItemsService<T> {

  data: T[];

  limit = 10;

  page = 1;

  sortCell: GridCellComponent<T>;

  sortType: SortType;

  set list(list: T[]) {
    this.data = list;
  }

  get list(): T[] {
    const start = this.limit * (this.page - 1);
    const end = this.page * this.limit;
    return this.dataList.slice(start, end);
  }

  get dataList(): T[] {
    return !this.sortCell
      ? this.data
      : this.data.sort((a, b) => {
        const res = this.sortFunction(a[this.sortCell.sortFiled], b[this.sortCell.sortFiled]);
        if (this.sortType === SortType.ASC) {
          return res;
        } else {
          return res * -1;
        }
      });
  }

  get paginationOffset(): number {
    return DEFAULT_PAGINATION_OFFSET;
  }

  get pagesCount(): number {
    return this.data ? Math.ceil(this.data.length / this.limit) : 0;
  }

  get lastPage(): number {
    return this.data ? this.data.length - 1 : 0;
  }

  get pages(): PaginationItem[] {
    return this.buildPagination(this.page, this.pagesCount, this.paginationOffset);
  }

  get sortCellId(): string {
    return this.sortCell ? this.sortCell.id : null;
  }

  get sortFunction(): SortFunction {
    return (this.sortCell && this.sortCell.sortFunction)
      ? this.sortCell.sortFunction
      : baseSort;
  }

  buildPagination(currentPage: number, lastPage: number, paginationOffset: number): PaginationItem[] {
    const pagination = [
      firstPage,
      this.generateSeparator(firstPage, currentPage, paginationOffset),
      ...this.generateOffsetLeft(currentPage, paginationOffset),
      this.generateCurrentPage(lastPage, currentPage),
      ...this.generateOffsetRight(lastPage, currentPage, paginationOffset),
      this.generateSeparator(lastPage, currentPage, paginationOffset),
      lastPage
    ];

    // Заменяет сепараторы вида: 1 .. 3 4  на  1 2 3 4
    for (let i = 0; i < pagination.length; i++) {
      if (pagination[i] === SEPARATOR_CAPTION) {
        const prev = i - 1;
        const next = i + 1;
        if (+pagination[next] - 1 === +pagination[prev] + 1) {
          pagination[i] = +pagination[next] - 1;
        }
      }
    }

    return pagination
      .filter(item => item !== null)
      .map(item => this.mapPaginationItem(item, currentPage));
  }

  generateSeparator(page: number, currentPage: number, paginationOffset: number): string {
    return Math.abs(page - currentPage) > (paginationOffset + 1) ? SEPARATOR_CAPTION : null;
  }

  generateOffsetLeft(currentPage: number, paginationOffset: number): number[] {
    return this.makeRange(1, paginationOffset + 1)
      .map(value =>
        Math.abs(value - currentPage - 1) <= firstPage + 1
          ? null
          : Math.abs(value - currentPage)).reverse();
  }

  generateOffsetRight(lastPage: number, currentPage: number, paginationOffset: number): number[] {
    return this.makeRange(1, paginationOffset + 1)
      .map(value =>
        currentPage + value >= lastPage
          ? null
          : currentPage + value
      );

  }

  generateCurrentPage(lastPage: number, currentPage: number): number {
    return currentPage !== firstPage && currentPage !== lastPage
      ? currentPage
      : null;
  }

  mapPaginationItem(item: string | number, currentPage: number): PaginationItem {
    if (typeof item === 'string') {
      return {
        caption: SEPARATOR_CAPTION,
        separator: true
      };
    } else {
      return {
        caption: String(item),
        active: item === currentPage,
        number: item
      };
    }
  }

  makeRange(from: number, to: number): number[] {
    const range = [];
    for (let i = from; i < to; i++) {
      range.push(i);
    }
    return range;
  }

  selectCell(cell: GridCellComponent<T>): void {
    this.sortCell = cell;
    this.sortType = SortType.ASC;
  }

  toggleSortType(): void {
    if (this.sortType === SortType.ASC) {
      this.sortType = SortType.DESC;
    } else {
      this.sortType = SortType.ASC;
    }
  }
}
