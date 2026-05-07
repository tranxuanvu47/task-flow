import { Injectable } from '@angular/core';
import { Firestore, collection, collectionData, doc, docData, addDoc, updateDoc, deleteDoc, query, where } from '@angular/fire/firestore';
import { Observable } from 'rxjs';
import { map } from 'rxjs/operators';
import { Board, Column, Task, AppNotification, UserProfile } from '../models/interfaces';

@Injectable({
  providedIn: 'root',
})
export class FirestoreService {
  constructor(private firestore: Firestore) {}

  // ============ BOARDS ============
  getBoards(): Observable<Board[]> {
    const boardsRef = collection(this.firestore, 'boards');
    return collectionData(boardsRef, { idField: 'id' }) as Observable<Board[]>;
  }

  addBoard(board: Partial<Board>) {
    const boardsRef = collection(this.firestore, 'boards');
    return addDoc(boardsRef, { ...board, createdAt: new Date() });
  }

  updateBoard(boardId: string, data: Partial<Board>) {
    const boardDoc = doc(this.firestore, `boards/${boardId}`);
    return updateDoc(boardDoc, data);
  }

  deleteBoard(boardId: string) {
    const boardDoc = doc(this.firestore, `boards/${boardId}`);
    return deleteDoc(boardDoc);
  }

  getBoard(boardId: string): Observable<Board | undefined> {
    const boardDoc = doc(this.firestore, `boards/${boardId}`);
    return docData(boardDoc, { idField: 'id' }) as Observable<Board | undefined>;
  }

  // ============ COLUMNS ============
  getColumns(boardId: string): Observable<Column[]> {
    const columnsRef = collection(this.firestore, 'columns');
    const q = query(columnsRef, where('boardId', '==', boardId));
    return collectionData(q, { idField: 'id' }).pipe(
      map((cols) =>
        (cols as Column[]).slice().sort((a, b) => (a.order ?? 0) - (b.order ?? 0))
      )
    );
  }

  addColumn(column: Partial<Column>) {
    const columnsRef = collection(this.firestore, 'columns');
    return addDoc(columnsRef, column);
  }

  updateColumn(columnId: string, data: Partial<Column>) {
    const columnDoc = doc(this.firestore, `columns/${columnId}`);
    return updateDoc(columnDoc, data);
  }

  deleteColumn(columnId: string) {
    const columnDoc = doc(this.firestore, `columns/${columnId}`);
    return deleteDoc(columnDoc);
  }

  // ============ TASKS ============
  getTasks(boardId: string): Observable<Task[]> {
    const tasksRef = collection(this.firestore, 'tasks');
    const q = query(tasksRef, where('boardId', '==', boardId));
    return collectionData(q, { idField: 'id' }).pipe(
      map((tasks) =>
        (tasks as Task[]).slice().sort((a, b) => (a.order ?? 0) - (b.order ?? 0))
      )
    );
  }

  addTask(task: Partial<Task>) {
    const tasksRef = collection(this.firestore, 'tasks');
    return addDoc(tasksRef, { ...task, createdAt: new Date(), updatedAt: new Date() });
  }

  updateTask(taskId: string, data: Partial<Task>) {
    const taskDoc = doc(this.firestore, `tasks/${taskId}`);
    return updateDoc(taskDoc, { ...data, updatedAt: new Date() });
  }

  deleteTask(taskId: string) {
    const taskDoc = doc(this.firestore, `tasks/${taskId}`);
    return deleteDoc(taskDoc);
  }

  // ============ NOTIFICATIONS ============
  getNotifications(userId: string): Observable<AppNotification[]> {
    const notiRef = collection(this.firestore, 'notifications');
    const q = query(notiRef, where('userId', '==', userId));
    return collectionData(q, { idField: 'id' }).pipe(
      map((notis) =>
        (notis as AppNotification[]).slice().sort((a, b) => {
          const aTime = a.createdAt ? (a.createdAt.seconds ?? 0) : 0;
          const bTime = b.createdAt ? (b.createdAt.seconds ?? 0) : 0;
          return bTime - aTime;
        })
      )
    );
  }

  addNotification(notification: AppNotification) {
    const notiRef = collection(this.firestore, 'notifications');
    return addDoc(notiRef, { ...notification, createdAt: new Date() });
  }

  markNotificationAsRead(notiId: string) {
    const notiDoc = doc(this.firestore, `notifications/${notiId}`);
    return updateDoc(notiDoc, { isRead: true });
  }

  // ============ USERS ============
  getUsers(): Observable<UserProfile[]> {
    const usersRef = collection(this.firestore, 'users');
    return collectionData(query(usersRef), { idField: 'uid' }) as Observable<UserProfile[]>;
  }

  updateUser(userId: string, data: Partial<UserProfile>) {
    const userDoc = doc(this.firestore, `users/${userId}`);
    return updateDoc(userDoc, data);
  }
}
