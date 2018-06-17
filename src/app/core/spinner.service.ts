import { Injectable } from '@angular/core';
import { Observable, Subject } from 'rxjs/index';

@Injectable({
  providedIn: 'root'
})
export class SpinnerService {

  private subject = new Subject<boolean>();

  constructor() {
  }

  get changes(): Observable<boolean> {
    return this.subject.asObservable();
  }

  show(): void {
    this.subject.next(true);
  }

  hide(): void {
    this.subject.next(false);
  }
}
