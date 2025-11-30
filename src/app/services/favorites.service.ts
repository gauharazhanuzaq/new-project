import { Injectable, inject } from '@angular/core';
import { BehaviorSubject, Observable } from 'rxjs';
import { Firestore, collection, doc, setDoc, deleteDoc, onSnapshot, query } from '@angular/fire/firestore';
import { Auth } from '@angular/fire/auth';
import { Book } from '../models/book.model';

@Injectable({
  providedIn: 'root'
})
export class FavoritesService {
  private firestore = inject(Firestore);
  private auth = inject(Auth);
  
  private storageKey = 'favorites_local';
  private favoritesSubject = new BehaviorSubject<Book[]>([]);
  private syncMessageSubject = new BehaviorSubject<string>('');
  
  favorites$: Observable<Book[]> = this.favoritesSubject.asObservable();
  syncMessage$: Observable<string> = this.syncMessageSubject.asObservable();

  private unsubscribeFirestore: (() => void) | null = null;

  constructor() {
    this.loadFromLocalStorage();
    
    this.auth.onAuthStateChanged(user => {
      if (user) {
        this.syncWithFirestore(user.uid);
        this.listenToFirestore(user.uid);
      } else {
        if (this.unsubscribeFirestore) {
          this.unsubscribeFirestore();
          this.unsubscribeFirestore = null;
        }
        this.loadFromLocalStorage();
      }
    });
  }

  private loadFromLocalStorage(): void {
    try {
      const stored = localStorage.getItem(this.storageKey);
      const favorites = stored ? JSON.parse(stored) : [];
      this.favoritesSubject.next(favorites);
    } catch (error) {
      console.error('Error loading from localStorage:', error);
      this.favoritesSubject.next([]);
    }
  }

  private saveToLocalStorage(favorites: Book[]): void {
    try {
      localStorage.setItem(this.storageKey, JSON.stringify(favorites));
      this.favoritesSubject.next(favorites);
    } catch (error) {
      console.error('Error saving to localStorage:', error);
    }
  }

  private listenToFirestore(uid: string): void {
    try {
      const favoritesRef = collection(this.firestore, `users/${uid}/favorites`);
      const q = query(favoritesRef);
      
      this.unsubscribeFirestore = onSnapshot(q, (snapshot) => {
        const favorites: Book[] = [];
        snapshot.forEach((doc) => {
          favorites.push(doc.data() as Book);
        });
        this.favoritesSubject.next(favorites);
      }, (error) => {
        console.error('Error listening to Firestore:', error);
      });
    } catch (error) {
      console.error('Error setting up Firestore listener:', error);
    }
  }

  private async syncWithFirestore(uid: string): Promise<void> {
    try {
      const stored = localStorage.getItem(this.storageKey);
      const localFavorites: Book[] = stored ? JSON.parse(stored) : [];
      
      if (localFavorites.length > 0) {
        this.syncMessageSubject.next(`Syncing ${localFavorites.length} local favorites to cloud...`);
        
        for (const book of localFavorites) {
          const bookRef = doc(this.firestore, `users/${uid}/favorites/${book.id}`);
          await setDoc(bookRef, book, { merge: true });
        }
        
        localStorage.removeItem(this.storageKey);
        
        this.syncMessageSubject.next(`✓ ${localFavorites.length} favorites synced successfully!`);
        setTimeout(() => this.syncMessageSubject.next(''), 5000);
      }
    } catch (error) {
      console.error('Error syncing with Firestore:', error);
      this.syncMessageSubject.next('⚠️ Sync failed. Please try again.');
      setTimeout(() => this.syncMessageSubject.next(''), 5000);
    }
  }

  getFavorites(): Book[] {
    return this.favoritesSubject.value;
  }

  async addToFavorites(book: Book): Promise<void> {
    const user = this.auth.currentUser;
    
    if (user) {
      try {
        const bookRef = doc(this.firestore, `users/${user.uid}/favorites/${book.id}`);
        await setDoc(bookRef, book);
      } catch (error) {
        console.error('Error adding to Firestore:', error);
        throw error;
      }
    } else {
      const favorites = this.getFavorites();
      if (!this.isFavorite(book.id)) {
        favorites.push(book);
        this.saveToLocalStorage(favorites);
      }
    }
  }

  async removeFromFavorites(bookId: string): Promise<void> {
    const user = this.auth.currentUser;
    
    if (user) {
      try {
        const bookRef = doc(this.firestore, `users/${user.uid}/favorites/${bookId}`);
        await deleteDoc(bookRef);
      } catch (error) {
        console.error('Error removing from Firestore:', error);
        throw error;
      }
    } else {
      const favorites = this.getFavorites().filter(book => book.id !== bookId);
      this.saveToLocalStorage(favorites);
    }
  }

  isFavorite(bookId: string): boolean {
    return this.getFavorites().some(book => book.id === bookId);
  }

  async toggleFavorite(book: Book): Promise<void> {
    if (this.isFavorite(book.id)) {
      await this.removeFromFavorites(book.id);
    } else {
      await this.addToFavorites(book);
    }
  }

  async clearFavorites(): Promise<void> {
    const user = this.auth.currentUser;
    
    if (user) {
      try {
        const favorites = this.getFavorites();
        for (const book of favorites) {
          const bookRef = doc(this.firestore, `users/${user.uid}/favorites/${book.id}`);
          await deleteDoc(bookRef);
        }
      } catch (error) {
        console.error('Error clearing Firestore:', error);
        throw error;
      }
    } else {
      this.saveToLocalStorage([]);
    }
  }

  clearSyncMessage(): void {
    this.syncMessageSubject.next('');
  }
}