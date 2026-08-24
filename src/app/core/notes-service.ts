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
  setDoc,
  collectionGroup,
  writeBatch,
} from '@angular/fire/firestore';
import { Note } from '../interface/note';
import { NoteCollaborator } from '../interface/note-collaborator';
import { SharedNote } from '../interface/shared-note';
import { TodoItem } from '../interface/todo-item';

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
    const user = this.auth.currentUser;
    if (!user) {
      throw new Error('User not logged in');
    }
    // Main note reference
    const noteRef = doc(this.firestore, 'notes', id);
    // Get all collaborators
    const collaboratorsCollection = collection(this.firestore, 'notes', id, 'collaborators');
    const collaboratorsSnapshot = await getDocs(collaboratorsCollection);
    // Create batch
    const batch = writeBatch(this.firestore);
    // Delete all collaborators
    collaboratorsSnapshot.docs.forEach((collaboratorDoc) => {
      batch.delete(collaboratorDoc.ref);
    });
    // Delete the main note
    batch.delete(noteRef);
    // Commit everything together
    await batch.commit();
  }

  async findUserByEmail(email: string) {
    const usersCollection = collection(this.firestore, 'users');
    const normalizedEmail = email.trim().toLowerCase();
    const q = query(usersCollection, where('email', '==', normalizedEmail));
    const snapshot = await getDocs(q);
    if (snapshot.empty) {
      return null;
    }
    const userDoc = snapshot.docs[0];
    const data: any = userDoc.data();
    return {
      id: userDoc.id,
      email: data.email,
      name: data.user?.trim() || data.email?.trim() || 'Unknown user',
      role: data.role,
    };
  }

  async addCollaborator(
    noteId: string,
    collaboratorId: string,
    data: {
      email: string;
      name: string;
      role: 'viewer' | 'editor';
    },
  ) {
    const collaboratorRef = doc(this.firestore, 'notes', noteId, 'collaborators', collaboratorId);

    return setDoc(collaboratorRef, {
      userId: collaboratorId,
      email: data.email,
      name: data.name,
      role: data.role,
      addedAt: serverTimestamp(),
    });
  }

  async getCollaborators(noteId: string): Promise<NoteCollaborator[]> {
    const collaboratorsCollection = collection(this.firestore, 'notes', noteId, 'collaborators');
    const snapshot = await getDocs(collaboratorsCollection);
    return snapshot.docs.map((doc) => ({
      userId: doc.id,
      ...(doc.data() as Omit<NoteCollaborator, 'userId'>),
    }));
  }

  async removeCollaborator(noteId: string, collaboratorId: string) {
    const collaboratorRef = doc(this.firestore, 'notes', noteId, 'collaborators', collaboratorId);
    return deleteDoc(collaboratorRef);
  }

  async getSharedNotes(): Promise<SharedNote[]> {
    const user = this.auth.currentUser;
    if (!user) {
      throw new Error('User not logged in');
    }
    const collaboratorsQuery = query(
      collectionGroup(this.firestore, 'collaborators'),
      where('userId', '==', user.uid),
    );
    const snapshot = await getDocs(collaboratorsQuery);
    const sharedNotes: SharedNote[] = [];
    for (const collaboratorDoc of snapshot.docs) {
      const noteRef = collaboratorDoc.ref.parent.parent;
      if (!noteRef) {
        continue;
      }
      const noteSnapshot = await getDoc(noteRef);
      if (!noteSnapshot.exists()) {
        continue;
      }
      const noteData = noteSnapshot.data() as Note;
      if (noteData.type !== 'note' && noteData.type !== 'todo') {
        continue;
      }
      const ownerSnapshot = await getDoc(doc(this.firestore, 'users', noteData.userId));
      let ownerName = 'Unknown user';
      let ownerEmail = '';
      if (ownerSnapshot.exists()) {
        const ownerData: any = ownerSnapshot.data();
        ownerName = ownerData.user?.trim() || '';
        ownerEmail = ownerData.email?.trim() || '';
        // Name first, email as fallback
        ownerName = ownerName || ownerEmail || 'Unknown user';
      }
      sharedNotes.push({
        id: noteSnapshot.id,
        ...noteData,
        ownerName,
        ownerEmail,
        permission: collaboratorDoc.data()['role'],
      });
    }
    return sharedNotes;
  }

  createTodo(name: string, todoItems: TodoItem[], parentId: string | null) {
    const user = this.auth.currentUser;

    if (!user) {
      throw new Error('User not logged in');
    }

    const notesCollection = collection(this.firestore, 'notes');

    return addDoc(notesCollection, {
      userId: user.uid,
      type: 'todo',
      name,
      content: todoItems,
      parentId,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  }
}
