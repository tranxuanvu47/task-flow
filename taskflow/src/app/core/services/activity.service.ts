import { Injectable } from '@angular/core';
import { Firestore, collection, collectionData, doc, addDoc, query, where, orderBy, serverTimestamp } from '@angular/fire/firestore';
import { Observable } from 'rxjs';
import { map } from 'rxjs/operators';
import { ActivityLog, ActivityAction } from '../models/interfaces';

@Injectable({ providedIn: 'root' })
export class ActivityService {
  constructor(private firestore: Firestore) {}

  private getActivitiesRef() {
    return collection(this.firestore, 'activities');
  }

  getActivitiesForTask(taskId: string): Observable<ActivityLog[]> {
    const q = query(
      this.getActivitiesRef(),
      where('taskId', '==', taskId),
      orderBy('createdAt', 'desc')
    );
    return collectionData(q, { idField: 'id' }) as Observable<ActivityLog[]>;
  }

  getRecentActivities(limit: number = 20): Observable<ActivityLog[]> {
    const q = query(
      this.getActivitiesRef(),
      orderBy('createdAt', 'desc')
    );
    return collectionData(q, { idField: 'id' }).pipe(
      map((data: any[]) => (data as ActivityLog[]).slice(0, limit))
    );
  }

  async logActivity(
    taskId: string,
    boardId: string,
    userId: string,
    userName: string,
    action: ActivityAction,
    field: string | null = null,
    oldValue: string | null = null,
    newValue: string | null = null
  ): Promise<void> {
    await addDoc(this.getActivitiesRef(), {
      taskId,
      boardId,
      userId,
      userName,
      action,
      field,
      oldValue,
      newValue,
      createdAt: serverTimestamp(),
    });
  }

  async logTaskCreated(taskId: string, boardId: string, userId: string, userName: string): Promise<void> {
    await this.logActivity(taskId, boardId, userId, userName, 'created');
  }

  async logTaskUpdated(
    taskId: string,
    boardId: string,
    userId: string,
    userName: string,
    field: string,
    oldValue: string,
    newValue: string
  ): Promise<void> {
    await this.logActivity(taskId, boardId, userId, userName, 'updated', field, oldValue, newValue);
  }

  async logTaskMoved(
    taskId: string,
    boardId: string,
    userId: string,
    userName: string,
    oldColumn: string,
    newColumn: string
  ): Promise<void> {
    await this.logActivity(taskId, boardId, userId, userName, 'moved', 'column', oldColumn, newColumn);
  }

  async logTaskAssigned(
    taskId: string,
    boardId: string,
    userId: string,
    userName: string,
    oldAssigneeId: string | null,
    newAssigneeId: string
  ): Promise<void> {
    await this.logActivity(taskId, boardId, userId, userName, 'assigned', 'assignee', oldAssigneeId, newAssigneeId);
  }

  async logTaskDeleted(taskId: string, boardId: string, userId: string, userName: string): Promise<void> {
    await this.logActivity(taskId, boardId, userId, userName, 'deleted');
  }

  async logCommentAdded(taskId: string, boardId: string, userId: string, userName: string): Promise<void> {
    await this.logActivity(taskId, boardId, userId, userName, 'commented');
  }

  async logCommentDeleted(taskId: string, boardId: string, userId: string, userName: string): Promise<void> {
    await this.logActivity(taskId, boardId, userId, userName, 'commented');
  }
}
