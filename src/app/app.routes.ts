import { Routes } from '@angular/router';
import { HomeComponent } from './components/home/home';
import { SignupComponent } from './components/signup/signup';
import { LoginComponent } from './components/login/login';
import { ProfileComponent } from './components/profile/profile';
import { BooksListComponent } from './components/books-list/books-list';
import { BookDetailsComponent } from './components/book-details/book-details';
import { FavoritesComponent } from './components/favorites/favorites';
import { OfflineComponent } from './components/offline/offline';
import { authGuard } from './guards/auth-guard';

export const routes: Routes = [
  { path: '', component: HomeComponent },
  { path: 'signup', component: SignupComponent },
  { path: 'login', component: LoginComponent },
  { path: 'books', component: BooksListComponent },
  { path: 'books/:id', component: BookDetailsComponent },
  { path: 'favorites', component: FavoritesComponent, canActivate: [authGuard] },
  { path: 'profile', component: ProfileComponent, canActivate: [authGuard] },
  { path: 'offline', component: OfflineComponent },
  { path: '**', redirectTo: '' }
];
