import { NgModule } from '@angular/core';
import { RouterModule, Routes } from '@angular/router';
import { authGuard } from './core/auth-guard';
import { guestGuard } from './core/guest-guard';

// Components
import { Authentication } from './layout/authentication/authentication';
import { Screens } from './layout/screens/screens';

import { Login } from './components/login/login';
import { ForgotPin } from './components/forgot-pin/forgot-pin';
import { Dashboard } from './components/dashboard/dashboard';
import { Notes } from './components/notes/notes';
import { Settings } from './components/settings/settings';
import { Bookmarks } from './components/bookmarks/bookmarks';
import { Profile } from './components/profile/profile';
import { Expense } from './components/expense/expense';
import { ExpenseDashboard } from './components/expense-dashboard/expense-dashboard';
import { Subscriptions } from './components/subscriptions/subscriptions';
import { Loan } from './components/loan/loan';
import { Budget } from './components/budget/budget';

const routes: Routes = [
  {
    path: '',
    component: Authentication,
    canActivate: [guestGuard],
    children: [
      {
        path: '',
        redirectTo: 'login',
        pathMatch: 'full',
      },
      {
        path: 'login',
        component: Login,
      },
      {
        path: 'forgotpin',
        component: ForgotPin,
      },
    ],
  },
  {
    path: '',
    component: Screens,
    canActivate: [authGuard],
    children: [
      {
        path: 'dashboard',
        component: Dashboard,
      },
      {
        path: 'notes',
        component: Notes,
      },
      {
        path: 'bookmarks',
        component: Bookmarks,
      },
      {
        path: 'expense',
        component: Expense,
        children: [
          {
            path: '',
            redirectTo: 'dashboard',
            pathMatch: 'full',
          },
          {
            path: 'dashboard',
            component: ExpenseDashboard,
          },
          {
            path: 'subscription',
            component: Subscriptions,
          },
          {
            path: 'loan',
            component: Loan,
          },
          {
            path: 'budget',
            component: Budget,
          },
        ],
      },
      {
        path: 'profile',
        component: Profile,
      },
      {
        path: 'settings',
        component: Settings,
      },
    ],
  },
  {
    path: '**',
    redirectTo: 'login',
  },
];

@NgModule({
  imports: [RouterModule.forRoot(routes)],
  exports: [RouterModule],
})
export class AppRoutingModule {}
