import { Component, OnInit } from '@angular/core';
import { Link } from '../../../api';
import { StudentBrowseService } from '../student-browse.service';
import { SpinnerService } from '../../../core/spinner.service';

@Component({
  selector: 'app-manuals',
  templateUrl: './manuals.component.html',
  styleUrls: ['./manuals.component.scss']
})
export class StudentBrowseManualsComponent implements OnInit {

  links: Link[] = [];

  constructor(
    private spinner: SpinnerService,
    private studentBrowseService: StudentBrowseService,
  ) {
  }

  ngOnInit(): void {
    this.load();
  }

  private load(): void {
    this.spinner.show();
    this.studentBrowseService
      .getManuals()
      .subscribe(manuals => {
        this.links = manuals.links;
      })
      .add(() => this.spinner.hide());
  }

}
