import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule } from '@angular/router';

@Component({
  selector: 'app-offline',
  standalone: true,
  imports: [CommonModule, RouterModule],
  templateUrl: './offline.html',
  styleUrls: ['./offline.css']
})
export class OfflineComponent {
  retry() {
    window.location.reload();
  }
}