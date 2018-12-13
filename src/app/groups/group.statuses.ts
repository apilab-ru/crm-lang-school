export interface GroupStatusDto {
  key: GroupStatusEnum;
  name: string;
}

export enum GroupStatusEnum {
  other = 'other',
  work = 'work',
  recruiting = 'recruiting',
  archive = 'archive'
}

export const GroupStatuses: GroupStatusDto[] = [
  {
    key: GroupStatusEnum.other,
    name: 'Другое'
  },
  {
    key: GroupStatusEnum.work,
    name: 'В работе'
  },
  {
    key: GroupStatusEnum.recruiting,
    name: 'Набирается'
  },
  {
    key: GroupStatusEnum.archive,
    name: 'В архиве'
  }
];
