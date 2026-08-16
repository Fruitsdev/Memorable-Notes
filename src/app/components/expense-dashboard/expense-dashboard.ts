import { Component } from '@angular/core';
import { ExpenseService } from '../../core/expense-service';
import { LoanService } from '../../core/loan-service';
import { BudgetService } from '../../core/budget-service';
import { Subscription } from '../../interface/subscription';
import { LoanInterface } from '../../interface/loan';
import { BudgetInterface } from '../../interface/budget-interface';
import { DashboardTask } from '../../interface/dashboard-task';
import { ReportSummary } from '../../interface/report-summary';
import html2canvas from 'html2canvas';
import { NgxSpinnerService } from 'ngx-spinner';
import { MatSnackBar } from '@angular/material/snack-bar';
import { CalendarEvent } from '../../interface/calendar-event';

@Component({
  selector: 'app-expense-dashboard',
  standalone: false,
  templateUrl: './expense-dashboard.html',
  styleUrl: './expense-dashboard.scss',
})
export class ExpenseDashboard {
  subscriptions: Subscription[] = [];
  loans: LoanInterface[] = [];
  budgets: BudgetInterface[] = [];
  upcomingSubscriptions: Subscription[] = [];
  upcomingLoans: LoanInterface[] = [];
  todayBudgets: BudgetInterface[] = [];
  dashboardTasks: DashboardTask[] = [];
  totalMonthlyCommitment = 0;
  totalPaid = 0;
  activeItems = 0;
  pendingItems = 0;
  reportElementId = 'expenseReport';
  searchPerson = '';
  searchPaymentMode = '';
  persons: string[] = [];
  paymentModes: string[] = [];
  reportData: ReportSummary[] = [];
  filteredReportData: ReportSummary[] = [];
  summaryTotal = 0;
  summaryPaid = 0;
  summaryPending = 0;
  summaryRecords = 0;
  searchCategory = '';
  weekDays = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  monthNames = [
    'January',
    'February',
    'March',
    'April',
    'May',
    'June',
    'July',
    'August',
    'September',
    'October',
    'November',
    'December',
  ];
  currentMonth = new Date().getMonth();
  currentYear = new Date().getFullYear();
  calendarDays: {
    day: number | null;
    date?: string;
    events: CalendarEvent[];
  }[] = [];
  selectedDateEvents: CalendarEvent[] = [];
  selectedDate = '';
  calendarPopup = false;
  today = new Date().toISOString().split('T')[0];

  constructor(
    private expenseService: ExpenseService,
    private loanService: LoanService,
    private budgetService: BudgetService,
    private spinner: NgxSpinnerService,
    private snackBar: MatSnackBar,
  ) {}

  async ngOnInit() {
    await this.loadDashboard();
  }

  async loadDashboard() {
    this.spinner.show();
    try {
      this.subscriptions = await this.expenseService.getSubscriptions();
      this.loans = await this.loanService.getLoans();
      this.budgets = await this.budgetService.getBudgets();
      this.loadFilters();
      this.buildReport();
      this.calculateSummary();
      this.loadUpcomingData();
      this.generateCalendar();
    } catch (error) {
      console.error(error);
      this.showToast('Unable to load dashboard.', 'error');
    } finally {
      this.spinner.hide();
    }
  }

  loadFilters() {
    this.persons = [
      ...new Set([
        ...this.subscriptions.map((x) => x.person),
        ...this.loans.map((x) => x.person),
        ...this.budgets.map((x) => x.person),
      ]),
    ].sort();
    this.paymentModes = [
      ...new Set([...this.subscriptions.map((x) => x.source), ...this.loans.map((x) => x.bank)]),
    ].sort();
  }

