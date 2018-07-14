'use strict';

export function addHTML(jsPdf, html2canvas, element, callback) {
  /*if (typeof x !== 'number') {
    options = x;
    callback = y;
  }
  if (typeof options === 'function') {
    callback = options;
    options = null;
  }
  options = null;*/
  var I = jsPdf.internal,
    K = I.scaleFactor,
    W = I.pageSize.width,
    H = I.pageSize.height,
    options = {};

  var H = 400;
  var W = 700;
  var K = 4;

  return html2canvas(element, options)
    .then(function (obj) {
      var x =  0;
      var y =  0;
      var dim = options.dim || {};
      var h = dim.h || 0;
      var w = dim.w || Math.min(W, obj.width / K) - x;
      var format = 'JPEG';
      if (options.format)
        format = options.format;

      console.log('obj', obj.height, H);

      if (obj.height > H) {
        var crop = function () {
          var cy = 0;
          while (1) {
            var canvas = document.createElement('canvas');
            canvas.width = Math.min(W * K, obj.width);
            canvas.height = Math.min(H * K, obj.height - cy);
            var ctx = canvas.getContext('2d');
            ctx.drawImage(obj, 0, cy, obj.width, canvas.height, 0, 0, canvas.width, canvas.height);
            var args = [canvas, x, cy ? 0 : y, canvas.width / K, canvas.height / K, format, null, 'SLOW'];
            jsPdf.addImage.apply(jsPdf, args);
            cy += canvas.height;
            if (cy >= obj.height) break;
            jsPdf.addPage();
          }
          callback();
        };
        if (obj.nodeName === 'CANVAS') {
          var img = new Image();
          img.onload = crop;
          img.src = obj.toDataURL("image/png");
          obj = img;
        } else {
          crop();
        }
      } else {
        var alias = Math.random().toString(35);
        var args = [obj, x, y, w, h, format, alias, 'SLOW'];
        jsPdf.addImage.apply(jsPdf, args);
        callback();
      }
    })

};

