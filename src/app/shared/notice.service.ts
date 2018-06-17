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

  error(message): void {

    let text = message;

    if (typeof message === 'string') {
      text = message;
    } else {
      text = 'Ошибка' + message.error.error;
    }

    this.snackBar.open(text, null, {
      duration: 2000
    });
  }
}
