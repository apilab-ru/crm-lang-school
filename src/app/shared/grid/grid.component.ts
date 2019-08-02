import {
  Component,
  ContentChild,
  HostBinding,
  Input,
  OnInit,
  TemplateRef,
  TrackByFunction,
  ViewEncapsulation
} from '@angular/core';
import { GridIteratorDirective } from './iterator.directive';
import { ItemsService } from './items.service';
import { GridCallback, GridState, RowContext } from './interfaces';
import { GridStateService } from './grid-state.service';
import { Observable } from 'rxjs';

@Component({
  selector: 'grid',
  templateUrl: './grid.component.html',
  providers: [
    ItemsService,
    GridStateService,
  ],
})
export class GridComponent<T> implements OnInit {

  @Input() loading = false;

  @Input() set list(list: T[]) {
    this.itemsService.setList(list);
  }

  @Input() set funcReload(func: GridCallback<T>) {
    this.itemsService.setCallback(func);
  }

  @Input() set state(state: GridState) {
    this.stateService.setState(state);
  }

  @HostBinding('class.grid') isMainClass = true;

  data: T[];

  @ContentChild(GridIteratorDirective) private gridIterator: GridIteratorDirective<T>;

  constructor(
    private itemsService: ItemsService<T>,
    private stateService: GridStateService,
  ) {
  }

  ngOnInit(): void {
    this.itemsService
      .getList()
      .subscribe(list => this.data = list);
  }

  get hasData(): boolean {
    return this.data && !!this.data.length;
  }

  get trackBy(): TrackByFunction<T> {
    return this.gridIterator.gridIterator;
  }

  get rowTemplate(): TemplateRef<RowContext<T>> {
    return this.gridIterator.template;
  }

  get isProcessSpinner(): boolean {
    return this.loading || this.itemsService.isReload;
  }

  get stateChanges(): Observable<GridState> {
    return this.stateService.changes;
  }

  refresh(): void {
    this.stateService.refresh();
  }

}
