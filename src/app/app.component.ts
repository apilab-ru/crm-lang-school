import { Component, HostBinding, OnInit } from '@angular/core';
import { UserService } from './core/user.service';
import { User } from './api';
import { SidebarService } from './shared/sidebar/sidebar.service';
import { SpinnerService } from './core/spinner.service';
import { NoticeService } from './shared/notice.service';

@Component({
  selector: 'app-root',
  templateUrl: './app.component.html',
  styleUrls: ['./app.component.css']
})
export class AppComponent implements OnInit {
  title = 'app';

  user: User;

  year: string;

  @HostBinding('class.sidebar-collapse') isCollapseSidebar = false;

  @HostBinding('class.sidebar-open') get isOpenSidebar(): boolean {
    return !this.isCollapseSidebar;
  }

  isShowSpinner: boolean = false;

  constructor(private userService: UserService,
              private sidebarService: SidebarService,
              private spinnerService: SpinnerService) {
    this.spinnerService
      .changes
      .subscribe(show => this.isShowSpinner = show);
  }

  ngOnInit(): void {
    this.userService.getUser()
      .subscribe(user => {
        this.user = user;
      });

    this.year = new Date().getFullYear().toString();

    this.sidebarService
      .changes
      .subscribe(result => this.isCollapseSidebar = !result);
  }

  toggle(): void {
    this.sidebarService.toggle();
  }

}
