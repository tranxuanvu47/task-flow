import { Injectable } from '@angular/core';
import { FirestoreService } from './firestore';
import { Board } from '../models/interfaces';
import { doc, updateDoc } from 'firebase/firestore';

@Injectable({
  providedIn: 'root'
})
export class ShareService {
  constructor(private firestore: FirestoreService) {}

  async generateShareToken(boardId: string): Promise<string> {
    const token = this.generateToken();
    const boardRef = doc(this.firestore.getFirestore(), 'boards', boardId);
    await updateDoc(boardRef, {
      shareToken: token,
      isPublic: true,
    });
    return token;
  }

  async revokeShareToken(boardId: string): Promise<void> {
    const boardRef = doc(this.firestore.getFirestore(), 'boards', boardId);
    await updateDoc(boardRef, {
      shareToken: null,
      isPublic: false,
    });
  }

  async getBoardByShareToken(token: string): Promise<Board | null> {
    return new Promise((resolve) => {
      const subscription = this.firestore.getBoards().subscribe({
        next: (boards) => {
          subscription.unsubscribe();
          const board = boards.find(b => b.shareToken === token);
          resolve(board || null);
        },
        error: () => {
          subscription.unsubscribe();
          resolve(null);
        }
      });
    });
  }

  async requestAccess(boardId: string, userId: string, userEmail: string, userName: string): Promise<void> {
    const boardRef = doc(this.firestore.getFirestore(), 'boards', boardId);
    await updateDoc(boardRef, {
      accessRequests: {
        userId,
        userEmail,
        userName,
        requestedAt: new Date(),
        status: 'pending',
      },
    });
  }

  private generateToken(): string {
    const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';
    let token = '';
    for (let i = 0; i < 32; i++) {
      token += chars.charAt(Math.floor(Math.random() * chars.length));
    }
    return token;
  }

  getShareUrl(token: string): string {
    const baseUrl = window.location.origin;
    return `${baseUrl}/share/${token}`;
  }

  async copyShareLink(token: string): Promise<boolean> {
    const url = this.getShareUrl(token);
    try {
      await navigator.clipboard.writeText(url);
      return true;
    } catch {
      return false;
    }
  }
}
