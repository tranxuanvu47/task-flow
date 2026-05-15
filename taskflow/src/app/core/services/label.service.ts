import { Injectable } from '@angular/core';
import { Firestore, collection, collectionData, doc, updateDoc, deleteDoc, query, where, orderBy, addDoc, serverTimestamp } from '@angular/fire/firestore';
import { Observable } from 'rxjs';
import { Label } from '../models/interfaces';

@Injectable({ providedIn: 'root' })
export class LabelService {
  constructor(private firestore: Firestore) {}

  getLabels(boardId: string): Observable<Label[]> {
    const labelsRef = collection(this.firestore, 'labels');
    const q = query(
      labelsRef,
      where('boardId', '==', boardId),
      orderBy('name', 'asc')
    );
    return collectionData(q, { idField: 'id' }) as Observable<Label[]>;
  }

  async createLabel(boardId: string, name: string, color: string): Promise<string> {
    const labelsRef = collection(this.firestore, 'labels');
    const docRef = await addDoc(labelsRef, {
      boardId,
      name,
      color,
      createdAt: serverTimestamp(),
    });
    return docRef.id;
  }

  async updateLabel(labelId: string, data: Partial<Label>): Promise<void> {
    const docRef = doc(this.firestore, 'labels', labelId);
    await updateDoc(docRef, data);
  }

  async deleteLabel(labelId: string): Promise<void> {
    const docRef = doc(this.firestore, 'labels', labelId);
    await deleteDoc(docRef);
  }

  getPredefinedColors(): string[] {
    return [
      '#0052CC', '#6554C0', '#00875A', '#FF5630', '#FFAB00',
      '#36B37E', '#00B8D9', '#403294', '#172B4D', '#BF2600',
      '#FFEBE6', '#EAE6FF', '#E3FCEF', '#FFF0DB', '#DFA',
    ];
  }
}
