import { Routes } from '@angular/router';
<<<<<<< HEAD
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
=======
import { Faq } from './faq/faq';
import { MyStory } from './my-story/my-story';
import { ApiDemoComponent } from './api-demo/api-demo';

export const routes: Routes = [
  { path: '', redirectTo: 'my-story', pathMatch: 'full' },
  { path: 'My story', component: MyStory },
  { path: 'Faq', component: Faq },
  { path: 'What people say?', component: ApiDemoComponent },
];
>>>>>>> 7c181d3ad8f677060f827c8d7999d9f85015e4ee
