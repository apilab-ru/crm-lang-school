import { Component, OnInit } from '@angular/core';

@Component({
  selector: 'app-attendance',
  templateUrl: './attendance.component.html',
  styleUrls: ['./attendance.component.css']
})
export class StudentAttendanceComponent implements OnInit {

  name: string;

  loading = false;

  constructor() {
  }

  get listFromFilter() {
    return [];
  }

  ngOnInit() {
  }

  onClick(event) {
  }


}
