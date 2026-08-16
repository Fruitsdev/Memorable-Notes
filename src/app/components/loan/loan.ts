import { Component } from '@angular/core';
import { LoanInterface } from '../../interface/loan';
import { LoanPayment } from '../../interface/loan-payment';
import { LoanService } from '../../core/loan-service';
import { LoanHistoryItem } from '../../interface/loan-history-item';
import { NgxSpinnerService } from 'ngx-spinner';
import { MatSnackBar } from '@angular/material/snack-bar';

@Component({
  selector: 'app-loan',
  standalone: false,
  templateUrl: './loan.html',
  styleUrl: './loan.scss',
})
export class Loan {
  loans: LoanInterface[] = [];
  filteredLoans: LoanInterface[] = [];
  history: LoanHistoryItem[] = [];
  loanPopup = false;
  historyPopup = false;
  editingLoanId: string | null = null;
  selectedLoan: LoanInterface | null = null;
  searchLoan = '';
  loanPerson = '';
  searchPerson = '';
  persons: string[] = [];
  loanName = '';
  loanBank = '';
  loanStartDate = '';
  loanEndDate = '';
  loanInterest: number | null = null;
  loanEmiAmount: number | null = null;
  loanTotalAmount: number | null = null;
  loanNotes = '';
  totalNeedToPay = 0;
  totalPaid = 0;
  activeLoans = 0;
  completedLoans = 0;
  payEmiPopup = false;
  selectedPaymentLoan: LoanInterface | null = null;
  paymentDate = '';
  paymentComment = '';
  paymentMethod: 'Cash' | 'UPI' | 'Bank' | 'Card' | 'Auto Debit' | 'Cheque' = 'UPI';
  referenceNumber = '';

  constructor(
    private loanService: LoanService,
    private spinner: NgxSpinnerService,
    private snackBar: MatSnackBar,
  ) {}

  async ngOnInit() {
    await this.loadLoans();
  }

  async loadLoans() {
    this.spinner.show();
    try {
      this.loans = await this.loanService.getLoans();
      await this.refreshLoanStatus();
      this.loadPersons();
      this.filterLoans();
      this.calculateSummary();
    } catch (error) {
      console.error(error);
      this.showToast('Unable to load loans.', 'error');
    } finally {
      this.spinner.hide();
    }
  }

  loadPersons() {
    this.persons = [
      ...new Set(this.loans.map((loan) => loan.person).filter((person) => person?.trim())),
    ].sort();
  }

  openLoanPopup(loan?: LoanInterface) {
    this.loanPopup = true;
    if (loan) {
      this.editingLoanId = loan.id!;
      this.loanPerson = loan.person;
      this.loanName = loan.name;
      this.loanBank = loan.bank;
      this.loanStartDate = loan.startDate;
      this.loanEndDate = loan.endDate;
      this.loanInterest = loan.interest;
      this.loanEmiAmount = loan.emiAmount;
      this.loanTotalAmount = loan.totalAmount;
      this.loanNotes = loan.notes;
    } else {
      this.resetLoanForm();
    }
  }

  closeLoanPopup() {
    this.loanPopup = false;
    this.resetLoanForm();
  }

  resetLoanForm() {
    this.editingLoanId = null;
    this.loanPerson = '';
    this.loanName = '';
    this.loanBank = '';
    this.loanStartDate = '';
    this.loanEndDate = '';
    this.loanInterest = null;
    this.loanEmiAmount = null;
    this.loanTotalAmount = null;
    this.loanNotes = '';
  }

