import { Injectable, OnDestroy } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { FormGroup } from '@angular/forms';
import { BehaviorSubject, Observable, Subject } from 'rxjs';
import { filter, takeUntil } from 'rxjs/operators';
import { GridComponent } from '../../shared/grid/grid.component';
import { GridState } from '../../shared/grid/interfaces';

export interface StateChange<T> {
  filter: T;
  state: GridState;
}

@Injectable()
export class FilterQueryService<T> implements OnDestroy {

  private form: FormGroup;
  private data: T & GridState;
  private data$ = new BehaviorSubject<StateChange<T>>(null);

  private baseFilter: T;
  private destroy$ = new Subject<void>();

  private skipRouteChange = false;

  constructor(
    private route: ActivatedRoute,
    private router: Router,
  ) {
  }

  connect(form: FormGroup, baseFilter: T, grid: GridComponent<any>): FilterQueryService<T> {
    this.baseFilter = baseFilter;
    const initData = FilterQuery.unSerialize(
      this.route.snapshot.queryParamMap.get('filter')
    );

    grid.stateChanges
      .subscribe(state => {
        this.mergeData(state);
      });

    this.form = form;

    if (initData) {
      this.form.patchValue(initData);
      this.data = initData;
    }

    this.form
      .valueChanges
      .pipe(takeUntil(this.destroy$))
      .subscribe((data: T) => {

        this.data = {
          ...this.data,
          page: 1,
          ...data
        };

        this.data$.next({
          filter: data,
          state: this.getState(this.data, this.baseFilter)
        });
        this.updateQuery(this.data);
      });

    this.route
      .queryParams
      .pipe(
        takeUntil(this.destroy$),
        filter(() => {
          if (this.skipRouteChange) {
            this.skipRouteChange = false;
            return false;
          } else {
            return true;
          }
        }),
        filter(params => !!params.filter)
      )
      .subscribe(params => {
        const data = FilterQuery.unSerialize(params.filter);
        const state = this.getState(data, this.baseFilter);
        this.form.patchValue(this.data, {
          emitEvent: false
        });
        this.data$.next({
          filter: data,
          state: state
        });
      });

    return this;
  }

  get dataChanges(): Observable<StateChange<T>> {
    return this.data$.asObservable().pipe(
      filter(state => !!state)
    );
  }

  mergeData(state: GridState): void {
    this.data = {
      ...this.data,
      ...state
    };
    this.updateQuery(this.data);
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
  }

  private updateQuery(data: T & GridState): void {
    this.skipRouteChange = true;
    FilterQuery.navigate(this.router, data);
  }

  private getState(data: T & GridState, filterValues: T): GridState {
    const state = {};
    Object.keys(data).forEach(key => {
      if (filterValues[key] === undefined) {
        state[key] = data[key];
      }
    });
    return state as GridState;
  }
}

export class FilterQuery {

  static clearData(data: any): any {
    const result = {};
    Object.keys(data).forEach(key => {
      if (data[key] || data[key] === false) {
        result[key] = data[key];
      }
    });
    return result;
  }

  static serialize(data: any): string {
    return JSON.stringify(FilterQuery.clearData(data));
  }

  static unSerialize(query: string) {
    return JSON.parse(query);
  }

  static link(path: string, data: any): string {
    return path + `?filter=` + this.serialize(data);
  }

  static navigate(router: Router, data: any, commands: any[] = []): Promise<boolean> {
    const urlTree = router.createUrlTree(commands, {
      queryParams: { filter: FilterQuery.serialize(data) },
      queryParamsHandling: 'merge',
      preserveFragment: true
    });
    return router.navigateByUrl(urlTree);
  }

}
