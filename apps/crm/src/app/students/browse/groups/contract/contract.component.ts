import { Component, ElementRef, ViewChild } from '@angular/core';
import { GroupStudent, StudentData } from '../../../../../api';
import { ModalComponent } from '../../../../shared/modal/modal.component';
import { SpinnerService } from '../../../../core/spinner.service';
import { StudentService } from '../../../student.service';
import { DomSanitizer, SafeHtml } from '@angular/platform-browser';
import { DocPrint } from '../../../../docs/doc-print';

@Component({
  selector: 'app-student-contract',
  templateUrl: './contract.component.html',
  styleUrls: ['./contract.component.scss']
})
export class StudentContractComponent {
  document: SafeHtml = null;

  docPrint: DocPrint;

  @ViewChild(ModalComponent) private modal: ModalComponent;

  @ViewChild('doc') private doc: ElementRef;

  constructor(
    private spinner: SpinnerService,
    private studentService: StudentService,
    private sanitizer: DomSanitizer
  ) {
    this.docPrint = new DocPrint();
  }

  open(student: StudentData, group: GroupStudent): void {
    this.document = null;
    this.spinner.show();
    this.studentService
      .loadContract(student.id, group.id)
      .subscribe(html => {
        // Trusted: the HTML is rendered by our own API.
        this.document = this.sanitizer.bypassSecurityTrustHtml(html);
        this.modal.open();
      })
      .add(() => this.spinner.hide());
  }

  print(): void {
    this.docPrint.printToWord(this.doc.nativeElement.contentDocument.documentElement, 'Договор.docx');
  }
}
