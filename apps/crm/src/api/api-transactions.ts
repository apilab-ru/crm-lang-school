import { DateTimeDto } from './api-base';
import { Student } from './api-students';

export enum TransactionType {
  DEPOSIT = 'deposit',
  PAYMENT = 'payment',
  WITHDRAWAL = 'withdrawal'
}

export enum TransactionDirection {
  POSITIVE = 'positive',
  NEGATIVE = 'negative'
}

export interface TransactionTypeDto {
  name: string;
  direction: TransactionDirection;
}

export const TRANSACTION_TYPES = [
  {
    key: TransactionType.DEPOSIT,
    name: 'Внесение средств'
  },
  {
    key: TransactionType.PAYMENT,
    name: 'Оплата'
  },
  {
    key: TransactionType.WITHDRAWAL,
    name: 'Снятие'
  }
];

export const TRANSACTION_TYPE_MAP = new Map<TransactionType, TransactionTypeDto>([
  [
    TransactionType.DEPOSIT,
    {
      name: 'Пополнение',
      direction: TransactionDirection.POSITIVE
    }
  ],
  [
    TransactionType.PAYMENT,
    {
      name: 'Оплата',
      direction: TransactionDirection.NEGATIVE
    }
  ],
  [
    TransactionType.WITHDRAWAL,
    {
      name: 'Снятие',
      direction: TransactionDirection.NEGATIVE
    }
  ]
]);

export enum TransactionEntity {
  STUDENT = 'student',
  USER = 'user'
}

export interface Transaction {
  id: number;
  type: TransactionType;
  entity_id: number;
  entity_type: TransactionEntity;
  value: number;
  date_create: DateTimeDto;
  description: string;
}

export interface BalanceResponse {
  balance: number;
}

export interface TransactionUserCorporate extends Transaction {
  student: Student;
}
