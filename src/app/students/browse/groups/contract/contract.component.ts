import { Component, ElementRef, ViewChild } from '@angular/core';
import { GroupStudent, StudentData } from '../../../../../api';
import { ModalComponent } from '../../../../shared/modal/modal.component';
import { SpinnerService } from '../../../../core/spinner.service';
import { StudentService } from '../../../../core/services/student.service';
import { DomSanitizer, SafeUrl } from '@angular/platform-browser';
import { DocPrint } from '../../../../docs/doc-print';

@Component({
  selector: 'app-student-contract',
  templateUrl: './contract.component.html',
  styleUrls: ['./contract.component.scss']
})
export class StudentContractComponent {

  linkDocument: SafeUrl;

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
    this.linkDocument = this.getLink(student.id, group.id);
    this.modal.open();
  }

  getLink(studentId: number, groupId: number): SafeUrl {
    return this.sanitizer.bypassSecurityTrustResourceUrl(this.studentService.getLinkDocument(studentId, groupId));
  }

  print(): void {
    this.docPrint.printToWord(this.doc.nativeElement.contentDocument.documentElement, 'Договор.docx');
  }

}
