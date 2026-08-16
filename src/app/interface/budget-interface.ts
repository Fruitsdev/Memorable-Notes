export interface BudgetInterface {
  id?: string;
  userId: string;
  person: string;
  name: string;
  totalBudget: number;
  remainingBudget: number;
  dailyBudget: number;
  startDate: string;
  endDate: string;
  totalDays: number;
  completedDays: number;
  status: 'Active' | 'Completed';
  notes: string;
  createdAt?: any;
  updatedAt?: any;
}
