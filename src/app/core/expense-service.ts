import { Injectable, inject } from '@angular/core';
import {
  Firestore,
  addDoc,
  collection,
  getDocs,
  deleteDoc,
  doc,
  orderBy,
  query,
  serverTimestamp,
  updateDoc,
  where,
} from '@angular/fire/firestore';
import { Auth } from '@angular/fire/auth';
import { Subscription } from '../interface/subscription';

@Injectable({
  providedIn: 'root',
})
export class ExpenseService {
  constructor(
    private firestore: Firestore,
    private auth: Auth,
  ) {}

  /* Subscriptions */
  async getSubscriptions(): Promise<Subscription[]> {
    const user = this.auth.currentUser;
    if (!user) {
      throw new Error('User not logged in');
    }
    const subscriptionsCollection = collection(this.firestore, 'subscriptions');
    const q = query(
      subscriptionsCollection,
      where('userId', '==', user.uid),
      orderBy('nextDate', 'asc'),
    );
    const snapshot = await getDocs(q);
    return snapshot.docs.map((doc) => ({
      id: doc.id,
      ...(doc.data() as Subscription),
    }));
  }

  async createSubscription(subscription: Subscription) {
    const user = this.auth.currentUser;
    if (!user) {
      throw new Error('User not logged in');
    }
    await addDoc(collection(this.firestore, 'subscriptions'), {
      ...subscription,
      userId: user.uid,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  }

  async updateSubscription(id: string, subscription: Subscription) {
    await updateDoc(doc(this.firestore, 'subscriptions', id), {
      ...subscription,
      updatedAt: serverTimestamp(),
    });
  }

  async updateSubscriptionStatus(id: string, status: 'Pending' | 'Paid' | 'Overdue') {
    await updateDoc(doc(this.firestore, 'subscriptions', id), {
      status,
      updatedAt: serverTimestamp(),
    });
  }

  async deleteSubscription(id: string) {
    await deleteDoc(doc(this.firestore, 'subscriptions', id));
  }
}
