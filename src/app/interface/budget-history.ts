export interface BudgetHistory {
  id?: string;
  userId: string;
  budgetId: string;
  date: string;
  plannedAmount: number;
  actualAmount: number;
  remainingBudget: number;
  status: 'Completed' | 'Skipped';
  createdAt?: any;
}
