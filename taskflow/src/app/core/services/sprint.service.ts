import { Injectable } from '@angular/core';
import { Firestore, collection, collectionData, doc, docData, addDoc, updateDoc, deleteDoc, query, where, orderBy } from '@angular/fire/firestore';
import { Observable, from, switchMap, map } from 'rxjs';
import { Sprint, SprintStatus } from '../models/interfaces';

@Injectable({
  providedIn: 'root',
})
export class SprintService {
  constructor(private firestore: Firestore) {}

  private getSprintsRef() {
    return collection(this.firestore, 'sprints');
  }

  private getSprintDoc(sprintId: string) {
    return doc(this.firestore, `sprints/${sprintId}`);
  }

  getSprintsForBoard(boardId: string): Observable<Sprint[]> {
    const q = query(
      this.getSprintsRef(),
      where('boardId', '==', boardId),
      orderBy('createdAt', 'desc')
    );
    return collectionData(q, { idField: 'id' }) as Observable<Sprint[]>;
  }

  getSprint(sprintId: string): Observable<Sprint | undefined> {
    return docData(this.getSprintDoc(sprintId), { idField: 'id' }) as Observable<Sprint | undefined>;
  }

  getActiveSprint(boardId: string): Observable<Sprint | undefined> {
    const q = query(
      this.getSprintsRef(),
      where('boardId', '==', boardId),
      where('status', '==', 'active')
    );
    return collectionData(q, { idField: 'id' }).pipe(
      map(sprints => sprints.length > 0 ? sprints[0] as Sprint : undefined)
    );
  }

  createSprint(sprint: Partial<Sprint>): Promise<string> {
    return addDoc(this.getSprintsRef(), {
      ...sprint,
      status: sprint.status || 'planning',
      taskIds: sprint.taskIds || [],
      createdAt: new Date(),
    }).then(docRef => docRef.id);
  }

  updateSprint(sprintId: string, data: Partial<Sprint>): Promise<void> {
    return updateDoc(this.getSprintDoc(sprintId), data as any);
  }

  deleteSprint(sprintId: string): Promise<void> {
    return deleteDoc(this.getSprintDoc(sprintId));
  }

  startSprint(sprintId: string): Promise<void> {
    return this.updateSprint(sprintId, {
      status: 'active',
      startDate: new Date(),
    });
  }

  completeSprint(sprintId: string): Promise<void> {
    return this.updateSprint(sprintId, {
      status: 'completed',
      endDate: new Date(),
    });
  }

  addTaskToSprint(taskId: string, sprintId: string): Promise<void> {
    return new Promise((resolve, reject) => {
      this.getSprint(sprintId).subscribe({
        next: (sprint) => {
          if (!sprint) {
            reject(new Error('Sprint not found'));
            return;
          }
          const taskIds = [...(sprint.taskIds || [])];
          if (!taskIds.includes(taskId)) {
            taskIds.push(taskId);
          }
          this.updateSprint(sprintId, { taskIds })
            .then(() => resolve())
            .catch(reject);
        },
        error: reject
      });
    });
  }

  removeTaskFromSprint(taskId: string): Promise<void> {
    return new Promise((resolve, reject) => {
      const sprintsRef = collection(this.firestore, 'sprints');
      const q = query(sprintsRef, where('taskIds', 'array-contains', taskId));
      
      collectionData(q, { idField: 'id' }).subscribe({
        next: (sprints: any[]) => {
          if (sprints.length === 0) {
            resolve();
            return;
          }
          
          const sprint = sprints[0];
          const taskIds = (sprint.taskIds || []).filter((id: string) => id !== taskId);
          
          this.updateSprint(sprint.id, { taskIds })
            .then(() => resolve())
            .catch(reject);
        },
        error: reject
      });
    });
  }

  getSprintTaskIds(sprintId: string): Observable<string[]> {
    return this.getSprint(sprintId).pipe(
      map(sprint => sprint?.taskIds || [])
    );
  }

  getPlanningSprints(boardId: string): Observable<Sprint[]> {
    const q = query(
      this.getSprintsRef(),
      where('boardId', '==', boardId),
      where('status', '==', 'planning'),
      orderBy('createdAt', 'desc')
    );
    return collectionData(q, { idField: 'id' }) as Observable<Sprint[]>;
  }

  getCompletedSprints(boardId: string): Observable<Sprint[]> {
    const q = query(
      this.getSprintsRef(),
      where('boardId', '==', boardId),
      where('status', '==', 'completed'),
      orderBy('createdAt', 'desc')
    );
    return collectionData(q, { idField: 'id' }) as Observable<Sprint[]>;
  }
}
