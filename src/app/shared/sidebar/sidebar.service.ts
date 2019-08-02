import { Injectable } from '@angular/core';
import { BehaviorSubject, Observable } from 'rxjs';
import { LayoutService } from '../../core/services/layout.service';

@Injectable({
  providedIn: 'root'
})
export class SidebarService {

  isOpen = new BehaviorSubject<boolean>(true);

  constructor(
    private layoutService: LayoutService,
  ) {
    if (this.layoutService.isMobile) {
      this.close();
    }
  }

  get isCollapse(): boolean {
    return !this.isOpen.getValue();
  }

  get changes(): Observable<boolean> {
    return this.isOpen.asObservable();
  }

  toggle(): void {
    this.isOpen.next(!this.isOpen.getValue());
  }

  close(): void {
    this.isOpen.next(false);
  }
}
