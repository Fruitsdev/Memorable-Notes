import { Injectable } from '@angular/core';
import { Router } from '@angular/router';
import { Auth, signInWithEmailAndPassword, signOut, authState } from '@angular/fire/auth';
import { Observable } from 'rxjs';

@Injectable({
  providedIn: 'root',
})
export class AuthService {
  constructor(
    private auth: Auth,
    private router: Router,
  ) {}

  login(email: string, password: string) {
    return signInWithEmailAndPassword(this.auth, email, password);
  }

  async logout() {
    await signOut(this.auth);

    this.router.navigate(['/login'], {
      replaceUrl: true,
    });
  }

  getCurrentUser() {
    return this.auth.currentUser;
  }

  isAuthenticated(): Observable<any> {
    return authState(this.auth);
  }
}
