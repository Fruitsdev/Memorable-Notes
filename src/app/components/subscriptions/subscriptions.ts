import { Component } from '@angular/core';
import { Subscription } from '../../interface/subscription';
import { ExpenseService } from '../../core/expense-service';
import { NgxSpinnerService } from 'ngx-spinner';
import { MatSnackBar } from '@angular/material/snack-bar';

@Component({
  selector: 'app-subscriptions',
  standalone: false,
  templateUrl: './subscriptions.html',
  styleUrl: './subscriptions.scss',
})
export class Subscriptions {
  subscriptions: Subscription[] = [];
  filteredSubscriptions: Subscription[] = [];
  subscriptionPopup = false;
  editingSubscriptionId: string | null = null;
  searchSubscription = '';
  subscriptionName = '';
  subscriptionType: 'Monthly' | 'Yearly' = 'Monthly';
  subscriptionSource = '';
  subscriptionAmount: number | null = null;
  subscriptionStartDate = '';
  subscriptionNextDate = '';
  subscriptionNotes = '';
  subscriptionPerson = '';
  searchPerson = '';
  persons: string[] = [];
  needToPay = 0;
  paidAmount = 0;
  pendingAmount = 0;

  constructor(
    private expenseService: ExpenseService,
    private spinner: NgxSpinnerService,
    private snackBar: MatSnackBar,
  ) {}

  async ngOnInit() {
    await this.loadSubscriptions();
  }

  async loadSubscriptions() {
    this.spinner.show();
    try {
      this.subscriptions = await this.expenseService.getSubscriptions();
      await this.refreshSubscriptionStatus();
      this.loadPersons();
      this.filterSubscriptions();
      this.calculateSummary();
    } catch (error) {
      console.error(error);
      this.showToast('Unable to load subscriptions.', 'error');
    } finally {
      this.spinner.hide();
    }
  }

  loadPersons() {
    this.persons = [
      ...new Set(
        this.subscriptions
          .map((subscription) => subscription.person)
          .filter((person) => person?.trim()),
      ),
    ].sort();
  }

  openSubscriptionPopup(subscription?: Subscription) {
    this.subscriptionPopup = true;
    if (subscription) {
      this.editingSubscriptionId = subscription.id!;
      this.subscriptionPerson = subscription.person;
      this.subscriptionName = subscription.name;
      this.subscriptionType = subscription.type;
      this.subscriptionSource = subscription.source;
      this.subscriptionAmount = subscription.amount;
      this.subscriptionStartDate = subscription.startDate;
      this.subscriptionNextDate = subscription.nextDate;
      this.subscriptionNotes = subscription.notes;
    } else {
      this.resetSubscriptionForm();
      this.subscriptionStartDate = new Date().toISOString().split('T')[0];
    }
  }

  closeSubscriptionPopup() {
    this.subscriptionPopup = false;
    this.resetSubscriptionForm();
  }

  resetSubscriptionForm() {
    this.editingSubscriptionId = null;
    this.subscriptionPerson = '';
    this.subscriptionName = '';
    this.subscriptionType = 'Monthly';
    this.subscriptionSource = '';
    this.subscriptionAmount = null;
    this.subscriptionStartDate = '';
    this.subscriptionNextDate = '';
    this.subscriptionNotes = '';
  }

  async saveSubscription() {
    if (
      !this.subscriptionPerson.trim() ||
      !this.subscriptionName.trim() ||
      !this.subscriptionAmount ||
      !this.subscriptionSource.trim() ||
      !this.subscriptionStartDate
    ) {
      this.showToast('Please fill all required fields.', 'error');
      return;
    }
    const subscription: Subscription = {
      userId: '',
      person: this.subscriptionPerson.trim(),
      name: this.subscriptionName.trim(),
      type: this.subscriptionType,
      source: this.subscriptionSource.trim(),
      amount: Number(this.subscriptionAmount),
      startDate: this.subscriptionStartDate,
      nextDate: this.getNextPaymentDate(this.subscriptionStartDate, this.subscriptionType),
      status: this.editingSubscriptionId
        ? (this.subscriptions.find((x) => x.id === this.editingSubscriptionId)?.status ?? 'Pending')
        : 'Pending',
      notes: this.subscriptionNotes.trim(),
    };
    try {
      this.spinner.show();
      if (this.editingSubscriptionId) {
        const existing = this.subscriptions.find((x) => x.id === this.editingSubscriptionId);
        subscription.userId = existing?.userId ?? '';
        await this.expenseService.updateSubscription(this.editingSubscriptionId, subscription);
        this.showToast('Subscription updated successfully.');
      } else {
        await this.expenseService.createSubscription(subscription);
        this.showToast('Subscription created successfully.');
      }
      this.closeSubscriptionPopup();
      await this.loadSubscriptions();
    } catch (error) {
      console.error(error);
      this.showToast('Unable to save subscription.', 'error');
    } finally {
      this.spinner.hide();
    }
  }

