export interface LoanPayment {
  id?: string;
  userId: string;
  loanId: string;
  monthNumber: number;
  dueDate: string;
  paidDate: string;
  amount: number;
  status: 'Pending' | 'Paid' | 'Paid Late' | 'Skipped';
  comment?: string;
  paymentMethod?: 'Cash' | 'UPI' | 'Bank' | 'Card' | 'Auto Debit' | 'Cheque';
  referenceNumber?: string;
  createdAt?: any;
}
