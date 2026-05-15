import { Component, Inject, OnInit, HostListener, ChangeDetectorRef } from '@angular/core';
import { MAT_DIALOG_DATA, MatDialogRef, MatDialogModule } from '@angular/material/dialog';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatTooltipModule } from '@angular/material/tooltip';
import { MatChipsModule } from '@angular/material/chips';
import { SearchService, SearchResult, SearchFilters } from '../../core/services/search.service';
import { FirestoreService } from '../../core/services/firestore';
import { Task, Board } from '../../core/models/interfaces';

@Component({
  selector: 'app-search-dialog',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    MatDialogModule,
    MatButtonModule,
    MatIconModule,
    MatInputModule,
    MatFormFieldModule,
    MatProgressSpinnerModule,
    MatTooltipModule,
    MatChipsModule,
  ],
  templateUrl: './search-dialog.html',
  styleUrl: './search-dialog.scss',
})
export class SearchDialog implements OnInit {
  searchQuery = '';
  searchResults: (SearchResult & { board?: Board })[] = [];
  recentSearches: string[] = [];
  isSearching = false;
  selectedIndex = -1;
  
  private boardsCache: Map<string, Board> = new Map();

  constructor(
    public dialogRef: MatDialogRef<SearchDialog>,
    @Inject(MAT_DIALOG_DATA) public data: { boardId?: string },
    private searchService: SearchService,
    private firestore: FirestoreService,
    private router: Router,
    private cdr: ChangeDetectorRef
  ) {}

  ngOnInit() {
    this.recentSearches = this.searchService.getRecentSearches();
    this.loadBoards();
  }

  private async loadBoards() {
    this.firestore.getBoards().subscribe(boards => {
      boards.forEach(board => {
        if (board.id) {
          this.boardsCache.set(board.id, board);
        }
      });
    });
  }

  @HostListener('document:keydown', ['$event'])
  handleKeydown(event: KeyboardEvent) {
    if (event.key === 'Escape') {
      this.dialogRef.close();
      return;
    }

    if (event.key === 'ArrowDown') {
      event.preventDefault();
      if (this.selectedIndex < this.searchResults.length - 1) {
        this.selectedIndex++;
        this.cdr.markForCheck();
        this.scrollToSelected();
      }
      return;
    }

    if (event.key === 'ArrowUp') {
      event.preventDefault();
      if (this.selectedIndex > 0) {
        this.selectedIndex--;
        this.cdr.markForCheck();
        this.scrollToSelected();
      }
      return;
    }

    if (event.key === 'Enter' && this.selectedIndex >= 0) {
      event.preventDefault();
      const result = this.searchResults[this.selectedIndex];
      if (result) {
        this.navigateToTask(result);
      }
      return;
    }
  }

  private scrollToSelected() {
    setTimeout(() => {
      const el = document.querySelector('.search-result-item.selected');
      if (el) {
        el.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
      }
    });
  }

  async onSearchInput() {
    if (!this.searchQuery.trim()) {
      this.searchResults = [];
      this.selectedIndex = -1;
      return;
    }

    this.isSearching = true;
    this.cdr.markForCheck();

    try {
      const results = await this.searchService.searchTasks(this.searchQuery, undefined, this.data?.boardId);
      this.searchResults = results.map(r => ({
        ...r,
        board: r.board || this.boardsCache.get(r.task.boardId)
      }));
      this.selectedIndex = this.searchResults.length > 0 ? 0 : -1;
    } catch (error) {
      console.error('Search error:', error);
      this.searchResults = [];
    } finally {
      this.isSearching = false;
      this.cdr.markForCheck();
    }
  }

  async onSearch() {
    if (!this.searchQuery.trim()) return;
    this.searchService.saveRecentSearch(this.searchQuery);
    this.recentSearches = this.searchService.getRecentSearches();
    await this.onSearchInput();
  }

  selectRecentSearch(query: string) {
    this.searchQuery = query;
    this.onSearch();
  }

  clearRecentSearches() {
    this.searchService.clearRecentSearches();
    this.recentSearches = [];
    this.cdr.markForCheck();
  }

  navigateToTask(result: SearchResult & { board?: Board }) {
    const task = result.task;
    if (task.boardId) {
      this.router.navigate(['/boards', task.boardId]);
      this.dialogRef.close({ taskId: task.id, boardId: task.boardId });
    }
  }

  getResultIcon(result: SearchResult): string {
    const icons: Record<string, string> = {
      'task': 'task_alt',
      'bug': 'bug_report',
      'story': 'auto_stories',
      'epic': 'rocket_launch'
    };
    return icons[result.task.issueType || 'task'] || 'task_alt';
  }

  getResultTypeClass(result: SearchResult): string {
    return `result-type-${result.task.issueType || 'task'}`;
  }

  highlightMatch(text: string): string {
    if (!this.searchQuery.trim()) return text;
    return this.searchService.highlightMatch(text, this.searchQuery);
  }

  getDescriptionPreview(result: SearchResult): string {
    if (!result.task.description) return '';
    const stripped = this.searchService.stripHtml(result.task.description);
    const queryLower = this.searchQuery.toLowerCase();
    const idx = stripped.toLowerCase().indexOf(queryLower);
    
    if (idx === -1) {
      return stripped.slice(0, 100) + (stripped.length > 100 ? '...' : '');
    }
    
    const start = Math.max(0, idx - 30);
    const end = Math.min(stripped.length, idx + this.searchQuery.length + 70);
    const preview = (start > 0 ? '...' : '') + stripped.slice(start, end) + (end < stripped.length ? '...' : '');
    return preview;
  }

  getPriorityColor(priority: string): string {
    const colors: Record<string, string> = {
      'Critical': '#de350b',
      'High': '#ff5630',
      'Medium': '#ffab00',
      'Low': '#00875a'
    };
    return colors[priority] || '#6b778c';
  }

  trackByIndex(index: number): number {
    return index;
  }
}
