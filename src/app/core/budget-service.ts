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
import { BudgetInterface } from '../interface/budget-interface';
import { BudgetHistory } from '../interface/budget-history';

@Injectable({
  providedIn: 'root',
})
export class BudgetService {
  constructor(
    private firestore: Firestore,

    private auth: Auth,
  ) {}

  /* ===========================

      Budgets

  =========================== */

  async getBudgets(): Promise<BudgetInterface[]> {
    const user = this.auth.currentUser;

    if (!user) {
      throw new Error('User not logged in');
    }

    const budgetsCollection = collection(this.firestore, 'budgets');

    const q = query(
      budgetsCollection,

      where('userId', '==', user.uid),

      orderBy('startDate', 'desc'),
    );

    const snapshot = await getDocs(q);

    return snapshot.docs.map((doc) => ({
      id: doc.id,

      ...(doc.data() as BudgetInterface),
    }));
  }

  async createBudget(budget: BudgetInterface) {
    const user = this.auth.currentUser;

    if (!user) {
      throw new Error('User not logged in');
    }

    await addDoc(collection(this.firestore, 'budgets'), {
      ...budget,

      userId: user.uid,

      createdAt: serverTimestamp(),

      updatedAt: serverTimestamp(),
    });
  }

  async updateBudget(id: string, budget: BudgetInterface) {
    await updateDoc(doc(this.firestore, 'budgets', id), {
      ...budget,

      updatedAt: serverTimestamp(),
    });
  }

  async updateBudgetStatus(
    id: string,

    status: 'Active' | 'Completed',
  ) {
    await updateDoc(doc(this.firestore, 'budgets', id), {
      status,

      updatedAt: serverTimestamp(),
    });
  }

  async deleteBudget(id: string) {
    await deleteDoc(doc(this.firestore, 'budgets', id));
  }

  /* ===========================

      Budget History

  =========================== */

  async getHistory(budgetId: string): Promise<BudgetHistory[]> {
    const user = this.auth.currentUser;

    if (!user) {
      throw new Error('User not logged in');
    }

    const historyCollection = collection(
      this.firestore,

      'budget-history',
    );

    const q = query(
      historyCollection,

      where('userId', '==', user.uid),

      where('budgetId', '==', budgetId),

      orderBy('date', 'desc'),
    );

    const snapshot = await getDocs(q);

    return snapshot.docs.map((doc) => ({
      id: doc.id,

      ...(doc.data() as BudgetHistory),
    }));
  }

  async addHistory(history: BudgetHistory) {
    await addDoc(collection(this.firestore, 'budget-history'), {
      ...history,

      createdAt: serverTimestamp(),
    });
  }

  async deleteHistory(id: string) {
    await deleteDoc(doc(this.firestore, 'budget-history', id));
  }
}
