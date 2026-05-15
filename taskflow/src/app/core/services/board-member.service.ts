import { Injectable } from '@angular/core';
import { Firestore, collection, collectionData, doc, docData, addDoc, updateDoc, deleteDoc, query, where, getDocs } from '@angular/fire/firestore';
import { Observable, from, of } from 'rxjs';
import { map, switchMap } from 'rxjs/operators';
import { BoardMember, BoardMemberRole } from '../models/interfaces';

@Injectable({
  providedIn: 'root',
})
export class BoardMemberService {
  constructor(private firestore: Firestore) {}

  private getMembersRef() {
    return collection(this.firestore, 'boardMembers');
  }

  private getMemberDoc(boardId: string, userId: string) {
    return doc(this.firestore, `boardMembers/${boardId}_${userId}`);
  }

  getBoardMembers(boardId: string): Observable<BoardMember[]> {
    const q = query(this.getMembersRef(), where('boardId', '==', boardId));
    return collectionData(q, { idField: 'id' }) as Observable<BoardMember[]>;
  }

  async addBoardMember(
    boardId: string,
    userId: string,
    userName: string,
    userEmail: string,
    role: BoardMemberRole = 'editor'
  ): Promise<string> {
    const memberData: BoardMember = {
      boardId,
      userId,
      userName,
      userEmail,
      role,
      joinedAt: new Date(),
    };
    const docRef = await addDoc(this.getMembersRef(), memberData);
    return docRef.id;
  }

  async updateMemberRole(boardId: string, userId: string, role: BoardMemberRole): Promise<void> {
    const memberDoc = this.getMemberDoc(boardId, userId);
    await updateDoc(memberDoc, { role });
  }

  async removeBoardMember(boardId: string, userId: string): Promise<void> {
    const memberDoc = this.getMemberDoc(boardId, userId);
    await deleteDoc(memberDoc);
  }

  isBoardMember(boardId: string, userId: string): Observable<boolean> {
    const q = query(
      this.getMembersRef(),
      where('boardId', '==', boardId),
      where('userId', '==', userId)
    );
    return collectionData(q, { idField: 'id' }).pipe(
      map(members => members.length > 0)
    );
  }

  getUserMembership(userId: string): Observable<BoardMember[]> {
    const q = query(this.getMembersRef(), where('userId', '==', userId));
    return collectionData(q, { idField: 'id' }) as Observable<BoardMember[]>;
  }

  getUserBoardIds(userId: string): Observable<string[]> {
    return this.getUserMembership(userId).pipe(
      map(memberships => memberships.map(m => m.boardId))
    );
  }

  async getMemberRole(boardId: string, userId: string): Promise<BoardMemberRole | null> {
    const q = query(
      this.getMembersRef(),
      where('boardId', '==', boardId),
      where('userId', '==', userId)
    );
    const snapshot = await getDocs(q);
    if (snapshot.empty) return null;
    const data = snapshot.docs[0]!.data() as BoardMember;
    return data.role;
  }

  async findUserByEmail(email: string): Promise<{ uid: string; displayName: string; email: string } | null> {
    const usersRef = collection(this.firestore, 'users');
    const q = query(usersRef, where('email', '==', email.toLowerCase()));
    const snapshot = await getDocs(q);
    if (snapshot.empty) return null;
    const data = snapshot.docs[0]!.data();
    return {
      uid: data['uid'] || snapshot.docs[0]!.id,
      displayName: data['displayName'] || 'Unknown',
      email: data['email'] || email,
    };
  }

  canEdit(role: BoardMemberRole | null): boolean {
    return role === 'editor' || role === 'admin';
  }

  canAdmin(role: BoardMemberRole | null): boolean {
    return role === 'admin';
  }

  canView(role: BoardMemberRole | null): boolean {
    return role !== null;
  }
}
