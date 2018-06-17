import {
  Component,
  EventEmitter,
  Injector,
  Input,
  OnInit,
  Output,
  TemplateRef,
  ViewChild,
  ViewContainerRef
} from '@angular/core';
import { FullscreenOverlayContainer, Overlay, OverlayConfig, OverlayContainer } from '@angular/cdk/overlay';
import { TemplatePortal } from '@angular/cdk/portal';
import { OverlayRef } from '@angular/cdk/overlay/typings/overlay-ref';
import { filter, take, takeUntil } from 'rxjs/operators';
import { PositionStrategy } from '@angular/cdk/overlay/typings/position/position-strategy';
import { Observable, Subject } from 'rxjs';
import { MODAL_ANIMATE, TIME_MODAL_TOGGLE } from './modal.animate';
import { NavigationStart, Router } from '@angular/router';
import { ManagedComponent } from '../managed-component';

@Component({
  selector: 'app-modal',
  templateUrl: './modal.component.html',
  exportAs: 'appModal',
  providers: [{ provide: OverlayContainer, useClass: FullscreenOverlayContainer }],
  animations: MODAL_ANIMATE
})
export class ModalComponent extends ManagedComponent implements OnInit {

  @ViewChild('modalContent') modalContent: TemplateRef<{}>;

  @Output() backdropClick = new EventEmitter<{}>();

  @Input() position: PositionStrategy;

  isOpen: boolean = false;

  private subjectClose: Subject<{}>;

  private overlayRef: OverlayRef;

  constructor(private overlay: Overlay,
              private injector: Injector,
              private viewContainer: ViewContainerRef,
              private router: Router) {
    super();
  }

  ngOnInit(): void {
    this.router.events
      .pipe(
        filter((event) => event instanceof NavigationStart),
        takeUntil(this.destroyed)
      )
      .subscribe(() => {
        if (this.isOpen) {
          this.close();
        }
      });
  }

  toggle(): void {
    this.open();
  }

  open(): Observable<{}> {
    if (this.isOpen) {
      throw new Error('Попытка второго открытия модального окна');
    }

    this.isOpen = true;

    let positionStrategy;
    if (this.position) {
      positionStrategy = this.position;
    } else {
      positionStrategy = this.overlay.position()
        .global()
        .centerHorizontally()
        .centerVertically();
    }

    const overlayConfig = new OverlayConfig({
      hasBackdrop: true,
      backdropClass: 'backdrop-primary',
      scrollStrategy: this.overlay.scrollStrategies.block(),
      positionStrategy
    });

    this.overlayRef = this.overlay.create(overlayConfig);

    this.overlayRef.backdropClick()
      .pipe(take(1))
      .subscribe(() => this.onBackdropClick());

    const portal = new TemplatePortal(this.modalContent, this.viewContainer, this.injector);
    this.overlayRef.attach(portal);

    // Для подписки на закрытие окна
    this.subjectClose = new Subject<{}>();
    return this.subjectClose.asObservable().pipe(take(1));
  }

  onBackdropClick(): void {
    if (this.backdropClick.observers.length !== 0) {
      this.backdropClick.emit();
    } else {
      this.close();
    }
  }

  close(): void {
    this.isOpen = false;
    this.dispose();
    /*setTimeout(() => {
      this.dispose();
    }, TIME_MODAL_TOGGLE);*/
  }

  dispose(): void {
    if (this.overlayRef) {
      this.subjectClose.next();
      this.overlayRef.dispose();
    }
  }

}
