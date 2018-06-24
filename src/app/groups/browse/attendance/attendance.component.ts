import { Component, OnInit } from '@angular/core';
import { DateDto } from '../../../api';

@Component({
  selector: 'app-attendance',
  templateUrl: './attendance.component.html',
  styleUrls: ['./attendance.component.scss'],
})
export class GroupAttendanceComponent implements OnInit {

  date: DateDto;

  constructor() { }

  ngOnInit() {
  }

}