  async deleteSubscription(subscription: Subscription) {
    if (!confirm(`Delete "${subscription.name}"?`)) {
      return;
    }
    try {
      this.spinner.show();
      await this.expenseService.deleteSubscription(subscription.id!);
      await this.loadSubscriptions();
      this.showToast('Subscription deleted successfully.');
    } catch (error) {
      console.error(error);
      this.showToast('Unable to delete subscription.', 'error');
    } finally {
      this.spinner.hide();
    }
  }

  async markAsPaid(subscription: Subscription) {
    try {
      this.spinner.show();
      const updated: Subscription = {
        ...subscription,
        status: 'Paid',
        nextDate: this.getNextPaymentDate(subscription.nextDate, subscription.type),
      };
      await this.expenseService.updateSubscription(subscription.id!, updated);
      await this.loadSubscriptions();
      this.showToast('Subscription marked as paid.');
    } catch (error) {
      console.error(error);
      this.showToast('Unable to update subscription.', 'error');
    } finally {
      this.spinner.hide();
    }
  }

  async undoPayment(subscription: Subscription) {
    try {
      this.spinner.show();
      const updated: Subscription = {
        ...subscription,
        status: 'Pending',
        nextDate: this.getPreviousPaymentDate(subscription.nextDate, subscription.type),
      };
      await this.expenseService.updateSubscription(subscription.id!, updated);
      await this.loadSubscriptions();
      this.showToast('Payment has been reverted.');
    } catch (error) {
      console.error(error);
      this.showToast('Unable to undo payment.', 'error');
    } finally {
      this.spinner.hide();
    }
  }

  getPreviousPaymentDate(dateValue: string, type: 'Monthly' | 'Yearly'): string {
    const date = new Date(dateValue);
    if (type === 'Monthly') {
      date.setMonth(date.getMonth() - 1);
    } else {
      date.setFullYear(date.getFullYear() - 1);
    }
    return date.toISOString().split('T')[0];
  }

  getNextPaymentDate(dateValue: string, type: 'Monthly' | 'Yearly'): string {
    const date = new Date(dateValue);
    if (type === 'Monthly') {
      date.setMonth(date.getMonth() + 1);
    } else {
      date.setFullYear(date.getFullYear() + 1);
    }
    return date.toISOString().split('T')[0];
  }

  getDueText(subscription: Subscription): string {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const due = new Date(subscription.nextDate);
    due.setHours(0, 0, 0, 0);
    const diff = Math.floor((due.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));
    if (diff == 0) return 'Due Today';
    if (diff > 0) return `Due in ${diff} day${diff > 1 ? 's' : ''}`;
    return `Overdue by ${Math.abs(diff)} day${Math.abs(diff) > 1 ? 's' : ''}`;
  }

  filterSubscriptions() {
    const search = this.searchSubscription.toLowerCase().trim();
    this.filteredSubscriptions = this.subscriptions.filter((subscription) => {
      const matchSearch =
        subscription.name.toLowerCase().includes(search) ||
        subscription.source.toLowerCase().includes(search) ||
        subscription.type.toLowerCase().includes(search);
      const matchPerson = !this.searchPerson || subscription.person === this.searchPerson;
      return matchSearch && matchPerson;
    });
  }

  calculateSummary() {
    this.needToPay = 0;
    this.paidAmount = 0;
    this.pendingAmount = 0;
    for (const subscription of this.subscriptions) {
      this.needToPay += subscription.amount;
      if (subscription.status === 'Paid') {
        this.paidAmount += subscription.amount;
      } else {
        this.pendingAmount += subscription.amount;
      }
    }
  }

  async refreshSubscriptionStatus() {
    try {
      const today = new Date();
      today.setHours(0, 0, 0, 0);
      let changed = false;
      for (const subscription of this.subscriptions) {
        const due = new Date(subscription.nextDate);
        due.setHours(0, 0, 0, 0);
        let newStatus = subscription.status;
        if (subscription.status === 'Paid') {
          if (due <= today) {
            newStatus = 'Pending';
          }
        } else {
          if (due < today) {
            newStatus = 'Overdue';
          } else {
            newStatus = 'Pending';
          }
        }
        if (newStatus !== subscription.status) {
          subscription.status = newStatus;
          await this.expenseService.updateSubscriptionStatus(subscription.id!, newStatus);
          changed = true;
        }
      }
      if (changed) {
        this.subscriptions = await this.expenseService.getSubscriptions();
      }
    } catch (error) {
      console.error(error);
      this.showToast('Unable to refresh subscription status.', 'error');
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
