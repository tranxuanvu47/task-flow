export interface Board { 
  id?: string; 
  title: string; 
  description?: string; 
  ownerId: string; 
  createdAt: any;
  isPublic?: boolean;
  shareToken?: string;
  customFields?: CustomField[];
}
export type BoardMemberRole = 'viewer' | 'editor' | 'admin';

export interface BoardMember {
  id?: string;
  boardId: string;
  userId: string;
  userName: string;
  userEmail: string;
  role: BoardMemberRole;
  joinedAt: any;
}
export interface Column {
  id?: string;
  boardId: string;
  title: string;
  order: number;
  color?: string;
  icon?: string;
  wipLimit?: number | null;
}
export type ColumnTone = 'todo' | 'inprogress' | 'review' | 'done' | 'backlog' | string;
export interface Task {
  id?: string;
  boardId: string;
  columnId: string;
  sprintId?: string | null;
  title: string;
  description: string;
  reviewNote: string;
  priority: 'Low' | 'Medium' | 'High' | 'Critical';
  assigneeId: string;
  reporterId: string;
  reviewerId: string;
  order: number;
  createdAt: any;
  updatedAt: any;
  dueDate?: any;
  startDate?: any;
  commentCount?: number;
  labelIds?: string[];
  // Story Points & Estimates
  storyPoints?: number | null;
  timeEstimate?: number | null; // in minutes
  timeSpent?: number | null; // in minutes
  // Issue Type
  issueType?: 'task' | 'bug' | 'story' | 'epic';
  // Custom Field Values
  customFieldValues?: Record<string, any>;
}
export interface Label {
  id?: string;
  name: string;
  color: string;
  boardId: string;
  createdAt?: any;
}

export interface Comment {
  id?: string;
  taskId: string;
  authorId: string;
  content: string;
  createdAt?: any;
  updatedAt?: any;
}
export interface UserProfile { uid: string; email: string; displayName: string; photoURL?: string; role: 'admin' | 'manager' | 'member'; isActive: boolean; createdAt: any;
  notifyOnAssignment: boolean; notifyOnReview: boolean; notifyOnDueDate: boolean; notifyOnMention: boolean;
}
export interface AppNotification { id?: string; userId: string; taskId?: string; message: string; isRead: boolean; createdAt: any; }

export type ActivityAction = 'created' | 'updated' | 'deleted' | 'moved' | 'commented' | 'assigned';

export interface ActivityLog {
  id?: string;
  taskId: string;
  boardId: string;
  userId: string;
  userName: string;
  action: ActivityAction;
  field: string | null;
  oldValue: string | null;
  newValue: string | null;
  createdAt: any;
}

export type CustomFieldType = 'text' | 'number' | 'date' | 'select' | 'multiselect';

export interface CustomField {
  id?: string;
  boardId: string;
  name: string;
  type: CustomFieldType;
  options?: string[];
  required?: boolean;
  order?: number;
}

export interface TemplateColumn {
  name: string;
  order: number;
  color: string;
  icon: string;
  wipLimit: number | null;
}

export interface BoardTemplate {
  id: string;
  name: string;
  description: string;
  icon: string;
  columns: TemplateColumn[];
  isBuiltIn: boolean;
}

export type SprintStatus = 'planning' | 'active' | 'completed';

export interface Sprint {
  id?: string;
  boardId: string;
  name: string;
  goal?: string;
  startDate?: any;
  endDate?: any;
  status: SprintStatus;
  taskIds?: string[];
  createdAt?: any;
}
