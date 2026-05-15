# Jira-Like Features Checklist

> Excludes Subtasks/Checklist (tracked separately if needed)

---

## Phase 1 — MVP (Essential for production)

### 1. Due Dates
- [x] Add `dueDate` field to `Task` interface (`interfaces.ts`)
- [x] Add `startDate` field to `Task` interface
- [x] Update `FirestoreService.createTask()` to accept due dates
- [x] Update `FirestoreService.updateTask()` to update due dates
- [x] Add date picker to `task-dialog.html` for due date input
- [x] Display due date badge on task cards in `board-detail.html`
- [x] Color-code overdue tasks (red) vs upcoming (yellow) vs normal
- [ ] Sort/filter tasks by due date
- [ ] Notify assignee when due date is approaching (1 day before)

### 2. Comments / Bình luận
- [x] Create `Comment` interface with: id, taskId, authorId, content, createdAt, updatedAt
- [x] Add `commentCount` field to `Task` interface
- [x] Create `comment.service.ts` with CRUD operations
- [x] Create `comment-list` component (list comments on a task) — integrated in task-dialog
- [x] Create `comment-input` component (rich text input for new comment) — integrated in task-dialog
- [x] Integrate comment section into `task-dialog.html`
- [ ] Real-time updates via Firestore `onSnapshot`
- [x] Edit/delete own comments
- [x] Show author avatar and timestamp on each comment

### 3. Notification Bell UI
- [x] Add notification bell icon to `navbar.html`
- [x] Create `notification-panel` component (integrated in navbar)
- [x] Mark notification as read on click
- [x] "Mark all as read" button
- [x] Unread count badge on bell icon
- [ ] Link notification to task detail
- [x] Auto-refresh notifications on new ones
- [x] Delete/clear notifications
- [ ] Pagination or "load more" for notification list

### 4. Labels / Tags
- [x] Create `Label` interface: id, name, color, boardId
- [x] Add `labelIds` array field to `Task` interface
- [x] Create `label.service.ts` with CRUD for labels
- [ ] Create `label-manager` component in board settings
- [x] Add label selector to `task-dialog.html`
- [x] Display label chips on task cards
- [ ] Filter tasks by label in `board-detail.html`
- [x] Predefined label colors palette

---

## Phase 2 — Team Features

### 5. Story Points / Estimates
- [ ] Add `storyPoints` field to `Task` interface (number)
- [ ] Add `timeEstimate` (minutes) field to `Task` interface
- [ ] Add `timeSpent` (minutes) field to `Task` interface
- [ ] Display story points as badge on task card
- [ ] Add story points input in `task-dialog.html`
- [ ] Show time tracking summary in board footer

### 6. Issue Types (Bug, Story, Task, Epic)
- [ ] Add `issueType` field to `Task` interface: 'task' | 'bug' | 'story' | 'epic'
- [ ] Update `task-dialog.html` with issue type selector
- [ ] Update task card icons based on issue type:
  - task: `task_alt`
  - bug: `bug_report`
  - story: `auto_stories`
  - epic: `rocket_launch`
- [ ] Filter tasks by issue type
- [ ] Epic color-coding

### 7. Linked Issues (blocks, relates to, duplicates)
- [ ] Create `IssueLink` interface: id, sourceTaskId, targetTaskId, linkType
- [ ] Add `linkTypes`: 'blocks' | 'is blocked by' | 'relates to' | 'duplicates' | 'is duplicated by'
- [ ] Create `issue-link.service.ts`
- [ ] Add link issue UI in `task-dialog.html`
- [ ] Display linked issues section on task dialog
- [ ] Visual indicator on task cards for blocked/blocking status
- [ ] Prevent circular dependency

### 8. Backlog View
- [ ] Add backlog tab/view alongside kanban in `board-detail.html`
- [ ] Create `backlog-list` component
- [ ] Create new task directly in backlog
- [ ] Drag from backlog to board columns
- [ ] Reorder backlog items
- [ ] Assign sprints from backlog

### 9. Custom Columns
- [ ] Remove hardcoded columns (todo/inprogress/review/done)
- [ ] Add `columns` subcollection in Board document
- [ ] Create `column.service.ts` with full CRUD
- [ ] Add/remove/rename/reorder columns in board settings
- [ ] Update `board-detail.html` to render dynamic columns
- [ ] Per-column WIP limits (currently only inprogress/review have limits)
- [ ] Column color/icon customization

### 10. Email Notifications
- [ ] Integrate `email.service.ts` with frontend notification events
- [ ] Send email on task assignment
- [ ] Send email on review request
- [ ] Send email on due date approaching
- [ ] Send email on @mention in comments
- [ ] Add email preferences in user settings
- [ ] Unsubscribe link in emails
- [ ] HTML email templates

### 11. Activity Log / Lịch sử
- [ ] Create `ActivityLog` interface: id, taskId, userId, action, field, oldValue, newValue, createdAt
- [ ] Create `activity.service.ts`
- [ ] Log task creation, field changes, status changes
- [ ] Log comments added/deleted
- [ ] Display activity timeline in `task-dialog.html`
- [ ] Filter activity by type

### 12. User Dashboard
- [ ] Create `dashboard.component.ts`
- [ ] Show user's assigned tasks (grouped by status)
- [ ] Show recently viewed tasks
- [ ] Activity stream for watched tasks
- [ ] My open tasks count
- [ ] Tasks needing my review count
- [ ] Overdue tasks highlight

