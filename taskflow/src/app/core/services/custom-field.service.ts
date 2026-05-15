import { Injectable } from '@angular/core';
import { Observable, from } from 'rxjs';
import { FirestoreService } from './firestore';
import { CustomField, CustomFieldType } from '../models/interfaces';
import { collection, doc, getDocs, addDoc, updateDoc, deleteDoc, query, where, orderBy } from 'firebase/firestore';

@Injectable({
  providedIn: 'root'
})
export class CustomFieldService {
  private readonly COLLECTION_NAME = 'customFields';

  constructor(private firestore: FirestoreService) {}

  getCustomFields(boardId: string): Observable<CustomField[]> {
    return new Observable(observer => {
      const unsubscribe = this.firestore.subscribeToCustomFields(boardId, fields => {
        observer.next(fields);
      });
      return () => unsubscribe();
    });
  }

  async createCustomField(boardId: string, data: {
    name: string;
    type: CustomFieldType;
    options?: string[];
    required?: boolean;
  }): Promise<string> {
    const fields = await this.getCustomFieldsList(boardId);
    const order = fields.length;

    const docRef = await addDoc(collection(this.firestore.getFirestore(), this.COLLECTION_NAME), {
      boardId,
      name: data.name,
      type: data.type,
      options: data.options || [],
      required: data.required || false,
      order,
      createdAt: new Date(),
    });

    return docRef.id;
  }

  async updateCustomField(fieldId: string, data: Partial<CustomField>): Promise<void> {
    const docRef = doc(this.firestore.getFirestore(), this.COLLECTION_NAME, fieldId);
    await updateDoc(docRef, {
      ...data,
      updatedAt: new Date(),
    });
  }

  async deleteCustomField(fieldId: string): Promise<void> {
    const docRef = doc(this.firestore.getFirestore(), this.COLLECTION_NAME, fieldId);
    await deleteDoc(docRef);
  }

  private async getCustomFieldsList(boardId: string): Promise<CustomField[]> {
    const q = query(
      collection(this.firestore.getFirestore(), this.COLLECTION_NAME),
      where('boardId', '==', boardId),
      orderBy('order', 'asc')
    );
    const snapshot = await getDocs(q);
    return snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as CustomField));
  }
}
