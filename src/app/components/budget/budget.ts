import { Component } from '@angular/core';
import { BudgetService } from '../../core/budget-service';
import { BudgetInterface } from '../../interface/budget-interface';
import { BudgetHistory } from '../../interface/budget-history';
import { NgxSpinnerService } from 'ngx-spinner';
import { MatSnackBar } from '@angular/material/snack-bar';

@Component({
  selector: 'app-budget',
  standalone: false,
  templateUrl: './budget.html',
  styleUrl: './budget.scss',
})
export class Budget {
  budgets: BudgetInterface[] = [];
  filteredBudgets: BudgetInterface[] = [];
  history: BudgetHistory[] = [];
  budgetPopup = false;
  historyPopup = false;
  editingBudgetId: string | null = null;
  selectedBudget: BudgetInterface | null = null;
  searchBudget = '';
  budgetName = '';
  budgetPerson = '';
  budgetAmount: number | null = null;
  dailyBudget: number | null = null;
  budgetStartDate = '';
  budgetEndDate = '';
  budgetNotes = '';
  remainingBudget = 0;
  todayBudget = 0;
  activeBudgets = 0;
  completedBudgets = 0;
  todayAmount: number | null = null;
  completePopup = false;
  searchPerson = '';
  persons: string[] = [];

  constructor(
    private budgetService: BudgetService,
    private spinner: NgxSpinnerService,
    private snackBar: MatSnackBar,
  ) {}

  async ngOnInit() {
    await this.loadBudgets();
  }

  async loadBudgets() {
    this.spinner.show();
    try {
      this.budgets = await this.budgetService.getBudgets();
      await this.refreshBudgetStatus();
      this.loadPersons();
      this.filterBudgets();
      this.calculateSummary();
    } catch (error) {
      console.error(error);
      this.showToast('Unable to load budgets.', 'error');
    } finally {
      this.spinner.hide();
    }
  }

  loadPersons() {
    this.persons = [
      ...new Set(this.budgets.map((budget) => budget.person).filter((person) => person?.trim())),
    ].sort();
  }

  openBudgetPopup(budget?: BudgetInterface) {
    this.budgetPopup = true;
    if (budget) {
      this.editingBudgetId = budget.id!;
      this.budgetPerson = budget.person;
      this.budgetName = budget.name;
      this.budgetAmount = budget.totalBudget;
      this.dailyBudget = budget.dailyBudget;
      this.budgetStartDate = budget.startDate;
      this.budgetEndDate = budget.endDate;
      this.budgetNotes = budget.notes;
    } else {
      this.resetBudgetForm();
    }
  }

  closeBudgetPopup() {
    this.budgetPopup = false;
    this.resetBudgetForm();
  }

  resetBudgetForm() {
    this.editingBudgetId = null;
    this.budgetPerson = '';
    this.budgetName = '';
    this.budgetAmount = null;
    this.dailyBudget = null;
    this.budgetStartDate = '';
    this.budgetEndDate = '';
    this.budgetNotes = '';
  }

  async saveBudget() {
    if (
      !this.budgetPerson.trim() ||
      !this.budgetName.trim() ||
      !this.budgetAmount ||
      !this.dailyBudget ||
      !this.budgetStartDate ||
      !this.budgetEndDate
    ) {
      this.showToast('Please fill all required fields.', 'error');
      return;
    }
    const totalDays = this.calculateDays(this.budgetStartDate, this.budgetEndDate);
    const budget: BudgetInterface = {
      userId: '',
      person: this.budgetPerson.trim(),
      name: this.budgetName.trim(),
      totalBudget: Number(this.budgetAmount),
      remainingBudget: this.editingBudgetId
        ? (this.budgets.find((x) => x.id === this.editingBudgetId)?.remainingBudget ??
          Number(this.budgetAmount))
        : Number(this.budgetAmount),
      dailyBudget: Number(this.dailyBudget),
      startDate: this.budgetStartDate,
      endDate: this.budgetEndDate,
      totalDays,
      completedDays: this.editingBudgetId
        ? (this.budgets.find((x) => x.id === this.editingBudgetId)?.completedDays ?? 0)
        : 0,
      status: this.editingBudgetId
        ? (this.budgets.find((x) => x.id === this.editingBudgetId)?.status ?? 'Active')
        : 'Active',
      notes: this.budgetNotes.trim(),
    };
    try {
      this.spinner.show();
      if (this.editingBudgetId) {
        const existing = this.budgets.find((x) => x.id === this.editingBudgetId);
        budget.userId = existing?.userId ?? '';
        await this.budgetService.updateBudget(this.editingBudgetId, budget);
      } else {
        await this.budgetService.createBudget(budget);
      }
      this.closeBudgetPopup();
      await this.loadBudgets();
    } catch (error) {
      console.error(error);
      this.showToast('Unable to save budget.', 'error');
    } finally {
      this.spinner.hide();
    }
  }