  async saveLoan() {
    if (
      !this.loanPerson.trim() ||
      !this.loanName.trim() ||
      !this.loanBank.trim() ||
      !this.loanStartDate ||
      !this.loanEndDate ||
      !this.loanEmiAmount ||
      !this.loanTotalAmount
    ) {
      this.showToast('Please fill all required fields.', 'error');
      return;
    }
    try {
      this.spinner.show();
      const totalMonths = this.calculateMonths(this.loanStartDate, this.loanEndDate);
      const loan: LoanInterface = {
        userId: '',
        person: this.loanPerson.trim(),
        name: this.loanName.trim(),
        bank: this.loanBank.trim(),
        startDate: this.loanStartDate,
        endDate: this.loanEndDate,
        nextDate: this.editingLoanId
          ? (this.loans.find((x) => x.id === this.editingLoanId)?.nextDate ??
            this.getNextPaymentDate(this.loanStartDate))
          : this.getNextPaymentDate(this.loanStartDate),
        emiAmount: Number(this.loanEmiAmount),
        totalAmount: Number(this.loanTotalAmount),
        interest: Number(this.loanInterest ?? 0),
        totalMonths,
        paidMonths: this.editingLoanId
          ? (this.loans.find((x) => x.id === this.editingLoanId)?.paidMonths ?? 0)
          : 0,
        status: this.editingLoanId
          ? (this.loans.find((x) => x.id === this.editingLoanId)?.status ?? 'Pending')
          : 'Pending',
        notes: this.loanNotes.trim(),
      };
      if (this.editingLoanId) {
        const existing = this.loans.find((x) => x.id === this.editingLoanId);
        loan.userId = existing?.userId ?? '';
        await this.loanService.updateLoan(this.editingLoanId, loan);
        this.showToast('Loan updated successfully.');
      } else {
        await this.loanService.createLoan(loan);
        this.showToast('Loan created successfully.');
      }
      this.closeLoanPopup();
      await this.loadLoans();
    } catch (error) {
      console.error(error);
      this.showToast('Unable to save loan.', 'error');
    } finally {
      this.spinner.hide();
    }
  }

  async deleteLoan(loan: LoanInterface) {
    if (!confirm(`Delete "${loan.name}"?`)) {
      return;
    }
    try {
      this.spinner.show();
      await this.loanService.deleteLoan(loan.id!);
      await this.loadLoans();
      this.showToast('Loan deleted successfully.');
    } catch (error) {
      console.error(error);
      this.showToast('Unable to delete loan.', 'error');
    } finally {
      this.spinner.hide();
    }
  }

  filterLoans() {
    const search = this.searchLoan.toLowerCase().trim();
    this.filteredLoans = this.loans.filter((loan) => {
      const matchSearch =
        loan.name.toLowerCase().includes(search) || loan.bank.toLowerCase().includes(search);
      const matchPerson = !this.searchPerson || loan.person === this.searchPerson;
      return matchSearch && matchPerson;
    });
  }

  calculateSummary() {
    this.totalNeedToPay = 0;
    this.totalPaid = 0;
    this.activeLoans = 0;
    this.completedLoans = 0;
    for (const loan of this.loans) {
      if (loan.status === 'Completed') {
        this.completedLoans++;
      } else {
        this.activeLoans++;
        this.totalNeedToPay += loan.emiAmount;
      }
      this.totalPaid += loan.paidMonths * loan.emiAmount;
    }
  }

  calculateMonths(start: string, end: string): number {
    const startDate = new Date(start);
    const endDate = new Date(end);
    return (
      (endDate.getFullYear() - startDate.getFullYear()) * 12 +
      endDate.getMonth() -
      startDate.getMonth()
    );
  }

  getNextPaymentDate(date: string): string {
    const next = new Date(date);
    next.setMonth(next.getMonth() + 1);
    return next.toISOString().split('T')[0];
  }

  async refreshLoanStatus() {
    try {
      const today = new Date().toISOString().split('T')[0];
      for (const loan of this.loans) {
        let status: LoanInterface['status'];
        // Loan completely paid
        if (loan.paidMonths >= loan.totalMonths) {
          status = 'Completed';
        }
        // EMI due date has passed
        else if (loan.nextDate < today) {
          status = 'Overdue';
        }
        // EMI due today
        else if (loan.nextDate === today) {
          status = 'Pending';
        }
        // Upcoming EMI
        else {
          status = 'Pending';
        }
        // Update Firestore only if status changed
        if (loan.status !== status) {
          await this.loanService.updateLoanStatus(loan.id!, status);
        }
      }
      // Reload latest data
      this.loans = await this.loanService.getLoans();
    } catch (error) {
      console.error(error);
    }
  }

  async openHistory(loan: LoanInterface) {
    try {
      this.spinner.show();
      this.selectedLoan = loan;
      const payments = await this.loanService.getPaymentHistory(loan.id!);
      this.history = this.generateLoanSchedule(loan, payments);
      this.historyPopup = true;
    } catch (error) {
      console.error(error);
      this.showToast('Unable to load payment history.', 'error');
    } finally {
      this.spinner.hide();
    }
  }

