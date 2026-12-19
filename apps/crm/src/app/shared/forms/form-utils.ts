import { FormGroup } from '@angular/forms';

export function assignDataToForm(data: Object, form: FormGroup): void {
  if (!data) {
    return;
  }
  Object.keys(data).forEach(name => {
    if (form.controls[name]) {
      form.controls[name].patchValue(data[name]);
    }
  });
}

export function setDirtyForm(form: FormGroup): void {
  const keys = Object.keys(form.controls);
  keys.forEach(key => {
    if (form.controls[key] && form.controls[key].markAsDirty) {
      form.controls[key].markAsDirty();
    }
  });
}

export function updateValidity(field: string, form: FormGroup): void {
  const control = form.get(field);
  if (control) {
    control.updateValueAndValidity();
  }
}
