import { Inject, Injectable } from '@angular/core';
import { BehaviorSubject, fromEvent, Observable, Subject } from 'rxjs';
import { debounceTime } from 'rxjs/operators';
import { DOCUMENT } from '@angular/common';

export enum LayoutSize {
  MOBILE,
  TABLET,
  DESKTOP
}

export const LAYOUT_BREAKPOINTS_MAP = new Map<LayoutSize, number>([
  [LayoutSize.DESKTOP, 1366],
  [LayoutSize.TABLET, 768],
  [LayoutSize.MOBILE, 0],
]);

export const LAYOUT_BREAKPOINT_LIST = Array.from(LAYOUT_BREAKPOINTS_MAP, item => {
  return {
    key: item[0],
    size: item[1]
  };
});

declare global {
  interface Window {
    layoutService: LayoutService;
  }
}

@Injectable({
  providedIn: 'root'
})
export class LayoutService {

  private readonly debounceTime = 10;
  private readonly breakpointList = LAYOUT_BREAKPOINT_LIST;

  private size$ = new BehaviorSubject<LayoutSize>(null);
  private resize$ = new Subject<void>();

  constructor(
    @Inject(DOCUMENT) private document: Document,
  ) {
    fromEvent(window, 'resize')
      .pipe(debounceTime(this.debounceTime))
      .subscribe(() => {
        this.size$.next(this.findBreakpoint());
        this.resize$.next();
      });

    this.size$.next(this.findBreakpoint());
    window.layoutService = this;
  }

  get isMobile(): boolean {
    return this.getSize() === LayoutSize.MOBILE;
  }

  get isTablet(): boolean {
    return this.getSize() === LayoutSize.TABLET;
  }

  get isDesktop(): boolean {
    return this.getSize() === LayoutSize.DESKTOP;
  }

  sizeChanges(): Observable<void> {
    return this.resize$.asObservable();
  }

  private getSize(): LayoutSize {
    return this.size$.getValue();
  }

  private findBreakpoint(): LayoutSize {
    const width = document.querySelector('html').offsetWidth;
    for (const breakpoint of this.breakpointList) {
      if (breakpoint.size <= width) {
        return breakpoint.key;
      }
    }
  }
}
