import { LoanPayment } from './loan-payment';

export interface LoanHistoryItem {
  monthNumber: number;
  dueDate: string;
  amount: number;
  payment?: LoanPayment;
  status: 'Pending' | 'Paid' | 'Paid Late' | 'Skipped';
}
