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
      if (message && message.error && message.error.error) {
        text = this.parseError(message.error.error);
      } else {
        switch (message && message.status) {
          case 0:
          case 502:
          case 503:
          case 504:
            text = 'Сервер недоступен, попробуйте позже';
            break;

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
    }

    const findDuplicate = message.match(/Duplicate entry '(.*)' for key '([a-z_]*)'/);
    if (findDuplicate && findDuplicate[1]) {
      return `Значение '${findDuplicate[1]}' поля '${findDuplicate[2]}' уже есть в базе данных`;
    }

    return 'Ошибка ' + message;
  }
}
