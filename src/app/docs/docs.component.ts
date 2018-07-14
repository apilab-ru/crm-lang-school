import { Component, ElementRef, OnInit, ViewChild } from '@angular/core';
import * as jsPDF from 'jspdf';
import * as addHTML from './doc.js';
import * as html2canvas from 'html2canvas';

@Component({
  selector: 'app-docs',
  templateUrl: './docs.component.html',
  styleUrls: ['./docs.component.css']
})
export class DocsComponent implements OnInit {

  @ViewChild('dock') dock: ElementRef;

  constructor() { }

  ngOnInit() {
    // console.log('add html', addHTML, html2canvas);
  }

  genereate(): void {
    const doc = new jsPDF();
    doc.addHtml = addHTML.addHTML;
    doc.addHtml(doc, html2canvas, this.dock.nativeElement, () => {
      console.log('complete');
      doc.save('a5.pdf');
    })
      .then();
  }

}
