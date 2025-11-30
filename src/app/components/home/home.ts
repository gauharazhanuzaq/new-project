import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule } from '@angular/router';

@Component({
  selector: 'app-home',
  standalone: true,
  imports: [CommonModule, RouterModule],
  templateUrl: './home.html',
  styleUrls: ['./home.css']
})
export class HomeComponent {
  features = [
    {
      icon: '📚',
      title: 'Vast Collection',
      description: 'Access millions of books from Google Books API'
    },
    {
      icon: '🔍',
      title: 'Smart Search',
      description: 'Find books by title, author, or subject'
    },
    {
      icon: '❤️',
      title: 'Save Favorites',
      description: 'Bookmark your favorite books for later'
    },
    {
      icon: '🔒',
      title: 'Secure Account',
      description: 'Your data is protected with Firebase Authentication'
    }
  ];
}