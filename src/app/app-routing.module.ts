import { NgModule } from '@angular/core';
import { RouterModule, Routes } from '@angular/router';
import { MENU_ITEMS, RouteData } from './menu-items';
import { DashboardComponent } from './dashboard/dashboard.component';

export interface CustomRoute {
  path: string;
  data?: RouteData;
  loadChildren?: string;
  component?: any;
  pathMatch?: string;
}

const menu = MENU_ITEMS;

const routes: Routes = [];

menu.forEach(item => {

  const route: CustomRoute = {
    path: item.link,
    data: item
  };

  if (item.loadChildren) {
    route.loadChildren = item.loadChildren;
  } else {
    route.component = DashboardComponent;
  }

  if (item.exact) {
    route.pathMatch = 'full';
  }
  routes.push(route);
});

@NgModule({
  imports: [RouterModule.forRoot(routes)],
  exports: [RouterModule]
})
export class AppRoutingModule {
}
