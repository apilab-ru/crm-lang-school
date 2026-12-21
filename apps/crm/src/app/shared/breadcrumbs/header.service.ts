import { Injectable, TemplateRef } from '@angular/core';
import { ReplaySubject, Observable } from 'rxjs';

const REPLAY_BUFFER_SIZE = 1;

@Injectable()
export class HeaderService {

  private contentSubject: ReplaySubject<TemplateRef<{}>> = new ReplaySubject(REPLAY_BUFFER_SIZE);

  get contentChanges(): Observable<TemplateRef<{}>> {
    return this.contentSubject.asObservable();
  }

  updateContent(el: TemplateRef<{}>): void {
    this.contentSubject.next(el);
  }

}
