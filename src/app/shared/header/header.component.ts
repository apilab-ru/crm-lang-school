import { AfterViewInit, Component, ContentChild, OnDestroy, TemplateRef } from '@angular/core';
import { HeaderContentDirective } from './header-content.directive';
import { HeaderService } from '../breadcrumbs/header.service';

@Component({
  selector: 'app-header',
  template: ``,
  styles: []
})
export class HeaderComponent implements AfterViewInit, OnDestroy {

  @ContentChild(HeaderContentDirective, { read: TemplateRef }) content: TemplateRef<{}>;

  constructor(private headerService: HeaderService) {
  }

  ngAfterViewInit(): void {
    setTimeout(() => {
      console.log('up', this.content);
      this.headerService.updateContent(this.content);
    });
  }

  ngOnDestroy(): void {
    setTimeout(() => {
      this.headerService.updateContent(null);
    });
  }
}
