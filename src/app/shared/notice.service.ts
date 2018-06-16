import { Injectable } from '@angular/core';
import { MatSnackBar } from '@angular/material';

@Injectable({
  providedIn: 'root'
})
export class NoticeService {

  constructor(private snackBar: MatSnackBar) {
  }

  complete(message: string): void {
    this.snackBar.open(message, null, {
      duration: 2000
    });
  }

  error(message?: string, code?): void {

    let text;

    if (code) {
      text = code.error.error;
    } else {
      text = message;
    }

    this.snackBar.open(text, null, {
      duration: 2000
    });
  }
}
