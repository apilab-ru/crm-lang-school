import * as jsPDF from 'jspdf';
import * as html2canvas from 'html2canvas';
import * as HtmlDocxJs from 'html-docx-js/dist/html-docx.js';
import * as saveAs from 'file-saver';

export class DocPrint {

  private jsPdf = new jsPDF();

  constructor() {
  }

  printToWord(element, name = 'contract.docx'): void {
    const res = HtmlDocxJs.asBlob(element.outerHTML, {
        orientation: 'portrait',
        margins: {
          top: 1133,
          bottom: 567,
          left: 1133,
          right: 850
        }
      }
    );
    saveAs(res, name);
  }

  print(element, name = 'contract.pdf'): void {
    this.addHtml(html2canvas, element, () => {
      this.jsPdf.save(name);
    }).then();
  }

  addHtml(html2canvas, element, callback) {
    // const I = this.jsPdf.internal;
    // let K = I.scaleFactor;
    // let W = I.pageSize.width;
    // let H = I.pageSize.height;
    const options = {};

    const H = 877;
    const W = 622;
    const K = 3;

    const jsPdf = this.jsPdf;

    return html2canvas(element, options)
      .then(function (obj: any) {
        const x = 0;
        const y = 0;
        const dim = options['dim'] || {};
        const h = dim.h || 0;
        const w = dim.w || Math.min(W, obj.width / K) - x;
        const format = options['format'] ? options['format'] : 'JPEG';

        console.log('canvas', obj);

        if (obj.height > H) {
          const crop = function () {
            let cy = 0;
            while (1) {
              const canvas = document.createElement('canvas');
              console.log('width', obj.width, W * K);
              canvas.width = Math.min(W * K, obj.width);
              canvas.height = Math.min(H * K, obj.height - cy);
              const ctx = canvas.getContext('2d');
              ctx.drawImage(obj, 0, cy, obj.width, canvas.height, 0, 0, canvas.width, canvas.height);
              const args = [canvas, x, cy ? 0 : y, canvas.width / K, canvas.height / K, format, null, 'SLOW'];
              jsPdf.addImage.apply(jsPdf, args);
              cy += canvas.height;
              if (cy >= obj.height) {
                break;
              }
              jsPdf.addPage();
            }
            callback();
          };
          if (obj['nodeName'] === 'CANVAS') {
            const img = new Image();
            img.onload = crop;
            img.src = obj['toDataURL']('image/png');
            obj = img;
          } else {
            crop();
          }
        } else {
          const alias = Math.random().toString(35);
          const args = [obj, x, y, w, h, format, alias, 'SLOW'];
          jsPdf.addImage.apply(jsPdf, args);
          callback();
        }
      });

  }
}
