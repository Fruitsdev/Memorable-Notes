import { Component } from '@angular/core';
import { Auth } from '@angular/fire/auth';
import { Firestore, doc, getDoc, updateDoc, serverTimestamp } from '@angular/fire/firestore';
import { MatSnackBar } from '@angular/material/snack-bar';
import { NgxSpinnerService } from 'ngx-spinner';

@Component({
  selector: 'app-profile',
  standalone: false,
  templateUrl: './profile.html',
  styleUrl: './profile.scss',
})
export class Profile {
  userId = '';

  userName = '';
  email = '';
  role = '';

  originalUserName = '';

  isEditing = false;

  constructor(
    private auth: Auth,
    private firestore: Firestore,
    private spinner: NgxSpinnerService,
    private snackBar: MatSnackBar,
  ) {}

  async ngOnInit() {
    await this.loadProfile();
  }

  async loadProfile() {
    const user = this.auth.currentUser;

    if (!user) {
      this.showToast('User is not logged in.', 'error');
      return;
    }

    this.userId = user.uid;

    try {
      this.spinner.show();

      const userRef = doc(this.firestore, 'users', user.uid);
      const snapshot = await getDoc(userRef);

      if (snapshot.exists()) {
        const data = snapshot.data();

        this.userName = data['name'] || 'User';
        this.email = data['email'] || user.email || '';
        this.role = data['role'] || 'User';

        this.originalUserName = this.userName;
      } else {
        this.userName = 'User';
        this.email = user.email || '';
        this.role = 'User';

        this.originalUserName = this.userName;
      }
    } catch (error) {
      console.error(error);
      this.showToast('Unable to load profile.', 'error');
    } finally {
      this.spinner.hide();
    }
  }

  startEditing() {
    this.originalUserName = this.userName;
    this.isEditing = true;
  }

  cancelEditing() {
    this.userName = this.originalUserName;
    this.isEditing = false;
  }

  async saveProfile() {
    const user = this.auth.currentUser;

    if (!user) {
      this.showToast('User is not logged in.', 'error');
      return;
    }

    if (!this.userName.trim()) {
      this.showToast('Please enter your name.', 'error');
      return;
    }

    try {
      this.spinner.show();

      const userRef = doc(this.firestore, 'users', user.uid);

      await updateDoc(userRef, {
        name: this.userName.trim(),
        updatedAt: serverTimestamp(),
      });

      this.userName = this.userName.trim();
      this.originalUserName = this.userName;
      this.isEditing = false;

      this.showToast('Profile updated successfully.');
    } catch (error) {
      console.error(error);
      this.showToast('Unable to update profile.', 'error');
    } finally {
      this.spinner.hide();
    }
  }

  getInitials(): string {
    if (!this.userName.trim()) {
      return 'U';
    }

    const words = this.userName.trim().split(/\s+/);

    if (words.length === 1) {
      return words[0].charAt(0).toUpperCase();
    }

    return (words[0].charAt(0) + words[words.length - 1].charAt(0)).toUpperCase();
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
