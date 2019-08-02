import {
  ChangeDetectionStrategy,
  Component,
  HostBinding,
  HostListener,
  Input,
  OnInit,
  ViewEncapsulation
} from '@angular/core';
import { SortFunction } from '../utils';
import { SortType } from '../interfaces';
import { GridStateService } from '../grid-state.service';
import { ItemsService } from '../items.service';

@Component({
  selector: 'grid-cell',
  templateUrl: './cell.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class GridCellComponent<T> implements OnInit {

  @Input() sortFunction: SortFunction;

  @Input() sortField: string;

  @HostBinding('class.grid__cell') isMainClass = true;

  @HostBinding('class.control')
  @Input()
  control: boolean;

  constructor(
    private itemsService: ItemsService<T>,
    private stateService: GridStateService,
  ) {
  }

  @HostBinding('class.head') get isHead(): boolean {
    return !!this.sortField;
  }

  @HostBinding('class.sort-active') get isSortActive(): boolean {
    return this.stateService.sortField === this.sortField;
  }

  @HostListener('click') onClickCell(): void {
    if (this.isHead) {
      if (this.isSortActive) {
        this.stateService.setOrder(this.sortField, this.isSortAsc ? SortType.DESC : SortType.ASC)
      } else {
        this.stateService.setOrder(this.sortField, SortType.ASC);
      }
    }
  }

  get isSortAsc(): boolean {
    return this.stateService.sortType !== SortType.DESC;
  }

  get isSortDesc(): boolean {
    return this.stateService.sortType === SortType.DESC;
  }

  ngOnInit(): void {
    if (this.sortFunction) {
      this.itemsService.setSortFunc(this.sortField, this.sortFunction);
    }
  }

}
