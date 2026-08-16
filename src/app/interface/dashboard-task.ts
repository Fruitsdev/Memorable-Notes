export interface DashboardTask {
  icon: string;
  title: string;
  subtitle: string;
  amount: number;
  type: 'Subscription' | 'Loan' | 'Budget';
  priority: 'High' | 'Medium' | 'Low';
}
