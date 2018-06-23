import { Injectable } from '@angular/core';
import { MatDialog } from '@angular/material';
import { Observable } from 'rxjs/index';
import { ConfirmComponent } from '../../shared/confirm/confirm.component';
import { filter, take } from 'rxjs/internal/operators';

@Injectable({
  providedIn: 'root'
})
export class ConfirmService {

  constructor(public dialog: MatDialog) {
  }

  confirm(message: string, title?: string): Observable<boolean> {
    const dialogRef = this.dialog.open(ConfirmComponent, {
      data: {
        message: message,
        title: title
      }
    });
    return dialogRef.afterClosed()
      .pipe(
        take(1),
        filter(accept => accept)
      );
  }
}