  buildReport() {
    this.reportData = [];
    // Subscription
    for (const item of this.subscriptions) {
      this.reportData.push({
        category: 'Subscription',
        person: item.person,
        title: item.name,
        paymentMode: item.source,
        total: item.amount,
        paid: item.status === 'Paid' ? item.amount : 0,
        pending: item.status === 'Paid' ? 0 : item.amount,
        status: item.status,
      });
    }
    // Loan
    for (const item of this.loans) {
      this.reportData.push({
        category: 'Loan',
        person: item.person,
        title: item.name,
        paymentMode: item.bank,
        total: item.totalAmount,
        paid: item.paidMonths * item.emiAmount,
        pending: item.totalAmount - item.paidMonths * item.emiAmount,
        status: item.status,
      });
    }
    // Budget
    for (const item of this.budgets) {
      this.reportData.push({
        category: 'Budget',
        person: item.person,
        title: item.name,
        paymentMode: '-',
        total: item.totalBudget,
        paid: item.totalBudget - item.remainingBudget,
        pending: item.remainingBudget,
        status: item.status,
      });
    }
    this.filterReport();
  }

  filterReport() {
    this.filteredReportData = this.reportData.filter((item) => {
      const categoryMatch = !this.searchCategory || item.category === this.searchCategory;
      const personMatch = !this.searchPerson || item.person === this.searchPerson;
      const paymentMatch = !this.searchPaymentMode || item.paymentMode === this.searchPaymentMode;
      return categoryMatch && personMatch && paymentMatch;
    });

    this.calculateReportSummary();
  }

  calculateReportSummary() {
    this.summaryTotal = 0;
    this.summaryPaid = 0;
    this.summaryPending = 0;
    this.summaryRecords = this.filteredReportData.length;
    for (const item of this.filteredReportData) {
      this.summaryTotal += item.total;
      this.summaryPaid += item.paid;
      this.summaryPending += item.pending;
    }
  }

  loadUpcomingData() {
    this.upcomingSubscriptions = this.subscriptions
      .filter((x) => x.status !== 'Paid')
      .sort((a, b) => a.nextDate.localeCompare(b.nextDate))
      .slice(0, 5);
    this.upcomingLoans = this.loans
      .filter((x) => x.status !== 'Completed')
      .sort((a, b) => a.nextDate.localeCompare(b.nextDate))
      .slice(0, 5);
    this.todayBudgets = this.budgets.filter((x) => x.status === 'Active').slice(0, 5);
  }

  calculateSummary() {
    this.totalMonthlyCommitment = 0;
    this.totalPaid = 0;
    this.activeItems = 0;
    this.pendingItems = 0;
    /* Subscriptions */
    for (const sub of this.subscriptions) {
      this.totalMonthlyCommitment += sub.amount;
      this.activeItems++;
      if (sub.status === 'Paid') {
        this.totalPaid += sub.amount;
      } else {
        this.pendingItems++;
      }
    }
    /* Loans */
    for (const loan of this.loans) {
      if (loan.status === 'Completed') {
        this.completedLoanAmount(loan);
      } else {
        this.totalMonthlyCommitment += loan.emiAmount;
        this.activeItems++;
        this.pendingItems++;
      }
    }
    /* Budgets */
    for (const budget of this.budgets) {
      if (budget.status === 'Completed') {
        this.totalPaid += budget.totalBudget - budget.remainingBudget;
      } else {
        this.totalMonthlyCommitment += budget.dailyBudget;
        this.activeItems++;
        this.pendingItems++;
      }
    }
  }

  private completedLoanAmount(loan: LoanInterface) {
    this.totalPaid += loan.paidMonths * loan.emiAmount;
  }

  buildDashboardTasks() {
    this.dashboardTasks = [];
    const today = new Date().toISOString().split('T')[0];
    /* Subscriptions */
    for (const subscription of this.subscriptions) {
      if (subscription.status !== 'Paid' && subscription.nextDate <= today) {
        this.dashboardTasks.push({
          icon: 'subscriptions',
          title: subscription.name,
          subtitle: 'Subscription Payment',
          amount: subscription.amount,
          type: 'Subscription',
          priority: subscription.nextDate < today ? 'High' : 'Medium',
        });
      }
    }
    /* Loans */
    for (const loan of this.loans) {
      if (loan.status !== 'Completed' && loan.nextDate <= today) {
        this.dashboardTasks.push({
          icon: 'account_balance',
          title: loan.name,
          subtitle: 'Loan EMI',
          amount: loan.emiAmount,
          type: 'Loan',
          priority: loan.nextDate < today ? 'High' : 'Medium',
        });
      }
    }
    /* Budgets */
    for (const budget of this.budgets) {
      if (budget.status === 'Active') {
        this.dashboardTasks.push({
          icon: 'savings',
          title: budget.name,
          subtitle: 'Complete Today Budget',
          amount: budget.dailyBudget,
          type: 'Budget',
          priority: 'Low',
        });
      }
    }
  }

