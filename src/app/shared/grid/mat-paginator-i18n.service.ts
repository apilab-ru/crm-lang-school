import { Injectable } from '@angular/core';
import { MatPaginatorIntl } from '@angular/material';

const ITEMS_PER_PAGE = 'Элементов на страницу';
const NEXT_PAGE = 'Следующая страница';
const PREV_PAGE = 'Предыдущая страница';
const FIRST_PAGE = 'Первая страница';
const LAST_PAGE = 'Последняя страница';

@Injectable()
export class MatPaginatorI18nService extends MatPaginatorIntl {
  public constructor() {
    super();
    this.getAndInitTranslations();
  }

  public getRangeLabel = (page: number, pageSize: number, length: number): string => {
    if (length === 0 || pageSize === 0) {
      return `0 / ${length}`;
    }

    length = Math.max(length, 0);

    const startIndex: number = page * pageSize;
    const endIndex: number = startIndex < length
      ? Math.min(startIndex + pageSize, length)
      : startIndex + pageSize;

    return `${startIndex + 1} - ${endIndex} / ${length}`;
  };

  public getAndInitTranslations(): void {
    this.itemsPerPageLabel = ITEMS_PER_PAGE;
    this.nextPageLabel = NEXT_PAGE;
    this.previousPageLabel = PREV_PAGE;
    this.firstPageLabel = FIRST_PAGE;
    this.lastPageLabel = LAST_PAGE;
  }
}
