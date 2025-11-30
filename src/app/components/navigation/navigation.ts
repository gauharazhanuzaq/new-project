import { Component, inject, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule, Router } from '@angular/router';
import { AuthService } from '../../services/auth.service';
import { NetworkStatusService } from '../../services/network-status.service';
import { UserProfileService, UserProfile } from '../../services/user-profile.service';
import { User } from '@angular/fire/auth';

@Component({
  selector: 'app-navigation',
  standalone: true,
  imports: [CommonModule, RouterModule],
  templateUrl: './navigation.html',
  styleUrls: ['./navigation.css']
})
export class NavigationComponent implements OnInit {
  private authService = inject(AuthService);
  private router = inject(Router);
  private networkStatus = inject(NetworkStatusService);
  private userProfileService = inject(UserProfileService);

  user: User | null = null;
  userProfile: UserProfile | null = null;
  mobileMenuOpen = false;
  isOnline$ = this.networkStatus.online$;

  ngOnInit() {
    this.authService.user$.subscribe(user => {
      this.user = user;
    });

    this.userProfileService.profile$.subscribe(profile => {
      this.userProfile = profile;
    });
  }

  toggleMobileMenu() {
    this.mobileMenuOpen = !this.mobileMenuOpen;
  }

  async logout() {
    try {
      await this.authService.logout();
      this.router.navigate(['/login']);
      this.mobileMenuOpen = false;
    } catch (error) {
      console.error('Logout error:', error);
    }
  }

  getUserInitial(): string {
    return this.user?.email?.charAt(0).toUpperCase() || '?';
  }
}