---

## Phase 3 — Scale

### 13. Board Permissions
- [ ] Create `BoardMember` interface: boardId, userId, permission ('view' | 'edit' | 'admin')
- [ ] Add `members` subcollection in Board document
- [ ] Create `board-permission.service.ts`
- [ ] Invite member UI in board settings
- [ ] Permission dropdown: Viewer, Editor, Admin
- [ ] Remove member from board
- [ ] Only board members can see the board
- [ ] Only editors can move/create tasks
- [ ] Only admins can manage columns and settings

### 14. Search & Filters
- [ ] Add global search bar to navbar
- [ ] Full-text search across task titles and descriptions
- [ ] Search results page with filters
- [ ] Filter panel: by assignee, reporter, priority, status, label, due date range
- [ ] Save filter views
- [ ] Filter chips display on board
- [ ] Keyboard shortcut for search (Ctrl+K / Cmd+K)

### 15. Sprints
- [ ] Create `Sprint` interface: id, boardId, name, startDate, endDate, status ('planning' | 'active' | 'completed')
- [ ] Create `sprint.service.ts`
- [ ] Sprint planning view
- [ ] Start/Complete sprint functionality
- [ ] Sprint burndown chart
- [ ] Assign tasks to sprint from backlog
- [ ] Sprint velocity tracking

### 16. Task Detail Page
- [ ] Create full-page `task-detail.component.ts`
- [ ] Route: `/board/:boardId/task/:taskId`
- [ ] Full-width layout with all fields
- [ ] Tabs: Details, Comments, Activity, Linked Issues
- [ ] Sidebar: metadata, assignees, attachments
- [ ] Back button to board
- [ ] Previous/Next task navigation

---

## Phase 4 — Pro

### 17. Bulk Actions
- [ ] Multi-select tasks with checkbox
- [ ] Bulk move to column
- [ ] Bulk assign
- [ ] Bulk delete
- [ ] Bulk add label

### 18. Keyboard Shortcuts
- [ ] C: Create new task
- [ ] /: Focus search
- [ ] Esc: Close dialogs
- [ ] J/K: Navigate tasks
- [ ] E: Edit focused task
- [ ] Shortcut help modal (? key)

### 19. Dark Mode
- [ ] Theme toggle in settings/navbar
- [ ] CSS custom properties for theming
- [ ] Persist preference in localStorage
- [ ] System preference detection

### 20. Markdown Support
- [ ] Add markdown pipe/transform for descriptions
- [ ] Render markdown in task cards (preview)
- [ ] Markdown editor in task dialog
- [ ] Syntax highlighting for code blocks

### 21. Reporting / Analytics
- [ ] Burndown chart (sprint progress)
- [ ] Cumulative Flow Diagram
- [ ] Velocity chart (story points per sprint)
- [ ] Lead time / Cycle time metrics
- [ ] Personal stats dashboard
- [ ] Team performance overview

### 22. Board Templates
- [ ] Create predefined board templates:
  - [ ] Scrum Board
  - [ ] Kanban Board
  - [ ] Bug Tracker
  - [ ] Personal Tasks
- [ ] Template selector when creating new board
- [ ] Save current board as template

### 23. Audit Log (Admin)
- [ ] Track all user actions in admin panel
- [ ] Filter by user, action type, date range
- [ ] Export audit log to CSV

### 24. Automation Rules
- [ ] Rule builder UI
- [ ] Triggers: task created, status changed, assigned, due date passed
- [ ] Actions: send notification, move to column, add label, assign
- [ ] Per-board automation rules

### 25. i18n / Multi-language
- [ ] Extract all hardcoded strings to translation files
- [ ] Support Vietnamese (current) + English
- [ ] Language switcher in settings
- [ ] Date/time format localization

### 26. Guest / External Access
- [ ] Share board link with external users
- [ ] Read-only access for guests
- [ ] Request access flow
- [ ] Guest invitation email

### 27. Custom Fields
- [ ] Define custom fields per board (text, number, date, select, multi-select)
- [ ] Store in `customFields` map on Task
- [ ] Custom field renderer in task dialog
- [ ] Custom field display on task card

### 28. 2FA (Two-Factor Authentication)
- [ ] Enable 2FA in user settings
- [ ] TOTP setup flow
- [ ] QR code for authenticator app
- [ ] Backup codes generation

---

## Already Implemented

- [x] Email/password registration and login
- [x] Google OAuth login
- [x] User roles (admin/manager/member)
- [x] Board CRUD with color
- [x] Kanban board with 4 fixed columns
- [x] Drag-and-drop with CDK
- [x] WIP Limits (in progress: 5, review: 3)
- [x] Task permissions (reporter/assignee can drag)
- [x] Review column restrictions (only assignee)
- [x] Rich text editor (bold, italic, lists, links, images, video)
- [x] Review flow with rich text notes
- [x] Priority system (Critical/High/Medium/Low)
- [x] Task ID display
- [x] Reporter and assignee avatars
- [x] User management (admin: edit role, toggle active)
- [x] Relative time display
- [x] Material Design UI
- [x] Avatar system with initials and colors
- [x] Loading states
- [x] Snackbar notifications
- [x] Basic notification creation (Firestore)
- [x] Notification Bell UI with dropdown panel
