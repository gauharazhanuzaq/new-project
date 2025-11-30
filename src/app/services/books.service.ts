import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, throwError } from 'rxjs';
import { catchError, map, retry } from 'rxjs/operators';
import { Book, BooksApiResponse } from '../models/book.model';

@Injectable({
  providedIn: 'root'
})
export class BooksService {
  private apiUrl = 'https://www.googleapis.com/books/v1/volumes';

  constructor(private http: HttpClient) {}

  searchBooks(query: string = 'programming', startIndex: number = 0, maxResults: number = 20): Observable<BooksApiResponse> {
    return this.http.get<BooksApiResponse>(`${this.apiUrl}?q=${query}&startIndex=${startIndex}&maxResults=${maxResults}`).pipe(
      retry(2),
      map(response => ({
        items: response.items || [],
        totalItems: response.totalItems || 0
      })),
      catchError(error => {
        console.error('Error fetching books:', error);
        return throwError(() => new Error('Failed to fetch books. Please try again later.'));
      })
    );
  }

  getBookDetails(id: string): Observable<Book> {
    return this.http.get<Book>(`${this.apiUrl}/${id}`).pipe(
      retry(2),
      catchError(error => {
        console.error('Error fetching book details:', error);
        return throwError(() => new Error('Failed to fetch book details. Please try again later.'));
      })
    );
  }
}