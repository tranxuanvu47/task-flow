import { Injectable } from '@angular/core';
import { Firestore, collection, collectionData, doc, docData, addDoc, updateDoc, deleteDoc, query, where, orderBy, getDocs, writeBatch, limit, onSnapshot } from '@angular/fire/firestore';
import { Observable } from 'rxjs';
import { map } from 'rxjs/operators';
import { Board, Column, Task, AppNotification, UserProfile, CustomField } from '../models/interfaces';

@Injectable({
  providedIn: 'root',
})
export class FirestoreService {
  constructor(private firestore: Firestore) {}

  getFirestore(): Firestore {
    return this.firestore;
  }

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
  getTask(taskId: string): Observable<Task | undefined> {
    const taskDoc = doc(this.firestore, `tasks/${taskId}`);
    return docData(taskDoc, { idField: 'id' }) as Observable<Task>;
  }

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
    const cleanTask = Object.fromEntries(
      Object.entries({ ...task, createdAt: new Date(), updatedAt: new Date() })
        .filter(([, value]) => value !== undefined)
    );
    return addDoc(tasksRef, cleanTask);
  }

  updateTask(taskId: string, data: Partial<Task>) {
    const taskDoc = doc(this.firestore, `tasks/${taskId}`);
    const cleanData = Object.fromEntries(
      Object.entries({ ...data, updatedAt: new Date() })
        .filter(([, value]) => value !== undefined)
    );
    return updateDoc(taskDoc, cleanData);
  }

  deleteTask(taskId: string) {
    const taskDoc = doc(this.firestore, `tasks/${taskId}`);
    return deleteDoc(taskDoc);
  }

  // ============ NOTIFICATIONS ============
  getNotifications(userId: string, limitCount?: number): Observable<AppNotification[]> {
    const notiRef = collection(this.firestore, 'notifications');
    const constraints: any[] = [where('userId', '==', userId), orderBy('createdAt', 'desc')];
    if (limitCount) {
      constraints.push(limit(limitCount));
    }
    const q = query(notiRef, ...constraints);
    return collectionData(q, { idField: 'id' }) as Observable<AppNotification[]>;
  }

  addNotification(notification: Partial<AppNotification>) {
    const notiRef = collection(this.firestore, 'notifications');
    return addDoc(notiRef, { ...notification, createdAt: new Date() });
  }

  markNotificationRead(notiId: string): Promise<void> {
    const notiDoc = doc(this.firestore, `notifications/${notiId}`);
    return updateDoc(notiDoc, { isRead: true }) as Promise<void>;
  }

  markAllNotificationsRead(userId: string): Promise<void> {
    const notiRef = collection(this.firestore, 'notifications');
    const q = query(notiRef, where('userId', '==', userId), where('isRead', '==', false));
    return getDocs(q).then((snapshot) => {
      if (snapshot.empty) return Promise.resolve();
      const batch = writeBatch(this.firestore);
      snapshot.docs.forEach((docSnap) => {
        batch.update(docSnap.ref, { isRead: true });
      });
      return batch.commit();
    });
  }

  deleteNotification(notiId: string): Promise<void> {
    const notiDoc = doc(this.firestore, `notifications/${notiId}`);
    return deleteDoc(notiDoc);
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

  // ============ CUSTOM FIELDS ============
  subscribeToCustomFields(boardId: string, callback: (fields: CustomField[]) => void): () => void {
    const fieldsRef = collection(this.firestore, 'customFields');
    const q = query(fieldsRef, where('boardId', '==', boardId), orderBy('order', 'asc'));
    
    const unsubscribe = onSnapshot(q, (snapshot) => {
      const fields = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as CustomField));
      callback(fields);
    });

    return unsubscribe;
  }
}
