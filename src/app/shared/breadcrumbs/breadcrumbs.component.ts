import { Component, OnInit, TemplateRef } from '@angular/core';
import { ActivatedRoute, NavigationEnd, Router } from '@angular/router';
import { filter } from 'rxjs/internal/operators';
import { RouteData } from '../../menu-items';
import { HeaderService } from './header.service';

interface ActiveRouteData extends RouteData {
  link: string;
}

@Component({
  selector: 'app-breadcrumbs',
  templateUrl: './breadcrumbs.component.html',
  styleUrls: ['./breadcrumbs.component.scss']
})
export class BreadcrumbsComponent implements OnInit {

  list: ActiveRouteData[];

  headerContent: TemplateRef<{}>;

  constructor(private router: Router,
              private headerService: HeaderService,
              private route: ActivatedRoute) {
  }

  get main(): ActiveRouteData {
    return this.list ? this.list[0] : null;
  }

  ngOnInit(): void {
    this.router.events
      .pipe(
        filter(event => event instanceof NavigationEnd)
      )
      .subscribe(() => this.init());

    this.headerService.contentChanges
      .subscribe(content => this.headerContent = content);
  }

  init(): void {
    this.list = this.genList(this.route.children[0]);
  }

  genList(activeRoute: ActivatedRoute): ActiveRouteData[] {
    const list: ActiveRouteData[] = [];
    this.getTree(activeRoute, list);
    return list;
  }

  getTree(item: ActivatedRoute, list, prefix = null) {
    const link = (prefix ? (prefix + '/') : '') + (item.snapshot.url[0] ? item.snapshot.url[0].path : '');

    list.push({
      ...item.routeConfig.data,
      url: '/' + link
    });

    if (item.children[0]) {
      this.getTree(item.children[0], list, link);
    }
  }
}
