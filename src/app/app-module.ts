import { NgModule, provideBrowserGlobalErrorListeners } from '@angular/core';
import { BrowserModule } from '@angular/platform-browser';

import { AppRoutingModule } from './app-routing-module';
import { App } from './app';

import { provideFirebaseApp, initializeApp } from '@angular/fire/app';
import { provideAuth, getAuth } from '@angular/fire/auth';
import { provideFirestore, getFirestore } from '@angular/fire/firestore';
import { provideStorage, getStorage } from '@angular/fire/storage';
import { environment } from '../environments/environment';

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
import { Loan } from './components/loan/loan';
import { Budget } from './components/budget/budget';

// Modules
import { QuillModule } from 'ngx-quill';
import { CKEditorModule } from '@ckeditor/ckeditor5-angular';
import { FormsModule } from '@angular/forms';
import { NgxSpinnerModule } from 'ngx-spinner';
import { MatMenuModule } from '@angular/material/menu';
import { MatButtonModule } from '@angular/material/button';
import { MatSnackBarModule } from '@angular/material/snack-bar';
import { Subscriptions } from './components/subscriptions/subscriptions';
import { ExpenseDashboard } from './components/expense-dashboard/expense-dashboard';

@NgModule({
  declarations: [
    App,
    Login,
    Dashboard,
    Notes,
    Settings,
    ForgotPin,
    Authentication,
    Screens,
    Bookmarks,
    Profile,
    Expense,
    Loan,
    Budget,
    Subscriptions,
    ExpenseDashboard,
  ],
  imports: [
    BrowserModule,
    AppRoutingModule,
    FormsModule,
    QuillModule.forRoot(),
    NgxSpinnerModule,
    MatMenuModule,
    MatButtonModule,
    CKEditorModule,
    MatSnackBarModule,
  ],
  providers: [
    provideBrowserGlobalErrorListeners(),
    provideFirebaseApp(() => initializeApp(environment.firebase)),
    provideAuth(() => getAuth()),
    provideFirestore(() => getFirestore()),
    provideStorage(() => getStorage()),
  ],
  bootstrap: [App],
})
export class AppModule {}
