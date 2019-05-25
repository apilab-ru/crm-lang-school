import { Injectable } from '@angular/core';
import { baseSort, SortFunction } from './utils';
import { GridCallback, GridResponse, GridState, SortType } from './interfaces';
import { Observable, of } from 'rxjs';
import { GridStateService } from './grid-state.service';
import { debounceTime, map, mergeMap, tap } from 'rxjs/operators';

@Injectable()
export class ItemsService<T> {

  data: T[];
  itemsCount = null;

  isReload = false;

  private callbackReload: GridCallback<T>;
  private sortFuncMap = new Map<string, SortFunction>();

  constructor(
    private stateService: GridStateService
  ) {
  }

  setSortFunc(field: string, func: SortFunction): void {
    this.sortFuncMap.set(field, func);
  }

  setList(list: T[]): void {
    if (list) {
      this.data = list;
      this.stateService.init();
    }
  }

  setCallback(func: GridCallback<T>): void {
    this.callbackReload = func;
    this.stateService.init();
  }

  getList(): Observable<T[]> {
    return this.stateService
      .changes
      .pipe(
        tap(() => this.isReload = true),
        //debounceTime(0),
        mergeMap(state => {
          return this.callbackReload ? this.callbackReload(state) : of(this.getDataList(state));
        }),
        tap(
          () => this.isReload = false,
          () => this.isReload = false,
          () => this.isReload = false
        ),
        map(response => {
          this.itemsCount = response.count;
          return response.list;
        })
      );
  }

  private getDataList(state: GridState): GridResponse<T> {
    const list: T[] = deepCopy(this.data);
    if (state.sortField) {
      list.sort(this.getSortFunction(state));
    }
    return {
      list: list.splice((state.page - 1) * state.itemsPerPage, state.itemsPerPage),
      page: state.page,
      count: this.data.length
    };
  }

  private getSortFunction(state: GridState): (a: T, b: T) => number {
    const sortFunc = this.sortFuncMap.get(state.sortField) || baseSort;
    return (a: T, b: T) => {
      const res = sortFunc(a[state.sortField], b[state.sortField]);
      return state.sortType === SortType.ASC ? res : inversionOrder(res);
    };
  }
}

function deepCopy(object) {
  return JSON.parse(JSON.stringify(object));
}

function inversionOrder(order: number): number {
  return order * -1;
}

