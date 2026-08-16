export interface CalendarEvent {
  type: 'Subscription' | 'Loan' | 'Budget';
  title: string;
  amount: number;
  date: string;
  color: string;
  subtitle: string;
}
