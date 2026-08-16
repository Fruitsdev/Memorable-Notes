import { Injectable } from '@angular/core';
import { Auth } from '@angular/fire/auth';
import {
  Firestore,
  collection,
  doc,
  addDoc,
  updateDoc,
  deleteDoc,
  getDocs,
  getDoc,
  query,
  where,
  serverTimestamp,
} from '@angular/fire/firestore';
import { Note } from '../interface/note';

@Injectable({
  providedIn: 'root',
})
export class NotesService {
  constructor(
    private firestore: Firestore,
    private auth: Auth,
  ) {}

  async getItems(parentId: string | null): Promise<Note[]> {
    const user = this.auth.currentUser;
    if (!user) {
      throw new Error('User not logged in');
    }
    const notesCollection = collection(this.firestore, 'notes');
    const q = query(
      notesCollection,
      where('userId', '==', user.uid),
      where('parentId', '==', parentId),
    );
    const snapshot = await getDocs(q);
    return snapshot.docs.map((doc) => ({
      id: doc.id,
      ...(doc.data() as Note),
    }));
  }

  async getItem(id: string): Promise<Note | null> {
    const snapshot = await getDoc(doc(this.firestore, 'notes', id));
    if (!snapshot.exists()) {
      return null;
    }
    return {
      id: snapshot.id,
      ...(snapshot.data() as Note),
    };
  }

  createFolder(name: string, parentId: string | null) {
    const user = this.auth.currentUser;
    if (!user) {
      throw new Error('User not logged in');
    }
    const notesCollection = collection(this.firestore, 'notes');
    return addDoc(notesCollection, {
      userId: user.uid,
      type: 'folder',
      name,
      content: '',
      parentId,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  }

  createNote(name: string, content: string, parentId: string | null) {
    const user = this.auth.currentUser;
    if (!user) {
      throw new Error('User not logged in');
    }
    const notesCollection = collection(this.firestore, 'notes');
    return addDoc(notesCollection, {
      userId: user.uid,
      type: 'note',
      name,
      content,
      parentId,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  }

  updateItem(id: string, data: any) {
    const ref = doc(this.firestore, 'notes', id);
    return updateDoc(ref, {
      ...data,
      updatedAt: serverTimestamp(),
    });
  }

  async deleteItem(id: string) {
    await deleteDoc(doc(this.firestore, 'notes', id));
  }
}
