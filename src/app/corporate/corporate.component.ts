import { Component } from '@angular/core';
import { UserClient } from '../../api';
import { UsersService } from '../users/users.service';
import { ActivatedRoute } from '@angular/router';
import { SpinnerService } from '../core/spinner.service';
import { CorporateBrowseService } from './browse.service';
import { takeUntil } from 'rxjs/operators';
import { ManagedComponent } from '../shared/managed-component';
import { CorporateUserService } from '../core/services/corporate-user.service';

@Component({
  selector: 'app-corporate',
  templateUrl: './corporate.component.html',
  styleUrls: ['./corporate.component.scss'],
  providers: [
    CorporateBrowseService,
    CorporateUserService
  ]
})
export class CorporateComponent extends ManagedComponent {

  user: UserClient;

  constructor(
    private usersService: UsersService,
    private browseService: CorporateBrowseService,
    private route: ActivatedRoute,
    private spinner: SpinnerService
  ) {
    super();
    this.route.params
      .pipe(takeUntil(this.destroyed))
      .subscribe(() => {
        this.load(+this.route.snapshot.paramMap.get('id'));
      });
  }

  get balance(): number {
    return this.browseService.balance;
  }

  private load(id: number): void {
    this.spinner.show();
    this.browseService
      .loadUser(id)
      .subscribe(
        user => {
          this.user = user;
          this.spinner.hide();
          this.browseService.refreshBalance().subscribe();
        },
        () => this.spinner.hide(),
        () => this.spinner.hide()
      );
  }

}