  async exportPNG() {
    const report = document.getElementById('expenseReport');
    if (!report) {
      this.showToast('Report not found.', 'error');
      return;
    }
    try {
      this.spinner.show();
      const canvas = await html2canvas(report, {
        scale: 2,
        backgroundColor: '#ffffff',
        useCORS: true,
      });
      const image = canvas.toDataURL('image/png');
      const link = document.createElement('a');
      link.href = image;
      const today = new Date().toISOString().split('T')[0];
      link.download = `Expense-Report-${today}.png`;
      link.click();
      this.showToast('Report exported successfully.');
    } catch (error) {
      console.error(error);
      this.showToast('Unable to export report.', 'error');
    } finally {
      this.spinner.hide();
    }
  }

  generateCalendar() {
    this.calendarDays = [];
    const firstDay = new Date(this.currentYear, this.currentMonth, 1);
    const lastDay = new Date(this.currentYear, this.currentMonth + 1, 0);
    const startDay = firstDay.getDay();
    const totalDays = lastDay.getDate();
    for (let i = 0; i < startDay; i++) {
      this.calendarDays.push({
        day: null,
        events: [],
      });
    }
    for (let day = 1; day <= totalDays; day++) {
      const date = `${this.currentYear}-${String(this.currentMonth + 1).padStart(
        2,
        '0',
      )}-${String(day).padStart(2, '0')}`;
      this.calendarDays.push({
        day,
        date,
        events: this.getEvents(date),
      });
    }
  }

  getEvents(date: string): CalendarEvent[] {
    const events: CalendarEvent[] = [];
    for (const subscription of this.subscriptions) {
      if (subscription.nextDate === date) {
        events.push({
          type: 'Subscription',
          title: subscription.name,
          amount: subscription.amount,
          subtitle: subscription.source,
          date,
          color: '#3b82f6',
        });
      }
    }
    for (const loan of this.loans) {
      if (loan.nextDate === date) {
        events.push({
          type: 'Loan',
          title: loan.name,
          amount: loan.emiAmount,
          subtitle: loan.bank,
          date,
          color: '#f59e0b',
        });
      }
    }
    for (const budget of this.budgets) {
      if (budget.startDate === date) {
        events.push({
          type: 'Budget',
          title: budget.name,
          amount: budget.dailyBudget,
          subtitle: 'Daily Budget',
          date,
          color: '#10b981',
        });
      }
    }

    return events;
  }

  previousMonth() {
    this.currentMonth--;
    if (this.currentMonth < 0) {
      this.currentMonth = 11;
      this.currentYear--;
    }
    this.generateCalendar();
  }

  getPopupTotal(): number {
    return this.selectedDateEvents.reduce((total, item) => total + item.amount, 0);
  }

  openCalendarPopup(day: any) {
    if (!day.day || !day.events.length) {
      return;
    }
    this.selectedDate = day.date;
    this.selectedDateEvents = day.events;
    this.calendarPopup = true;
  }

  isOverdue(day: any): boolean {
    if (!day.date) {
      return false;
    }
    if (day.date >= this.today) {
      return false;
    }
    return day.events.some((event: any) => {
      if (event.type === 'Subscription') {
        const subscription = this.subscriptions.find((x) => x.name === event.title);
        return subscription?.status !== 'Paid';
      }
      if (event.type === 'Loan') {
        const loan = this.loans.find((x) => x.name === event.title);
        return loan?.status !== 'Completed';
      }
      return false;
    });
  }

  goToToday() {
    const today = new Date();
    this.currentMonth = today.getMonth();
    this.currentYear = today.getFullYear();
    this.generateCalendar();
  }

  closeCalendarPopup() {
    this.calendarPopup = false;
  }

  nextMonth() {
    this.currentMonth++;
    if (this.currentMonth > 11) {
      this.currentMonth = 0;
      this.currentYear++;
    }
    this.generateCalendar();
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
