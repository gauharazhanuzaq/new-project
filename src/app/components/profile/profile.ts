import { Component, inject, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router } from '@angular/router';
import { AuthService } from '../../services/auth.service';
import { UserProfileService, UserProfile } from '../../services/user-profile.service';
import { FavoritesService } from '../../services/favorites.service';
import { User } from '@angular/fire/auth';

@Component({
  selector: 'app-profile',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './profile.html',
  styleUrls: ['./profile.css']
})
export class ProfileComponent implements OnInit {
  private authService = inject(AuthService);
  private router = inject(Router);
  private userProfileService = inject(UserProfileService);
  private favoritesService = inject(FavoritesService);

  user: User | null = null;
  userProfile: UserProfile | null = null;
  loading: boolean = false;
  uploading: boolean = false;
  uploadError: string = '';
  syncMessage: string = '';
  favoriteCount: number = 0;

  ngOnInit() {
    this.authService.user$.subscribe(user => {
      this.user = user;
    });

    this.userProfileService.profile$.subscribe(profile => {
      this.userProfile = profile;
    });

    this.favoritesService.favorites$.subscribe(favorites => {
      this.favoriteCount = favorites.length;
    });

    this.favoritesService.syncMessage$.subscribe(message => {
      this.syncMessage = message;
    });
  }

  async logout() {
    this.loading = true;
    try {
      await this.authService.logout();
      this.router.navigate(['/login']);
    } catch (error) {
      console.error('Logout error:', error);
    } finally {
      this.loading = false;
    }
  }

  onFileSelected(event: Event): void {
    const input = event.target as HTMLInputElement;
    if (input.files && input.files[0]) {
      const file = input.files[0];
      
      // Validate file type
      if (!file.type.match('image/jpeg') && !file.type.match('image/png')) {
        this.uploadError = 'Only JPG and PNG files are allowed';
        return;
      }
      
      // Validate file size (max 5MB)
      if (file.size > 5 * 1024 * 1024) {
        this.uploadError = 'File size must be less than 5MB';
        return;
      }
      
      this.uploadProfilePicture(file);
    }
  }

  async uploadProfilePicture(file: File): Promise<void> {
    this.uploading = true;
    this.uploadError = '';
    
    try {
      await this.userProfileService.uploadProfilePicture(file);
      this.uploadError = '';
    } catch (error: any) {
      console.error('Upload error:', error);
      this.uploadError = error.message || 'Failed to upload profile picture';
    } finally {
      this.uploading = false;
    }
  }

  getProfileImage(): string {
    if (this.userProfile?.photoURL) {
      return this.userProfile.photoURL;
    }
    return '';
  }

  getInitial(): string {
    return this.user?.email?.charAt(0).toUpperCase() || '?';
  }

  closeSyncMessage(): void {
    this.favoritesService.clearSyncMessage();
  }
}