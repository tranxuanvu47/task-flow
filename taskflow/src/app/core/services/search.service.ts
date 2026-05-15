import { Injectable } from '@angular/core';
import { Firestore, collection, query, where, getDocs, orderBy, limit } from '@angular/fire/firestore';
import { Observable, from, of, combineLatest } from 'rxjs';
import { map, switchMap } from 'rxjs/operators';
import { Task, Board, UserProfile } from '../models/interfaces';
import { AuthService } from './auth';

export interface SearchFilters {
  assigneeId?: string;
  reporterId?: string;
  priority?: 'Low' | 'Medium' | 'High' | 'Critical';
  labelIds?: string[];
  dueDateFrom?: Date;
  dueDateTo?: Date;
  issueType?: 'task' | 'bug' | 'story' | 'epic';
}

export interface SearchResult {
  task: Task;
  board?: Board;
  matchedIn: ('title' | 'description')[];
}

export interface SavedFilterView {
  id: string;
  name: string;
  filters: SearchFilters;
  createdAt: number;
}

@Injectable({
  providedIn: 'root',
})
export class SearchService {
  private readonly RECENT_SEARCHES_KEY = 'taskflow_recent_searches';
  private readonly SAVED_VIEWS_KEY = 'taskflow_saved_filter_views';
  private readonly MAX_RECENT_SEARCHES = 10;
  private readonly MAX_RESULTS = 50;

  constructor(
    private firestore: Firestore,
    private auth: AuthService
  ) {}

  async searchTasks(searchQuery: string, filters?: SearchFilters, boardId?: string): Promise<SearchResult[]> {
    if (!searchQuery.trim() && !filters) {
      return [];
    }

    const tasksRef = collection(this.firestore, 'tasks');
    const snapshot = await getDocs(tasksRef);
    const queryLower = searchQuery.toLowerCase().trim();
    
    const results: SearchResult[] = [];

    for (const docSnap of snapshot.docs) {
      const task = { ...docSnap.data(), id: docSnap.id } as Task;

      if (boardId && task.boardId !== boardId) continue;

      const matchedIn: ('title' | 'description')[] = [];
      let matches = false;

      if (queryLower) {
        const titleMatch = task.title?.toLowerCase().includes(queryLower);
        const descMatch = task.description?.toLowerCase().replace(/<[^>]*>/g, '').includes(queryLower);
        
        if (titleMatch || descMatch) {
          matches = true;
          if (titleMatch) matchedIn.push('title');
          if (descMatch) matchedIn.push('description');
        }
      } else {
        matches = true;
      }

      if (matches && filters) {
        if (filters.assigneeId && task.assigneeId !== filters.assigneeId) matches = false;
        if (filters.reporterId && task.reporterId !== filters.reporterId) matches = false;
        if (filters.priority && task.priority !== filters.priority) matches = false;
        if (filters.issueType && task.issueType !== filters.issueType) matches = false;
        
        if (filters.labelIds?.length && task.labelIds) {
          const hasLabel = filters.labelIds.some(id => task.labelIds!.includes(id));
          if (!hasLabel) matches = false;
        }
      }

      if (matches) {
        results.push({ task, matchedIn });
        if (results.length >= this.MAX_RESULTS) break;
      }
    }

    return results;
  }

  async getBoardById(boardId: string): Promise<Board | null> {
    const { doc, getDoc } = await import('@angular/fire/firestore');
    const boardDoc = doc(this.firestore, `boards/${boardId}`);
    const snapshot = await getDoc(boardDoc);
    if (!snapshot.exists()) return null;
    return { ...snapshot.data() as Board, id: snapshot.id };
  }

  getRecentSearches(): string[] {
    try {
      const stored = localStorage.getItem(this.RECENT_SEARCHES_KEY);
      if (!stored) return [];
      return JSON.parse(stored);
    } catch {
      return [];
    }
  }

  saveRecentSearch(searchQuery: string): void {
    if (!searchQuery.trim()) return;
    
    const recent = this.getRecentSearches();
    const filtered = recent.filter(s => s.toLowerCase() !== searchQuery.toLowerCase());
    const updated = [searchQuery, ...filtered].slice(0, this.MAX_RECENT_SEARCHES);
    localStorage.setItem(this.RECENT_SEARCHES_KEY, JSON.stringify(updated));
  }

  clearRecentSearches(): void {
    localStorage.removeItem(this.RECENT_SEARCHES_KEY);
  }

  getSavedFilterViews(): SavedFilterView[] {
    try {
      const stored = localStorage.getItem(this.SAVED_VIEWS_KEY);
      if (!stored) return [];
      return JSON.parse(stored);
    } catch {
      return [];
    }
  }

  saveFilterView(name: string, filters: SearchFilters): void {
    const views = this.getSavedFilterViews();
    const newView: SavedFilterView = {
      id: `view_${Date.now()}`,
      name,
      filters,
      createdAt: Date.now(),
    };
    const updated = [...views, newView];
    localStorage.setItem(this.SAVED_VIEWS_KEY, JSON.stringify(updated));
  }

  deleteFilterView(viewId: string): void {
    const views = this.getSavedFilterViews();
    const filtered = views.filter(v => v.id !== viewId);
    localStorage.setItem(this.SAVED_VIEWS_KEY, JSON.stringify(filtered));
  }

  stripHtml(html: string): string {
    if (!html) return '';
    return html.replace(/<[^>]*>/g, '').trim();
  }

  highlightMatch(text: string, query: string): string {
    if (!query.trim() || !text) return text;
    const escaped = query.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const regex = new RegExp(`(${escaped})`, 'gi');
    return text.replace(regex, '<mark>$1</mark>');
  }
}
