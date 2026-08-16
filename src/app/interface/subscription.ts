export interface Subscription {
  id?: string;
  userId: string;
  person: string;
  name: string;
  type: 'Monthly' | 'Yearly';
  source: string;
  amount: number;
  startDate: string;
  nextDate: string;
  status: 'Pending' | 'Paid' | 'Overdue';
  notes: string;
  createdAt?: any;
  updatedAt?: any;
}
