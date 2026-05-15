import { Injectable } from '@angular/core';
import { Firestore, collection, collectionData, doc, addDoc, updateDoc, deleteDoc, query, where, orderBy, serverTimestamp, onSnapshot, Unsubscribe } from '@angular/fire/firestore';
import { Observable } from 'rxjs';
import { Comment } from '../models/interfaces';

@Injectable({ providedIn: 'root' })
export class CommentService {
  constructor(private firestore: Firestore) {}

  getComments(taskId: string): Observable<Comment[]> {
    const commentsRef = collection(this.firestore, 'comments');
    const q = query(
      commentsRef,
      where('taskId', '==', taskId),
      orderBy('createdAt', 'asc')
    );
    return collectionData(q, { idField: 'id' }) as Observable<Comment[]>;
  }

  /**
   * Subscribe to real-time comment updates for a task.
   * Returns an unsubscribe function that can be called to stop listening.
   */
  subscribeToComments(taskId: string, callback: (comments: Comment[]) => void): Unsubscribe {
    const commentsRef = collection(this.firestore, 'comments');
    const q = query(
      commentsRef,
      where('taskId', '==', taskId),
      orderBy('createdAt', 'asc')
    );
    return onSnapshot(q, (snapshot) => {
      const comments: Comment[] = snapshot.docs.map(docSnap => {
        const data = docSnap.data();
        return {
          id: docSnap.id,
          taskId: data['taskId'],
          authorId: data['authorId'],
          content: data['content'],
          createdAt: data['createdAt'],
          updatedAt: data['updatedAt'],
        } as Comment;
      });
      callback(comments);
    }, (error) => {
      console.error('[CommentService] onSnapshot error:', error);
    });
  }

  async addComment(taskId: string, authorId: string, content: string): Promise<void> {
    const commentsRef = collection(this.firestore, 'comments');
    await addDoc(commentsRef, {
      taskId,
      authorId,
      content,
      createdAt: serverTimestamp(),
    });
  }

  async updateComment(commentId: string, content: string): Promise<void> {
    const docRef = doc(this.firestore, 'comments', commentId);
    await updateDoc(docRef, {
      content,
      updatedAt: serverTimestamp(),
    });
  }

  async deleteComment(commentId: string): Promise<void> {
    const docRef = doc(this.firestore, 'comments', commentId);
    await deleteDoc(docRef);
  }
}
