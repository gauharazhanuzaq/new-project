import { Component, OnInit, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule } from '@angular/router';
import { FavoritesService } from '../../services/favorites.service';
import { Book } from '../../models/book.model';

@Component({
  selector: 'app-favorites',
  standalone: true,
  imports: [CommonModule, RouterModule],
  templateUrl: './favorites.html',
  styleUrls: ['./favorites.css']
})
export class FavoritesComponent implements OnInit {
  private favoritesService = inject(FavoritesService);

  favorites: Book[] = [];
  syncMessage: string = '';

  ngOnInit() {
    this.favoritesService.favorites$.subscribe(favorites => {
      this.favorites = favorites;
    });

    this.favoritesService.syncMessage$.subscribe(message => {
      this.syncMessage = message;
    });
  }

  removeFromFavorites(bookId: string, event: Event) {
    event.stopPropagation();
    event.preventDefault();
    this.favoritesService.removeFromFavorites(bookId);
  }

  clearAll() {
    if (confirm('Are you sure you want to remove all favorites?')) {
      this.favoritesService.clearFavorites();
    }
  }

  closeSyncMessage(): void {
    this.favoritesService.clearSyncMessage();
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