export interface LoanInterface {
  id?: string;
  userId: string;
  person: string;
  name: string;
  bank: string;
  startDate: string;
  endDate: string;
  nextDate: string;
  emiAmount: number;
  totalAmount: number;
  interest: number;
  totalMonths: number;
  paidMonths: number;
  status: 'Pending' | 'Paid' | 'Overdue' | 'Completed';
  notes: string;
  createdAt?: any;
  updatedAt?: any;
}
