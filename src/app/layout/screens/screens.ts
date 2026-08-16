import { Component } from '@angular/core';
import { AuthService } from '../../core/auth';

@Component({
  selector: 'app-screens',
  standalone: false,
  templateUrl: './screens.html',
  styleUrl: './screens.scss',
})
export class Screens {
  constructor(private authService: AuthService) {}

  logout() {
    this.authService.logout();
  }
}
