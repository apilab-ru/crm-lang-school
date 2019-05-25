import { Observable } from 'rxjs';

export enum SortType {
  DESC = 'DESC',
  ASC = 'ASC'
}

export interface RowContext<T> {
  $implicit: T;
}

export interface GridState {
  page?: number;
  itemsPerPage?: number;
  sortType?: SortType;
  sortField?: string;
}

export interface GridResponse<T> {
  list: T[];
  page: number;
  count: number;
}

export type GridCallback<T> = (state: GridState) => Observable<GridResponse<T>>;
