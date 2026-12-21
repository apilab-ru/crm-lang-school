<?php

namespace App\Enum;

/**
 * Kind of a money operation (docs/api-spec.md §7.3). The sign of the amount comes from the kind:
 * a deposit adds to the balance, a payment and a withdrawal subtract from it.
 */
enum TransactionType: string
{
    case Deposit = 'deposit';
    case Payment = 'payment';
    case Withdrawal = 'withdrawal';
}
