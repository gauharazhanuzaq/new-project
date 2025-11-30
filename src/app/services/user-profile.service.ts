import { Injectable, inject } from '@angular/core';
import { BehaviorSubject, Observable } from 'rxjs';
import { Firestore, doc, setDoc, getDoc, onSnapshot } from '@angular/fire/firestore';
import { Auth } from '@angular/fire/auth';

export interface UserProfile {
  uid: string;
  email: string;
  photoURL?: string;  // base64 string
  displayName?: string;
  createdAt?: string;
}

@Injectable({
  providedIn: 'root'
})
export class UserProfileService {
  private firestore = inject(Firestore);
  private auth = inject(Auth);

  private profileSubject = new BehaviorSubject<UserProfile | null>(null);
  public profile$: Observable<UserProfile | null> = this.profileSubject.asObservable();

  private unsubscribeProfile: (() => void) | null = null;

  constructor() {
    this.auth.onAuthStateChanged(user => {
      if (user) {
        this.listenToUserProfile(user.uid);
      } else {
        if (this.unsubscribeProfile) {
          this.unsubscribeProfile();
          this.unsubscribeProfile = null;
        }
        this.profileSubject.next(null);
      }
    });
  }

  private listenToUserProfile(uid: string): void {
    try {
      const userDoc = doc(this.firestore, `users/${uid}`);
      
      this.unsubscribeProfile = onSnapshot(userDoc, async (snapshot) => {
        if (snapshot.exists()) {
          this.profileSubject.next(snapshot.data() as UserProfile);
        } else {
          // Create initial profile
          const user = this.auth.currentUser;
          if (user) {
            const profile: UserProfile = {
              uid: user.uid,
              email: user.email || '',
              createdAt: new Date().toISOString()
            };
            await this.updateUserProfile(profile);
          }
        }
      }, (error) => {
        console.error('Error listening to user profile:', error);
      });
    } catch (error) {
      console.error('Error setting up profile listener:', error);
    }
  }

  async updateUserProfile(profile: Partial<UserProfile>): Promise<void> {
    const user = this.auth.currentUser;
    if (!user) throw new Error('No user logged in');

    try {
      const userDoc = doc(this.firestore, `users/${user.uid}`);
      await setDoc(userDoc, { ...profile, uid: user.uid }, { merge: true });
    } catch (error) {
      console.error('Error updating profile:', error);
      throw error;
    }
  }

  async uploadProfilePicture(file: File): Promise<string> {
    const user = this.auth.currentUser;
    if (!user) throw new Error('No user logged in');

    try {
      // Compress image in Web Worker
      const compressedBlob = await this.compressImage(file);
      
      // Convert to base64
      const base64String = await this.blobToBase64(compressedBlob);
      
      // Update profile with base64 photo
      await this.updateUserProfile({ photoURL: base64String });
      
      return base64String;
    } catch (error) {
      console.error('Error uploading profile picture:', error);
      throw error;
    }
  }

  private blobToBase64(blob: Blob): Promise<string> {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onloadend = () => resolve(reader.result as string);
      reader.onerror = reject;
      reader.readAsDataURL(blob);
    });
  }

  private compressImage(file: File): Promise<Blob> {
    return new Promise((resolve, reject) => {
      // Check if Web Worker is supported
      if (typeof Worker !== 'undefined') {
        // Create worker from inline code
        const workerCode = `
          self.onmessage = async function(e) {
            const file = e.data;
            const bitmap = await createImageBitmap(file);
            
            const canvas = new OffscreenCanvas(bitmap.width, bitmap.height);
            const ctx = canvas.getContext('2d');
            
            // Calculate new dimensions (max 400px for profile pictures)
            let width = bitmap.width;
            let height = bitmap.height;
            const maxSize = 400;
            
            if (width > maxSize || height > maxSize) {
              if (width > height) {
                height = (height / width) * maxSize;
                width = maxSize;
              } else {
                width = (width / height) * maxSize;
                height = maxSize;
              }
            }
            
            canvas.width = width;
            canvas.height = height;
            ctx.drawImage(bitmap, 0, 0, width, height);
            
            // Convert to blob with compression
            const blob = await canvas.convertToBlob({
              type: 'image/jpeg',
              quality: 0.7
            });
            
            self.postMessage(blob);
          };
        `;
        
        const blob = new Blob([workerCode], { type: 'application/javascript' });
        const worker = new Worker(URL.createObjectURL(blob));
        
        worker.onmessage = (e) => {
          resolve(e.data);
          worker.terminate();
        };
        
        worker.onerror = (error) => {
          reject(error);
          worker.terminate();
        };
        
        worker.postMessage(file);
      } else {
        // Fallback: simple canvas compression without Web Worker
        const reader = new FileReader();
        reader.onload = (e) => {
          const img = new Image();
          img.onload = () => {
            const canvas = document.createElement('canvas');
            let width = img.width;
            let height = img.height;
            const maxSize = 400;
            
            if (width > maxSize || height > maxSize) {
              if (width > height) {
                height = (height / width) * maxSize;
                width = maxSize;
              } else {
                width = (width / height) * maxSize;
                height = maxSize;
              }
            }
            
            canvas.width = width;
            canvas.height = height;
            const ctx = canvas.getContext('2d');
            ctx?.drawImage(img, 0, 0, width, height);
            
            canvas.toBlob(
              (blob) => {
                if (blob) resolve(blob);
                else reject(new Error('Failed to compress image'));
              },
              'image/jpeg',
              0.7
            );
          };
          img.src = e.target?.result as string;
        };
        reader.readAsDataURL(file);
      }
    });
  }

  getUserProfile(): UserProfile | null {
    return this.profileSubject.value;
  }
}