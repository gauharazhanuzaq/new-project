import { Component, OnInit, OnDestroy, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ActivatedRoute, Router, RouterModule } from '@angular/router';
import { Subscription } from 'rxjs';
import { switchMap, catchError } from 'rxjs/operators';
import { of } from 'rxjs';
import { BooksService } from '../../services/books.service';
import { FavoritesService } from '../../services/favorites.service';
import { Book } from '../../models/book.model';

@Component({
  selector: 'app-book-details',
  standalone: true,
  imports: [CommonModule, RouterModule],
  templateUrl: './book-details.html',
  styleUrls: ['./book-details.css']
})
export class BookDetailsComponent implements OnInit, OnDestroy {
  private route = inject(ActivatedRoute);
  private router = inject(Router);
  private booksService = inject(BooksService);
  private favoritesService = inject(FavoritesService);

  book: Book | null = null;
  loading: boolean = true;
  errorMessage: string = '';
  private subscription: Subscription = new Subscription();

  ngOnInit() {
    const routeSubscription = this.route.paramMap.pipe(
      switchMap(params => {
        const id = params.get('id');
        if (!id) {
          this.errorMessage = 'Invalid book ID';
          this.loading = false;
          return of(null);
        }
        this.loading = true;
        this.errorMessage = '';
        return this.booksService.getBookDetails(id);
      }),
      catchError(error => {
        this.errorMessage = error.message || 'Failed to load book details';
        this.loading = false;
        return of(null);
      })
    ).subscribe({
      next: (book) => {
        if (book) {
          this.book = book;
        }
        this.loading = false;
      }
    });

    this.subscription.add(routeSubscription);
  }

  ngOnDestroy() {
    this.subscription.unsubscribe();
  }

  isFavorite(): boolean {
    return this.book ? this.favoritesService.isFavorite(this.book.id) : false;
  }

  toggleFavorite() {
    if (this.book) {
      this.favoritesService.toggleFavorite(this.book);
    }
  }

  goBack() {
    this.router.navigate(['/books']);
  }

  getBookImage(): string {
    return this.book?.volumeInfo.imageLinks?.thumbnail || 
           this.book?.volumeInfo.imageLinks?.smallThumbnail || 
           'https://via.placeholder.com/300x450?text=No+Image';
  }

  getAuthors(): string {
    return this.book?.volumeInfo.authors?.join(', ') || 'Unknown Author';
  }

  getCategories(): string {
    return this.book?.volumeInfo.categories?.join(', ') || 'Not specified';
  }
}