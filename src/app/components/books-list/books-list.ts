import { Component, OnInit, OnDestroy, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule, Router, ActivatedRoute } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { Subject, Subscription, of } from 'rxjs';
import { debounceTime, distinctUntilChanged, switchMap, catchError, filter, tap, map } from 'rxjs/operators';
import { BooksService } from '../../services/books.service';
import { FavoritesService } from '../../services/favorites.service';
import { NetworkStatusService } from '../../services/network-status.service';
import { Book } from '../../models/book.model';

@Component({
  selector: 'app-books-list',
  standalone: true,
  imports: [CommonModule, RouterModule, FormsModule],
  templateUrl: './books-list.html',
  styleUrls: ['./books-list.css']
})
export class BooksListComponent implements OnInit, OnDestroy {
  private booksService = inject(BooksService);
  private favoritesService = inject(FavoritesService);
  private networkStatus = inject(NetworkStatusService);
  private router = inject(Router);
  private route = inject(ActivatedRoute);

  books: Book[] = [];
  loading: boolean = false;
  searchQuery: string = '';
  errorMessage: string = '';
  isOnline$ = this.networkStatus.online$;
  
  // Pagination
  currentPage: number = 1;
  itemsPerPage: number = 10;
  totalItems: number = 0;
  pageSizeOptions: number[] = [5, 10, 20, 40];

  private searchSubject = new Subject<string>();
  private subscription: Subscription = new Subscription();

  ngOnInit() {
    const paramsSubscription = this.route.queryParams.pipe(
      tap(params => console.log('Query params changed:', params)),
      map(params => ({
        q: params['q'] || 'programming',
        page: +params['page'] || 1,
        perPage: +params['perPage'] || 10
      }))
    ).subscribe(({ q, page, perPage }) => {
      this.searchQuery = q;
      this.currentPage = page;
      this.itemsPerPage = perPage;
      this.performSearch(this.searchQuery);
    });

    this.subscription.add(paramsSubscription);

    const searchSubscription = this.searchSubject.pipe(
      tap(query => console.log('Search initiated:', query)),
      filter(query => query.trim().length > 0), 
      debounceTime(500), 
      distinctUntilChanged(), 
      tap(() => {
        this.loading = true;
        this.errorMessage = '';
        this.currentPage = 1;
      }),
      switchMap(query => {
        const startIndex = (this.currentPage - 1) * this.itemsPerPage;
        return this.booksService.searchBooks(query, startIndex, this.itemsPerPage).pipe(
          tap(response => console.log('API response received:', response.totalItems, 'items')),
          catchError(error => {
            console.error('Search error:', error);
            this.errorMessage = error.message || 'Failed to load books. Please try again.';
            this.loading = false;
            return of({ items: [], totalItems: 0 });
          })
        );
      }),
      filter(response => response !== null), 
      map(response => ({
        items: response.items || [],
        totalItems: response.totalItems || 0
      }))
    ).subscribe({
      next: (response) => {
        this.books = response.items;
        this.totalItems = response.totalItems;
        this.updateUrl();
        if (this.books.length === 0 && !this.errorMessage) {
          this.errorMessage = 'No books found. Try a different search.';
        }
        this.loading = false;
      },
      error: (error) => {
        console.error('Subscription error:', error);
        this.errorMessage = 'An unexpected error occurred.';
        this.loading = false;
      }
    });

    this.subscription.add(searchSubscription);
  }

  ngOnDestroy() {
    this.subscription.unsubscribe();
  }

  onSearchChange(query: string) {
    this.searchQuery = query;
    this.searchSubject.next(query);
  }

  performSearch(query: string) {
    this.loading = true;
    this.errorMessage = '';
    
    const startIndex = (this.currentPage - 1) * this.itemsPerPage;
    
    this.booksService.searchBooks(query, startIndex, this.itemsPerPage).pipe(
      catchError(error => {
        console.error('Error fetching books:', error);
        this.errorMessage = error.message || 'Failed to load books. Please try again.';
        this.loading = false;
        return of({ items: [], totalItems: 0 });
      })
    ).subscribe({
      next: (response) => {
        this.books = response.items || [];
        this.totalItems = response.totalItems;
        this.updateUrl();
        if (this.books.length === 0) {
          this.errorMessage = 'No books found. Try a different search.';
        }
        this.loading = false;
      }
    });
  }

  onPageSizeChange() {
    this.currentPage = 1;
    this.performSearch(this.searchQuery);
  }

  goToPage(page: number) {
    if (page >= 1 && page <= this.getTotalPages()) {
      this.currentPage = page;
      this.performSearch(this.searchQuery);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  }

  getTotalPages(): number {
    return Math.ceil(this.totalItems / this.itemsPerPage);
  }

  getPageNumbers(): number[] {
    const totalPages = this.getTotalPages();
    const maxVisible = 5;
    const pages: number[] = [];
    
    let startPage = Math.max(1, this.currentPage - Math.floor(maxVisible / 2));
    let endPage = Math.min(totalPages, startPage + maxVisible - 1);
    
    if (endPage - startPage < maxVisible - 1) {
      startPage = Math.max(1, endPage - maxVisible + 1);
    }
    
    for (let i = startPage; i <= endPage; i++) {
      pages.push(i);
    }
    
    return pages;
  }

  updateUrl() {
    this.router.navigate([], {
      relativeTo: this.route,
      queryParams: {
        q: this.searchQuery,
        page: this.currentPage,
        perPage: this.itemsPerPage
      },
      queryParamsHandling: 'merge'
    });
  }

  isFavorite(bookId: string): boolean {
    return this.favoritesService.isFavorite(bookId);
  }

  toggleFavorite(book: Book, event: Event) {
    event.stopPropagation();
    event.preventDefault();
    this.favoritesService.toggleFavorite(book);
  }

  getBookImage(book: Book): string {
    return book.volumeInfo.imageLinks?.thumbnail || 
           book.volumeInfo.imageLinks?.smallThumbnail || 
           'https://via.placeholder.com/128x192?text=No+Image';
  }

  getAuthors(book: Book): string {
    return book.volumeInfo.authors?.join(', ') || 'Unknown Author';
  }
}