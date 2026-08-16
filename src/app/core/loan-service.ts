import { Injectable } from '@angular/core';
import {
  Firestore,
  addDoc,
  collection,
  deleteDoc,
  doc,
  getDocs,
  orderBy,
  query,
  serverTimestamp,
  updateDoc,
  where,
} from '@angular/fire/firestore';
import { Auth } from '@angular/fire/auth';
import { LoanInterface } from '../interface/loan';
import { LoanPayment } from '../interface/loan-payment';

@Injectable({
  providedIn: 'root',
})
export class LoanService {
  constructor(
    private firestore: Firestore,
    private auth: Auth,
  ) {}

  /* ===========================
      Loans
  =========================== */

  async getLoans(): Promise<LoanInterface[]> {
    const user = this.auth.currentUser;

    if (!user) {
      throw new Error('User not logged in');
    }

    const loansCollection = collection(this.firestore, 'loans');

    const q = query(
      loansCollection,

      where('userId', '==', user.uid),

      orderBy('nextDate', 'asc'),
    );

    const snapshot = await getDocs(q);

    return snapshot.docs.map((doc) => ({
      id: doc.id,

      ...(doc.data() as LoanInterface),
    }));
  }

  async createLoan(loan: LoanInterface) {
    const user = this.auth.currentUser;

    if (!user) {
      throw new Error('User not logged in');
    }

    await addDoc(collection(this.firestore, 'loans'), {
      ...loan,

      userId: user.uid,

      createdAt: serverTimestamp(),

      updatedAt: serverTimestamp(),
    });
  }

  async updateLoan(id: string, loan: LoanInterface) {
    await updateDoc(doc(this.firestore, 'loans', id), {
      ...loan,

      updatedAt: serverTimestamp(),
    });
  }

  async updateLoanStatus(
    id: string,

    status: 'Pending' | 'Paid' | 'Overdue' | 'Completed',
  ) {
    await updateDoc(doc(this.firestore, 'loans', id), {
      status,

      updatedAt: serverTimestamp(),
    });
  }

  async deleteLoan(id: string) {
    await deleteDoc(doc(this.firestore, 'loans', id));
  }

  /* ===========================

      Payment History

  =========================== */

  async getPaymentHistory(loanId: string): Promise<LoanPayment[]> {
    const user = this.auth.currentUser;

    if (!user) {
      throw new Error('User not logged in');
    }

    const paymentsCollection = collection(this.firestore, 'loan-payments');

    const q = query(
      paymentsCollection,
      where('userId', '==', user.uid),
      where('loanId', '==', loanId),
      orderBy('monthNumber', 'asc'),
    );

    const snapshot = await getDocs(q);

    return snapshot.docs.map((doc) => ({
      id: doc.id,
      ...(doc.data() as LoanPayment),
    }));
  }

  async addPayment(payment: LoanPayment) {
    await addDoc(collection(this.firestore, 'loan-payments'), {
      ...payment,

      createdAt: serverTimestamp(),
    });
  }

  async deletePayment(paymentId: string) {
    await deleteDoc(doc(this.firestore, 'loan-payments', paymentId));
  }
}
