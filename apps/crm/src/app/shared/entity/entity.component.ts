import { Component, Input, OnInit } from '@angular/core';
import { GroupData, Student, Teacher } from '../../../api';

export interface Entity extends GroupData, Student, Teacher {
}

@Component({
  selector: 'app-entity',
  templateUrl: './entity.component.html',
  styleUrls: ['./entity.component.scss']
})
export class EntityComponent implements OnInit {

  @Input() entity: Entity;

  constructor() { }

  ngOnInit() {
  }

}