  async deleteBudget(budget: BudgetInterface) {
    if (!confirm(`Delete "${budget.name}"?`)) {
      return;
    }
    try {
      this.spinner.show();
      await this.budgetService.deleteBudget(budget.id!);
      await this.loadBudgets();
      this.showToast('Budget deleted successfully.');
    } catch (error) {
      console.error(error);
      this.showToast('Unable to delete budget.', 'error');
    } finally {
      this.spinner.hide();
    }
  }

  filterBudgets() {
    const search = this.searchBudget.toLowerCase().trim();
    this.filteredBudgets = this.budgets.filter((budget) => {
      const matchName = budget.name.toLowerCase().includes(search);
      const matchPerson = !this.searchPerson || budget.person === this.searchPerson;
      return matchName && matchPerson;
    });
  }

  calculateSummary() {
    this.remainingBudget = 0;
    this.todayBudget = 0;
    this.activeBudgets = 0;
    this.completedBudgets = 0;
    for (const budget of this.budgets) {
      if (budget.status === 'Completed') {
        this.completedBudgets++;
      } else {
        this.activeBudgets++;
        this.remainingBudget += budget.remainingBudget;
        this.todayBudget += budget.dailyBudget;
      }
    }
  }

  calculateDays(start: string, end: string): number {
    const startDate = new Date(start);
    const endDate = new Date(end);
    return Math.floor((endDate.getTime() - startDate.getTime()) / (1000 * 60 * 60 * 24)) + 1;
  }

  async refreshBudgetStatus() {
    try {
      const today = new Date().toISOString().split('T')[0];
      for (const budget of this.budgets) {
        if (budget.status === 'Active' && budget.endDate < today) {
          await this.budgetService.updateBudgetStatus(budget.id!, 'Completed');
        }
      }
      this.budgets = await this.budgetService.getBudgets();
    } catch (error) {
      console.error(error);
    }
  }

  async openHistory(budget: BudgetInterface) {
    try {
      this.spinner.show();
      this.selectedBudget = budget;
      this.history = await this.budgetService.getHistory(budget.id!);
      this.historyPopup = true;
    } catch (error) {
      console.error(error);
      this.showToast('Unable to load budget history.', 'error');
    } finally {
      this.spinner.hide();
    }
  }

  closeHistory() {
    this.historyPopup = false;
    this.selectedBudget = null;
    this.history = [];
  }

  openCompletePopup(budget: BudgetInterface) {
    this.selectedBudget = budget;
    this.todayAmount = budget.dailyBudget;
    this.completePopup = true;
  }

  closeCompletePopup() {
    this.completePopup = false;
    this.selectedBudget = null;
    this.todayAmount = null;
  }

  async completeTodayBudget() {
    if (!this.selectedBudget || this.todayAmount == null) {
      return;
    }
    try {
      this.spinner.show();
      const today = new Date().toISOString().split('T')[0];
      const budget = this.selectedBudget;
      const remaining = Math.max(0, budget.remainingBudget - Number(this.todayAmount));
      const completedDays = budget.completedDays + 1;
      const status = completedDays >= budget.totalDays ? 'Completed' : 'Active';
      await this.budgetService.addHistory({
        userId: budget.userId,
        budgetId: budget.id!,
        date: today,
        plannedAmount: budget.dailyBudget,
        actualAmount: Number(this.todayAmount),
        remainingBudget: remaining,
        status: 'Completed',
      });
      await this.budgetService.updateBudget(budget.id!, {
        ...budget,
        remainingBudget: remaining,
        completedDays,
        status,
      });
      this.closeCompletePopup();
      await this.loadBudgets();
      this.showToast('Today budget completed.');
    } catch (error) {
      console.error(error);
      this.showToast('Unable to complete budget.', 'error');
    } finally {
      this.spinner.hide();
    }
  }

  async skipToday() {
    if (!this.selectedBudget) {
      return;
    }
    try {
      this.spinner.show();
      const today = new Date().toISOString().split('T')[0];
      await this.budgetService.addHistory({
        userId: this.selectedBudget.userId,
        budgetId: this.selectedBudget.id!,
        date: today,
        plannedAmount: this.selectedBudget.dailyBudget,
        actualAmount: 0,
        remainingBudget: this.selectedBudget.remainingBudget,
        status: 'Skipped',
      });
      this.closeCompletePopup();
    } catch (error) {
      console.error(error);
      this.showToast('Unable to skip today.', 'error');
    } finally {
      this.spinner.hide();
    }
  }

  showToast(message: string, type: 'success' | 'error' = 'success') {
    this.snackBar.open(message, 'Close', {
      duration: 3000,
      horizontalPosition: 'right',
      verticalPosition: 'top',
      panelClass: [type === 'success' ? 'success-snackbar' : 'error-snackbar'],
    });
  }
}
