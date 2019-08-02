# CrmLangSchool

##Дебаг
npm start -- --prod --source-map

##Data cleaner
UPDATE `students` SET `email`= CONCAT(students.id, 'test@mail.ru'), `phone`='88001231232',`address`='', `parent_name`='',`parent_phone`='',`school`='',`passport`='',`contract_number`=''
UPDATE `teachers` SET email=CONCAT(teachers.id, 'ttest@mail.ru'), `phone`=''

This project was generated with [Angular CLI](https://github.com/angular/angular-cli) version 6.0.0.

## Development server

Run `ng serve` for a dev server. Navigate to `http://localhost:4200/`. The app will automatically reload if you change any of the source files.

## Code scaffolding

Run `ng generate component component-name` to generate a new component. You can also use `ng generate directive|pipe|service|class|guard|interface|enum|module`.

## Build

Run `ng build` to build the project. The build artifacts will be stored in the `dist/` directory. Use the `--prod` flag for a production build.
