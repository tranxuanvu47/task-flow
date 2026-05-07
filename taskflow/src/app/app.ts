import { Component, OnInit } from '@angular/core';
import { AuthService } from './core/services/auth';
import { FirestoreService } from './core/services/firestore';
import { VoiceNotificationService } from './core/services/voice';
import { switchMap, filter } from 'rxjs/operators';

@Component({
  selector: 'app-root',
  templateUrl: './app.html',
  standalone: false,
  styleUrl: './app.scss'
})
export class App implements OnInit {
  constructor(
    public auth: AuthService,
    private firestore: FirestoreService,
    private voice: VoiceNotificationService
  ) {}

  ngOnInit() {
    // Listen for notifications
    this.auth.user$.pipe(
      filter(user => !!user),
      switchMap(user => this.firestore.getNotifications(user!.uid))
    ).subscribe(notis => {
      const unread = notis.filter(n => !n.isRead);
      if (unread.length > 0) {
        unread.forEach(n => {
          this.voice.speak(n.message);
          this.firestore.markNotificationAsRead(n.id!);
        });
      }
    });
  }
}
