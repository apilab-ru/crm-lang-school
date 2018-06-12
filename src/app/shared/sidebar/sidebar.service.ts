import { Injectable } from '@angular/core';
import { BehaviorSubject, Observable } from 'rxjs/index';

@Injectable({
  providedIn: 'root'
})
export class SidebarService {

  isOpen = new BehaviorSubject<boolean>(true);

  constructor() {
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
}
