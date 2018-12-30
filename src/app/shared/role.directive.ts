import { Directive, ElementRef, Input, OnInit, Renderer2 } from '@angular/core';
import { User, UserRole } from '../../api';
import { UserService } from '../core/user.service';
import { ManagedComponent } from './managed-component';
import { takeUntil } from 'rxjs/internal/operators';

@Directive({
  selector: '[appRole]'
})
export class RoleDirective extends ManagedComponent implements OnInit {

  @Input()
  set appRole(roles: UserRole[] | UserRole) {
    if (roles instanceof Array) {
      this.roles = roles;
    } else {
      this.roles = [roles];
    }
  }

  private roles: UserRole[];

  private readonly HIDE_CLASS = 'hidden-access';

  constructor(private element: ElementRef,
              private renderer: Renderer2,
              private userService: UserService) {
    super();
  }

  ngOnInit(): void {
    this.userService
      .getUser()
      .pipe(takeUntil(this.destroyed))
      .subscribe(user => {
        this.toggleElement(this.checkAccess(user));
      });
  }

  checkAccess(user: User): boolean {
    return user ? !!this.roles.find(role => role === user.role) : false;
  }

  toggleElement(show: boolean): void {
    if (show) {
      this.clear();
    } else {
      this.renderer.addClass(this.element.nativeElement, this.HIDE_CLASS);
    }
  }

  private clear(): void {
    this.renderer.removeClass(this.element.nativeElement, this.HIDE_CLASS);
  }

}
