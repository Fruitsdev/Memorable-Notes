export interface ReportSummary {
  category: 'Budget' | 'Loan' | 'Subscription';
  person: string;
  title: string;
  paymentMode: string;
  total: number;
  paid: number;
  pending: number;
  status: string;
}
