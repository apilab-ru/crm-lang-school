import { AfterViewInit, Component } from '@angular/core';
import { initDashboard } from './dashboard.js';

@Component({
  selector: 'app-dashboard',
  templateUrl: './dashboard.component.html',
  styleUrls: ['./dashboard.component.css']
})
export class DashboardComponent implements AfterViewInit {

  constructor() {
  }

  ngAfterViewInit() {
    setTimeout(() => {
      initDashboard();
    }, 1000);
  }

}
