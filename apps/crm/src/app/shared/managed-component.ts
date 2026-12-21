import { OnDestroy } from '@angular/core';
import { Subject } from 'rxjs';

export class ManagedComponent implements OnDestroy {

  protected destroyed: Subject<void> = new Subject<void>();

  ngOnDestroy(): void {
    this.destroyed.next();
    this.destroyed.complete();
  }

}
