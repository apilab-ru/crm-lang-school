import { Injectable } from '@angular/core';
import { GridState, SortType } from './interfaces';
import { Observable, ReplaySubject } from 'rxjs';

@Injectable()
export class GridStateService {

  private state: GridState = {
    sortField: null,
    sortType: null,
    page: 1,
    itemsPerPage: 10
  };

  private state$ = new ReplaySubject<GridState>(1);

  init(): void {
    this.state$.next(this.state);
  }

  setState(state: GridState): void {
    if (state) {
      this.state = {
        ...this.state,
        ...state
      };
    }
  }

  setOrder(sortField: string, sortType: SortType): void {
    this.state = {
      ...this.state,
      sortField,
      sortType
    };
    this.state$.next(this.state);
  }

  setPage(page: number, itemsPerPage: number): void {
    this.state = {
      ...this.state,
      page,
      itemsPerPage
    };
    this.state$.next(this.state);
  }

  refresh(): void {
    this.state$.next(this.state);
  }

  get changes(): Observable<GridState> {
    return this.state$.asObservable();
  }

  get sortField(): string {
    return this.state.sortField;
  }

  get sortType(): SortType {
    return this.state.sortType;
  }

  get page(): number {
    return this.state.page;
  }

  get itemsPerPage(): number {
    return this.state.itemsPerPage;
  }

}
