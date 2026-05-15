import {
  ChangeDetectionStrategy,
  ChangeDetectorRef,
  Component,
  OnDestroy,
  OnInit,
} from '@angular/core';
import { Router } from '@angular/router';
import { Subscription } from 'rxjs';
import { FirestoreService } from '../../core/services/firestore';
import { AuthService } from '../../core/services/auth';
import { Task, UserProfile } from '../../core/models/interfaces';

interface TaskGroup {
  title: string;
  icon: string;
  tasks: Task[];
  color: string;
}

@Component({
  selector: 'app-dashboard',
  standalone: false,
  templateUrl: './dashboard.html',
  styleUrl: './dashboard.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Dashboard implements OnInit, OnDestroy {
  currentUser?: UserProfile | null;
  currentUserId: string = '';

  myTasks: Task[] = [];
  recentlyViewedTasks: Task[] = [];
  overdueTasks: Task[] = [];
  tasksNeedingReview: Task[] = [];

  taskGroups: TaskGroup[] = [];

  loading = true;
  totalOpen = 0;
  totalOverdue = 0;
  totalInReview = 0;

  private sub = new Subscription();

  constructor(
    private firestore: FirestoreService,
    private auth: AuthService,
    private router: Router,
    private cdr: ChangeDetectorRef
  ) {}

  ngOnInit() {
    this.sub.add(
      this.auth.user$.subscribe(user => {
        if (user) {
          this.currentUser = user;
          this.currentUserId = user.uid;
          this.loadDashboardData();
        }
      })
    );
  }

  ngOnDestroy() {
    this.sub.unsubscribe();
  }

  loadDashboardData() {
    this.loading = true;
    this.cdr.markForCheck();

    // Get all tasks
    this.sub.add(
      this.firestore.getTasks('').subscribe({
        next: (tasks) => {
          this.processTasks(tasks);
          this.loading = false;
          this.cdr.markForCheck();
        },
        error: (err) => {
          console.error('Error loading tasks:', err);
          this.loading = false;
          this.cdr.markForCheck();
        }
      })
    );
  }

  private processTasks(tasks: Task[]) {
    const now = new Date();
    
    // Filter tasks assigned to current user
    this.myTasks = tasks.filter(t => t.assigneeId === this.currentUserId && t.columnId !== 'done');
    
    // Overdue tasks
    this.overdueTasks = this.myTasks.filter(t => {
      if (!t.dueDate || t.columnId === 'done') return false;
      const due = t.dueDate?.toDate ? t.dueDate.toDate() : new Date(t.dueDate);
      return due < now;
    });

    // Tasks needing review (assigned to current user in review column)
    this.tasksNeedingReview = tasks.filter(t => 
      t.assigneeId === this.currentUserId && t.columnId === 'review'
    );

    // Recently viewed (in this case, all user tasks sorted by updatedAt)
    this.recentlyViewedTasks = [...this.myTasks]
      .sort((a, b) => {
        const aTime = a.updatedAt?.toMillis ? a.updatedAt.toMillis() : new Date(a.updatedAt || 0).getTime();
        const bTime = b.updatedAt?.toMillis ? b.updatedAt.toMillis() : new Date(b.updatedAt || 0).getTime();
        return bTime - aTime;
      })
      .slice(0, 10);

    // Build task groups by status
    this.taskGroups = [
      {
        title: 'To Do',
        icon: 'radio_button_unchecked',
        tasks: this.myTasks.filter(t => t.columnId === 'todo'),
        color: '#6b778c'
      },
      {
        title: 'In Progress',
        icon: 'sync',
        tasks: this.myTasks.filter(t => t.columnId === 'inprogress'),
        color: '#0052CC'
      },
      {
        title: 'Review',
        icon: 'rate_review',
        tasks: this.myTasks.filter(t => t.columnId === 'review'),
        color: '#FFAB00'
      }
    ];

    // Update stats
    this.totalOpen = this.myTasks.length;
    this.totalOverdue = this.overdueTasks.length;
    this.totalInReview = this.tasksNeedingReview.length;
  }

  getAvatarColor(uid: string): string {
    const colors = [
      '#0052CC', '#6554C0', '#00875A', '#FF5630', '#FFAB00',
      '#36B37E', '#00B8D9', '#403294', '#172B4D', '#BF2600',
    ];
    let hash = 0;
    for (let i = 0; i < uid.length; i++) {
      hash = uid.charCodeAt(i) + ((hash << 5) - hash);
    }
    return colors[Math.abs(hash) % colors.length] ?? '#0052CC';
  }

  getInitials(displayName: string): string {
    if (!displayName) return '?';
    const parts = displayName.trim().split(' ');
    if (parts.length >= 2) {
      return (parts[0]![0]! + parts[parts.length - 1]![0]!).toUpperCase();
    }
    return displayName.slice(0, 2).toUpperCase();
  }

  isOverdue(task: Task): boolean {
    if (!task.dueDate) return false;
    const due = task.dueDate?.toDate ? task.dueDate.toDate() : new Date(task.dueDate);
    return due < new Date() && task.columnId !== 'done';
  }

  formatDueDate(value: any): string {
    if (!value) return '';
    try {
      let date: Date;
      if (value && typeof value.toDate === 'function') {
        date = value.toDate();
      } else if (value instanceof Date) {
        date = value;
      } else {
        return '';
      }
      const day = ('0' + date.getDate()).slice(-2);
      const month = ('0' + (date.getMonth() + 1)).slice(-2);
      const year = date.getFullYear();
      return `${day}/${month}/${year}`;
    } catch {
      return '';
    }
  }

  stripHtml(html: string): string {
    if (!html) return '';
    return html.replace(/<[^>]*>/g, '').trim();
  }

  getPriorityClass(priority: string): string {
    return `priority-${priority.toLowerCase()}`;
  }

  getPriorityIcon(priority: string): string {
    switch (priority) {
      case 'Critical': return 'warning';
      case 'High': return 'arrow_upward';
      case 'Medium': return 'horizontal_rule';
      case 'Low': return 'arrow_downward';
      default: return 'remove';
    }
  }

  navigateToTask(task: Task) {
    this.router.navigate(['/board', task.boardId, 'task', task.id]);
  }

  navigateToBoard(boardId: string) {
    this.router.navigate(['/boards', boardId]);
  }

  getIssueTypeIcon(type?: string): string {
    const icons: Record<string, string> = {
      'task': 'task_alt',
      'bug': 'bug_report',
      'story': 'auto_stories',
      'epic': 'rocket_launch'
    };
    return icons[type || 'task'] || 'task_alt';
  }
}
