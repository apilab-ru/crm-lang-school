import { Component, Host, HostBinding, Input, OnInit } from '@angular/core';
import { User } from '../../../../api';

export enum PhotoSize {
  sm = 'sm', // 25
  md = 'md', // 45
  xl = 'xl'  // 90
}

@Component({
  selector: 'app-user-photo',
  templateUrl: './photo.component.html',
  styleUrls: ['./photo.component.scss']
})
export class UserPhotoComponent {

  @Input() user: User;

  @Input() size: PhotoSize = PhotoSize.sm;

  @HostBinding('class.sm') get isSizeSm(): boolean {
    return this.size === PhotoSize.sm;
  }

  @HostBinding('class.md') get isSizeMd(): boolean {
    return this.size === PhotoSize.md;
  }

  @HostBinding('class.xl') get isSizeXl(): boolean {
    return this.size === PhotoSize.xl;
  }

  get firstLetter(): string {
    return this.user ? this.user.name.substr(0, 1) : null;
  }

  get photo(): string {
    return this.user.photo ? `url(${this.user.photo})` : null;
  }

}
