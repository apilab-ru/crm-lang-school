import { Component, OnInit } from '@angular/core';
import { GroupBrowseService } from './group-browse.service';
import { ActivatedRoute, Router } from '@angular/router';
import { ManagedComponent } from '../../shared/managed-component';
import { SpinnerService } from '../../core/spinner.service';
import { GroupData } from '../../../api';

@Component({
  templateUrl: './browse.component.html',
  styleUrls: ['./browse.component.css'],
  providers: [
    GroupBrowseService
  ]
})
export class GroupBrowseComponent extends ManagedComponent implements OnInit {

  group: GroupData;

  constructor(private groupBrowseService: GroupBrowseService,
              private spinner: SpinnerService,
              private router: Router,
              private route: ActivatedRoute) {

    super();
  }

  ngOnInit(): void {
    this.load(+this.route.snapshot.paramMap.get('id'));
  }

  load(id: number): void {
    this.spinner.show();
    this.groupBrowseService
      .loadGroup(id)
      .subscribe(group => {
        this.spinner.hide();
        this.group = group;
      });
  }

}
