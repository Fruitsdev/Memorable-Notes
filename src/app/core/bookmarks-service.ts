import { Injectable } from '@angular/core';
import { Auth } from '@angular/fire/auth';
import {
  Firestore,
  collection,
  addDoc,
  getDocs,
  query,
  where,
  doc,
  updateDoc,
  deleteDoc,
  serverTimestamp,
} from '@angular/fire/firestore';
import { BookmarkCategory } from '../interface/bookmark-category';
import { Bookmark } from '../interface/bookmark';

@Injectable({
  providedIn: 'root',
})
export class BookmarksService {
  constructor(
    private firestore: Firestore,
    private auth: Auth,
  ) {}

  async getCategories(): Promise<BookmarkCategory[]> {
    const user = this.auth.currentUser;
    if (!user) {
      throw new Error('User not logged in');
    }
    const categoryCollection = collection(this.firestore, 'bookmarkCategories');
    const q = query(categoryCollection, where('userId', '==', user.uid));
    const snapshot = await getDocs(q);
    return snapshot.docs.map((doc) => ({
      id: doc.id,
      ...(doc.data() as BookmarkCategory),
    }));
  }

  async createCategory(name: string, color: string) {
    const user = this.auth.currentUser;
    if (!user) {
      throw new Error('User not logged in');
    }
    return addDoc(collection(this.firestore, 'bookmarkCategories'), {
      userId: user.uid,
      name,
      color,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  }

  async updateCategory(id: string, data: Partial<BookmarkCategory>) {
    return updateDoc(doc(this.firestore, 'bookmarkCategories', id), {
      ...data,
      updatedAt: serverTimestamp(),
    });
  }

  async deleteCategory(id: string) {
    return deleteDoc(doc(this.firestore, 'bookmarkCategories', id));
  }

  async getBookmarks(): Promise<Bookmark[]> {
    const user = this.auth.currentUser;
    if (!user) {
      throw new Error('User not logged in');
    }
    const bookmarkCollection = collection(this.firestore, 'bookmarks');
    const q = query(bookmarkCollection, where('userId', '==', user.uid));
    const snapshot = await getDocs(q);
    return snapshot.docs.map((doc) => ({
      id: doc.id,
      ...(doc.data() as Bookmark),
    }));
  }

  async createBookmark(data: Bookmark) {
    const user = this.auth.currentUser;
    if (!user) {
      throw new Error('User not logged in');
    }
    return addDoc(collection(this.firestore, 'bookmarks'), {
      ...data,
      userId: user.uid,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  }

  async updateBookmark(id: string, data: Partial<Bookmark>) {
    return updateDoc(doc(this.firestore, 'bookmarks', id), {
      ...data,
      updatedAt: serverTimestamp(),
    });
  }

  async deleteBookmark(id: string) {
    return deleteDoc(doc(this.firestore, 'bookmarks', id));
  }
}
