import { Injectable } from '@angular/core';
import { BoardTemplate, TemplateColumn } from '../models/interfaces';
import { FirestoreService } from './firestore';
import { AuthService } from './auth';
import { ColumnService } from './column.service';
import { BoardMemberService } from './board-member.service';
import { firstValueFrom } from 'rxjs';

const SCRUM_TEMPLATE: BoardTemplate = {
  id: 'scrum-board',
  name: 'Scrum Board',
  description: 'Quy trình Scrum với Sprint planning và WIP limits',
  icon: 'dynamic_feed',
  columns: [
    { name: 'To Do', order: 0, color: '#6b778c', icon: 'radio_button_unchecked', wipLimit: null },
    { name: 'Sprint Backlog', order: 1, color: '#0052CC', icon: 'assignment', wipLimit: null },
    { name: 'In Progress', order: 2, color: '#FF8B00', icon: 'sync', wipLimit: 5 },
    { name: 'Review', order: 3, color: '#6554C0', icon: 'rate_review', wipLimit: 3 },
    { name: 'Done', order: 4, color: '#00875A', icon: 'check_circle', wipLimit: null },
  ],
  isBuiltIn: true,
};

const KANBAN_TEMPLATE: BoardTemplate = {
  id: 'kanban-board',
  name: 'Kanban Board',
  description: 'Quy trình Kanban đơn giản, không giới hạn WIP',
  icon: 'view_kanban',
  columns: [
    { name: 'Backlog', order: 0, color: '#6b778c', icon: 'inventory_2', wipLimit: null },
    { name: 'To Do', order: 1, color: '#0052CC', icon: 'radio_button_unchecked', wipLimit: null },
    { name: 'In Progress', order: 2, color: '#FF8B00', icon: 'sync', wipLimit: null },
    { name: 'Done', order: 3, color: '#00875A', icon: 'check_circle', wipLimit: null },
  ],
  isBuiltIn: true,
};

const BUG_TRACKER_TEMPLATE: BoardTemplate = {
  id: 'bug-tracker',
  name: 'Bug Tracker',
  description: 'Theo dõi và quản lý lỗi phần mềm',
  icon: 'bug_report',
  columns: [
    { name: 'Open', order: 0, color: '#DE350B', icon: 'bug_report', wipLimit: null },
    { name: 'In Progress', order: 1, color: '#FF8B00', icon: 'sync', wipLimit: 5 },
    { name: 'In Review', order: 2, color: '#6554C0', icon: 'rate_review', wipLimit: 3 },
    { name: 'Fixed', order: 3, color: '#00875A', icon: 'done', wipLimit: null },
    { name: 'Closed', order: 4, color: '#6b778c', icon: 'check_circle', wipLimit: null },
  ],
  isBuiltIn: true,
};

const PERSONAL_TEMPLATE: BoardTemplate = {
  id: 'personal-tasks',
  name: 'Personal Tasks',
  description: 'Quản lý công việc cá nhân đơn giản',
  icon: 'person',
  columns: [
    { name: 'To Do', order: 0, color: '#0052CC', icon: 'radio_button_unchecked', wipLimit: null },
    { name: 'Doing', order: 1, color: '#FF8B00', icon: 'sync', wipLimit: null },
    { name: 'Done', order: 2, color: '#00875A', icon: 'check_circle', wipLimit: null },
  ],
  isBuiltIn: true,
};

const TASK_MANAGEMENT_TEMPLATE: BoardTemplate = {
  id: 'task-management',
  name: 'Task Management',
  description: 'Quản lý dự án với nhiều loại công việc',
  icon: 'task',
  columns: [
    { name: 'Backlog', order: 0, color: '#6b778c', icon: 'inbox', wipLimit: null },
    { name: 'To Do', order: 1, color: '#0052CC', icon: 'radio_button_unchecked', wipLimit: 10 },
    { name: 'In Progress', order: 2, color: '#FF8B00', icon: 'sync', wipLimit: 5 },
    { name: 'Review', order: 3, color: '#6554C0', icon: 'rate_review', wipLimit: 3 },
    { name: 'Testing', order: 4, color: '#00B8D9', icon: 'science', wipLimit: 5 },
    { name: 'Done', order: 5, color: '#00875A', icon: 'check_circle', wipLimit: null },
  ],
  isBuiltIn: true,
};

@Injectable({
  providedIn: 'root'
})
export class TemplateService {
  private readonly BUILT_IN_TEMPLATES: BoardTemplate[] = [
    SCRUM_TEMPLATE,
    KANBAN_TEMPLATE,
    BUG_TRACKER_TEMPLATE,
    PERSONAL_TEMPLATE,
    TASK_MANAGEMENT_TEMPLATE,
  ];

  constructor(
    private firestore: FirestoreService,
    private auth: AuthService,
    private columnService: ColumnService,
    private memberService: BoardMemberService
  ) {}

  getTemplates(): BoardTemplate[] {
    return [...this.BUILT_IN_TEMPLATES];
  }

  getTemplateById(templateId: string): BoardTemplate | undefined {
    return this.BUILT_IN_TEMPLATES.find(t => t.id === templateId);
  }

  async createBoardFromTemplate(templateId: string, boardName: string, boardDescription?: string): Promise<string | null> {
    const template = this.getTemplateById(templateId);
    if (!template) {
      throw new Error('Template not found');
    }

    const user = await firstValueFrom(this.auth.user$);
    if (!user) {
      throw new Error('User not authenticated');
    }

    const boardRef = await this.firestore.addBoard({
      title: boardName,
      description: boardDescription || '',
      ownerId: user.uid,
    });

    const boardId = boardRef?.id;
    if (!boardId) {
      throw new Error('Failed to create board');
    }

    const columnPromises = template.columns.map(col => 
      this.columnService.createColumn({
        boardId,
        title: col.name,
        order: col.order,
        color: col.color,
        icon: col.icon,
        wipLimit: col.wipLimit,
      })
    );

    await Promise.all(columnPromises);

    // Add creator as admin member
    await this.memberService.addBoardMember(
      boardId,
      user.uid,
      user.displayName || 'Unknown',
      user.email || '',
      'admin'
    );

    return boardId;
  }
}
