import { Component, OnInit } from '@angular/core';
import { UserService } from '../../core/user.service';
import { User } from '../../../api';
import { SidebarService } from './sidebar.service';
import { PhotoSize } from '../user/photo/photo.component';
import { MENU_ITEMS, MenuItem } from '../../menu-items';
import { Observable, of } from 'rxjs';

@Component({
  selector: 'app-sidebar',
  templateUrl: './sidebar.component.html',
  styleUrls: ['./sidebar.component.css']
})
export class SideBarComponent implements OnInit {

  user: User;

  list: MenuItem[] = MENU_ITEMS;

  constructor(
    private userService: UserService,
    private sidebarService: SidebarService
  ) {
  }

  ngOnInit(): void {
    this.userService
      .getUser()
      .subscribe(user => this.user = user);
  }

  get size(): PhotoSize {
    return this.sidebarService.isCollapse ? PhotoSize.sm : PhotoSize.md;
  }

  get menu(): MenuItem[] {
    return this.list
      .filter(it => {
        return this.user && it.data.roles.find(role => role === this.user.role);
      });
  }

  checkHiddenItem(item: MenuItem): boolean {
    if (item.isHidden) {
      return true;
    }
    if (item.hideForRoles) {
      return item.hideForRoles.indexOf(this.user.role) !== -1;
    }
    return false;
  }

}
