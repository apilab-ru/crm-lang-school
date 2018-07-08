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
      if (message.error.error) {
        text = this.parseError(message.error.error);
      } else {
        switch (message.status) {
          case 404:
            text = 'Не найдено';
            break;

          case 401:
          case 403:
            text = 'Нет доступа';
            break;

          default:
            text = 'Неизвестная ошибка';
            console.error(message);
            break;
        }
      }
    }

    this.snackBar.open(text, null, {
      duration: 2000
    });
  }

  parseError(message: string) {
    const find = message.match(/Column '([a-z_]*)' cannot be null/);
    if (find && find[1]) {
      return `Поле ${find[1]} обязательно к заполнению!`;
    } else {
      return 'Ошибка ' + message;
    }
  }
}
