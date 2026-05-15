import { Injectable } from '@angular/core';
import { Firestore, collection, collectionData, doc, docData, addDoc, updateDoc, deleteDoc, query, where, orderBy, getDocs, writeBatch, serverTimestamp } from '@angular/fire/firestore';
import { Observable, firstValueFrom } from 'rxjs';
import { map } from 'rxjs/operators';
import { Column } from '../models/interfaces';

export const DEFAULT_COLUMNS = [
  { title: 'To Do', order: 0, color: '#6b778c', icon: 'radio_button_unchecked', wipLimit: null },
  { title: 'In Progress', order: 1, color: '#0052cc', icon: 'sync', wipLimit: 5 },
  { title: 'Review', order: 2, color: '#6554c0', icon: 'rate_review', wipLimit: 3 },
  { title: 'Done', order: 3, color: '#00875a', icon: 'check_circle', wipLimit: null },
];

@Injectable({ providedIn: 'root' })
export class ColumnService {
  constructor(private firestore: Firestore) {}

  getColumns(boardId: string): Observable<Column[]> {
    const columnsRef = collection(this.firestore, 'columns');
    const q = query(
      columnsRef,
      where('boardId', '==', boardId),
      orderBy('order', 'asc')
    );
    return collectionData(q, { idField: 'id' }) as Observable<Column[]>;
  }

  getColumn(columnId: string): Observable<Column | undefined> {
    const columnDoc = doc(this.firestore, `columns/${columnId}`);
    return docData(columnDoc, { idField: 'id' }) as Observable<Column | undefined>;
  }

  async createColumn(data: Partial<Column>): Promise<string> {
    const columnsRef = collection(this.firestore, 'columns');
    const docRef = await addDoc(columnsRef, {
      ...data,
      createdAt: serverTimestamp(),
    });
    return docRef.id;
  }

  async updateColumn(columnId: string, data: Partial<Column>): Promise<void> {
    const columnDoc = doc(this.firestore, `columns/${columnId}`);
    await updateDoc(columnDoc, {
      ...data,
      updatedAt: serverTimestamp(),
    });
  }

  async deleteColumn(columnId: string): Promise<void> {
    const columnDoc = doc(this.firestore, `columns/${columnId}`);
    await deleteDoc(columnDoc);
  }

  async initializeDefaultColumns(boardId: string): Promise<void> {
    const columnsRef = collection(this.firestore, 'columns');
    const q = query(columnsRef, where('boardId', '==', boardId));
    const snapshot = await getDocs(q);
    
    if (snapshot.empty) {
      const batch = writeBatch(this.firestore);
      DEFAULT_COLUMNS.forEach((col, index) => {
        const colDocRef = doc(columnsRef);
        batch.set(colDocRef, {
          boardId,
          title: col.title,
          order: col.order,
          color: col.color,
          icon: col.icon,
          wipLimit: col.wipLimit,
          createdAt: serverTimestamp(),
        });
      });
      await batch.commit();
    }
  }

  async reorderColumns(boardId: string, columnIds: string[]): Promise<void> {
    const batch = writeBatch(this.firestore);
    columnIds.forEach((colId, index) => {
      const colDoc = doc(this.firestore, `columns/${colId}`);
      batch.update(colDoc, { order: index, updatedAt: serverTimestamp() });
    });
    await batch.commit();
  }

  async createDefaultColumn(boardId: string, title: string, order: number): Promise<string> {
    return this.createColumn({
      boardId,
      title,
      order,
      color: '#6b778c',
      icon: 'view_kanban',
      wipLimit: null,
    });
  }
}