  closeHistory() {
    this.historyPopup = false;
    this.selectedLoan = null;
    this.history = [];
  }

  openPayEmiPopup(loan: LoanInterface) {
    this.selectedPaymentLoan = loan;
    this.paymentDate = new Date().toISOString().split('T')[0];
    this.paymentComment = '';
    this.referenceNumber = '';
    this.paymentMethod = 'UPI';
    this.payEmiPopup = true;
  }

  async undoLastPayment() {
    if (!this.selectedLoan) {
      return;
    }
    if (!this.history.length) {
      return;
    }
    try {
      this.spinner.show();
      const lastPaid = [...this.history].reverse().find((item) => item.payment);
      if (!lastPaid?.payment?.id) {
        this.showToast('No payment available to undo.', 'error');
        return;
      }
      await this.loanService.deletePayment(lastPaid.payment.id);
      const updated: LoanInterface = {
        ...this.selectedLoan,
        paidMonths: Math.max(0, this.selectedLoan.paidMonths - 1),
        nextDate: this.getPreviousPaymentDate(this.selectedLoan.nextDate),
        status: 'Pending',
      };
      await this.loanService.updateLoan(this.selectedLoan.id!, updated);
      this.closeHistory();
      await this.loadLoans();
      this.showToast('Last payment has been reverted.');
    } catch (error) {
      console.error(error);
      this.showToast('Unable to undo payment.', 'error');
    } finally {
      this.spinner.hide();
    }
  }

  getPreviousPaymentDate(date: string): string {
    const previous = new Date(date);
    previous.setMonth(previous.getMonth() - 1);
    return previous.toISOString().split('T')[0];
  }

  generateLoanSchedule(loan: LoanInterface, payments: LoanPayment[]): LoanHistoryItem[] {
    const history: LoanHistoryItem[] = [];
    let dueDate = new Date(loan.startDate);
    for (let month = 1; month <= loan.totalMonths; month++) {
      const due = dueDate.toISOString().split('T')[0];
      const payment = payments.find((x) => x.monthNumber === month);
      history.push({
        monthNumber: month,
        dueDate: due,
        amount: loan.emiAmount,
        payment,
        status: payment ? payment.status : 'Pending',
      });
      dueDate.setMonth(dueDate.getMonth() + 1);
    }
    return history;
  }

  showToast(message: string, type: 'success' | 'error' = 'success') {
    this.snackBar.open(message, 'Close', {
      duration: 3000,
      horizontalPosition: 'right',
      verticalPosition: 'top',
      panelClass: [type === 'success' ? 'success-snackbar' : 'error-snackbar'],
    });
  }

  async saveEmiPayment() {
    if (!this.selectedPaymentLoan) {
      return;
    }
    try {
      this.spinner.show();
      const loan = this.selectedPaymentLoan;
      const payment: LoanPayment = {
        loanId: loan.id!,
        userId: loan.userId,
        monthNumber: loan.paidMonths + 1,
        dueDate: loan.nextDate,
        paidDate: this.paymentDate,
        amount: loan.emiAmount,
        status: this.paymentDate > loan.nextDate ? 'Paid Late' : 'Paid',
        comment: this.paymentComment,
        paymentMethod: this.paymentMethod,
        referenceNumber: this.referenceNumber,
      };
      await this.loanService.addPayment(payment);
      const updated: LoanInterface = {
        ...loan,
        paidMonths: loan.paidMonths + 1,
        nextDate: this.getNextPaymentDate(loan.nextDate),
        status: loan.paidMonths + 1 >= loan.totalMonths ? 'Completed' : 'Paid',
      };
      await this.loanService.updateLoan(loan.id!, updated);
      this.closePayPopup();
      await this.loadLoans();
      this.showToast('EMI paid successfully.');
    } catch (error) {
      console.error(error);
      this.showToast('Unable to save payment.', 'error');
    } finally {
      this.spinner.hide();
    }
  }

  closePayPopup() {
    this.payEmiPopup = false;
    this.selectedPaymentLoan = null;
  }
}
