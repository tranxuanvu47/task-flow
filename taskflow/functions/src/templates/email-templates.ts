export const PRIORITY_COLORS: Record<string, string> = {
  Low: '#00875A',
  Medium: '#FFAB00',
  High: '#FF5630',
  Critical: '#BF2600',
};

export const COLUMN_LABELS: Record<string, string> = {
  todo: 'To Do',
  inprogress: 'In Progress',
  review: 'Review',
  done: 'Done',
};

export interface TaskEmailContext {
  taskId: string;
  taskTitle: string;
  taskDescription: string;
  priority: string;
  columnId: string;
  columnTitle: string;
  boardTitle: string;
  assigneeName: string;
  assigneeEmail: string;
  reporterName: string;
  reviewerName?: string;
  appUrl: string;
}

const baseStyle = `
  font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Oxygen, Ubuntu, sans-serif;
  max-width: 600px;
  margin: 0 auto;
  background: #f8f9fa;
`;

const cardStyle = `
  background: white;
  border-radius: 12px;
  padding: 24px;
  margin: 16px;
  box-shadow: 0 2px 8px rgba(0,0,0,0.08);
`;

const headerStyle = (color: string) => `
  text-align: center;
  padding: 20px;
  background: linear-gradient(135deg, ${color} 0%, ${color}dd 100%);
  border-radius: 12px 12px 0 0;
  color: white;
`;

const fieldStyle = `
  display: flex;
  justify-content: space-between;
  padding: 10px 0;
  border-bottom: 1px solid #eee;
  font-size: 14px;
`;

const labelStyle = `
  color: #6b7280;
  font-weight: 500;
`;

const valueStyle = `
  color: #111827;
  font-weight: 600;
`;

const priorityBadge = (priority: string) => {
  const color = PRIORITY_COLORS[priority] || '#6b7280';
  return `<span style="background:${color};color:white;padding:4px 12px;border-radius:20px;font-size:12px;font-weight:600;">${priority}</span>`;
};

const columnBadge = (column: string) => {
  const colors: Record<string, string> = {
    todo: '#0052CC',
    inprogress: '#FFAB00',
    review: '#6554C0',
    done: '#00875A',
  };
  const color = colors[column] || '#6b7280';
  const label = COLUMN_LABELS[column] || column;
  return `<span style="background:${color};color:white;padding:4px 12px;border-radius:20px;font-size:12px;font-weight:600;">${label}</span>`;
};

export function renderTaskCreatedEmail(ctx: TaskEmailContext): string {
  return `
<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Task Created</title>
</head>
<body style="${baseStyle}">
  <div style="${cardStyle}">
    <div style="${headerStyle('#0052CC')}">
      <h1 style="margin:0;font-size:20px;">New Task Created</h1>
      <p style="margin:8px 0 0;font-size:14px;opacity:0.9;">A new task has been assigned to you</p>
    </div>

    <div style="padding:20px;">
      <h2 style="margin:0 0 16px;font-size:18px;color:#111827;">${ctx.taskTitle}</h2>

      <div style="${fieldStyle}">
        <span style="${labelStyle}">Priority</span>
        <span>${priorityBadge(ctx.priority)}</span>
      </div>

      <div style="${fieldStyle}">
        <span style="${labelStyle}">Status</span>
        <span>${columnBadge(ctx.columnId)}</span>
      </div>

      <div style="${fieldStyle}">
        <span style="${labelStyle}">Board</span>
        <span style="${valueStyle}">${ctx.boardTitle}</span>
      </div>

      <div style="${fieldStyle}">
        <span style="${labelStyle}">Assigned by</span>
        <span style="${valueStyle}">${ctx.reporterName}</span>
      </div>

      ${ctx.taskDescription ? `
      <div style="margin-top:16px;padding:12px;background:#f9fafb;border-radius:8px;border-left:4px solid #0052CC;">
        <p style="margin:0;font-size:14px;color:#374151;white-space:pre-wrap;">${ctx.taskDescription}</p>
      </div>
      ` : ''}

      <div style="text-align:center;margin-top:24px;">
        <a href="${ctx.appUrl}/boards/${ctx.boardTitle}"
           style="display:inline-block;background:#0052CC;color:white;padding:12px 24px;border-radius:8px;text-decoration:none;font-weight:600;">
          View Task
        </a>
      </div>
    </div>
  </div>

  <p style="text-align:center;color:#9ca3af;font-size:12px;margin-top:16px;">
    This email was sent from TaskFlow. Do not reply to this email.
  </p>
</body>
</html>
  `.trim();
}

export function renderTaskMovedEmail(ctx: TaskEmailContext, oldColumn: string, newColumn: string): string {
  const oldLabel = COLUMN_LABELS[oldColumn] || oldColumn;
  const newLabel = COLUMN_LABELS[newColumn] || newColumn;

  return `
<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Task Status Changed</title>
</head>
<body style="${baseStyle}">
  <div style="${cardStyle}">
    <div style="${headerStyle('#FFAB00')}">
      <h1 style="margin:0;font-size:20px;">Task Status Changed</h1>
      <p style="margin:8px 0 0;font-size:14px;opacity:0.9;">${ctx.reporterName} moved task to a new status</p>
    </div>

    <div style="padding:20px;">
      <h2 style="margin:0 0 16px;font-size:18px;color:#111827;">${ctx.taskTitle}</h2>

      <div style="text-align:center;padding:16px;background:#f9fafb;border-radius:8px;margin-bottom:16px;">
        <div style="display:flex;align-items:center;justify-content:center;gap:12px;">
          <span style="background:#6b7280;color:white;padding:6px 14px;border-radius:20px;font-size:13px;font-weight:600;">${oldLabel}</span>
          <span style="font-size:20px;color:#6b7280;">&#8594;</span>
          <span style="background:${PRIORITY_COLORS[ctx.priority] || '#6b7280'};color:white;padding:6px 14px;border-radius:20px;font-size:13px;font-weight:600;">${newLabel}</span>
        </div>
      </div>

      <div style="${fieldStyle}">
        <span style="${labelStyle}">Priority</span>
        <span>${priorityBadge(ctx.priority)}</span>
      </div>

      <div style="${fieldStyle}">
        <span style="${labelStyle}">Board</span>
        <span style="${valueStyle}">${ctx.boardTitle}</span>
      </div>

      ${ctx.taskDescription ? `
      <div style="margin-top:16px;padding:12px;background:#f9fafb;border-radius:8px;border-left:4px solid #FFAB00;">
        <p style="margin:0;font-size:14px;color:#374151;white-space:pre-wrap;">${ctx.taskDescription}</p>
      </div>
      ` : ''}

      <div style="text-align:center;margin-top:24px;">
        <a href="${ctx.appUrl}/boards/${ctx.boardTitle}"
           style="display:inline-block;background:#FFAB00;color:white;padding:12px 24px;border-radius:8px;text-decoration:none;font-weight:600;">
          View Task
        </a>
      </div>
    </div>
  </div>

  <p style="text-align:center;color:#9ca3af;font-size:12px;margin-top:16px;">
    This email was sent from TaskFlow. Do not reply to this email.
  </p>
</body>
</html>
  `.trim();
}

export function renderTaskAssignedEmail(ctx: TaskEmailContext): string {
  return `
<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Task Assigned</title>
</head>
<body style="${baseStyle}">
  <div style="${cardStyle}">
    <div style="${headerStyle('#6554C0')}">
      <h1 style="margin:0;font-size:20px;">Task Assigned to You</h1>
      <p style="margin:8px 0 0;font-size:14px;opacity:0.9;">${ctx.reporterName} assigned you a new task</p>
    </div>

    <div style="padding:20px;">
      <h2 style="margin:0 0 16px;font-size:18px;color:#111827;">${ctx.taskTitle}</h2>

      <div style="${fieldStyle}">
        <span style="${labelStyle}">Priority</span>
        <span>${priorityBadge(ctx.priority)}</span>
      </div>

      <div style="${fieldStyle}">
        <span style="${labelStyle}">Status</span>
        <span>${columnBadge(ctx.columnId)}</span>
      </div>

      <div style="${fieldStyle}">
        <span style="${labelStyle}">Board</span>
        <span style="${valueStyle}">${ctx.boardTitle}</span>
      </div>

      <div style="${fieldStyle}">
        <span style="${labelStyle}">Assigned by</span>
        <span style="${valueStyle}">${ctx.reporterName}</span>
      </div>

      ${ctx.taskDescription ? `
      <div style="margin-top:16px;padding:12px;background:#f9fafb;border-radius:8px;border-left:4px solid #6554C0;">
        <p style="margin:0;font-size:14px;color:#374151;white-space:pre-wrap;">${ctx.taskDescription}</p>
      </div>
      ` : ''}

      <div style="text-align:center;margin-top:24px;">
        <a href="${ctx.appUrl}/boards/${ctx.boardTitle}"
           style="display:inline-block;background:#6554C0;color:white;padding:12px 24px;border-radius:8px;text-decoration:none;font-weight:600;">
          View Task
        </a>
      </div>
    </div>
  </div>

  <p style="text-align:center;color:#9ca3af;font-size:12px;margin-top:16px;">
    This email was sent from TaskFlow. Do not reply to this email.
  </p>
</body>
</html>
  `.trim();
}

export function renderReviewRequestEmail(ctx: TaskEmailContext): string {
  return `
<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Review Request</title>
</head>
<body style="${baseStyle}">
  <div style="${cardStyle}">
    <div style="${headerStyle('#6554C0')}">
      <h1 style="margin:0;font-size:20px;">Review Requested</h1>
      <p style="margin:8px 0 0;font-size:14px;opacity:0.9;">${ctx.reporterName} is requesting your review</p>
    </div>

    <div style="padding:20px;">
      <h2 style="margin:0 0 16px;font-size:18px;color:#111827;">${ctx.taskTitle}</h2>

      <div style="${fieldStyle}">
        <span style="${labelStyle}">Priority</span>
        <span>${priorityBadge(ctx.priority)}</span>
      </div>

      <div style="${fieldStyle}">
        <span style="${labelStyle}">Board</span>
        <span style="${valueStyle}">${ctx.boardTitle}</span>
      </div>

      <div style="${fieldStyle}">
        <span style="${labelStyle}">Assignee</span>
        <span style="${valueStyle}">${ctx.assigneeName}</span>
      </div>

      <div style="${fieldStyle}">
        <span style="${labelStyle}">Requested by</span>
        <span style="${valueStyle}">${ctx.reporterName}</span>
      </div>

      ${ctx.taskDescription ? `
      <div style="margin-top:16px;padding:12px;background:#f9fafb;border-radius:8px;border-left:4px solid #6554C0;">
        <p style="margin:0;font-size:14px;color:#374151;white-space:pre-wrap;">${ctx.taskDescription}</p>
      </div>
      ` : ''}

      <div style="text-align:center;margin-top:24px;">
        <a href="${ctx.appUrl}/boards/${ctx.boardTitle}"
           style="display:inline-block;background:#6554C0;color:white;padding:12px 24px;border-radius:8px;text-decoration:none;font-weight:600;">
          Review Task
        </a>
      </div>
    </div>
  </div>

  <p style="text-align:center;color:#9ca3af;font-size:12px;margin-top:16px;">
    This email was sent from TaskFlow. Do not reply to this email.
  </p>
</body>
</html>
  `.trim();
}

export function renderDueDateReminderEmail(ctx: TaskEmailContext): string {
  return `
<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Due Date Reminder</title>
</head>
<body style="${baseStyle}">
  <div style="${cardStyle}">
    <div style="${headerStyle('#FF5630')}">
      <h1 style="margin:0;font-size:20px;">Due Tomorrow</h1>
      <p style="margin:8px 0 0;font-size:14px;opacity:0.9;">Your task is due tomorrow!</p>
    </div>

    <div style="padding:20px;">
      <h2 style="margin:0 0 16px;font-size:18px;color:#111827;">${ctx.taskTitle}</h2>

      <div style="padding:16px;background:#fff8e6;border-radius:8px;border-left:4px solid #FFAB00;margin-bottom:16px;">
        <p style="margin:0;font-size:14px;color:#172b4d;">
          <strong>This task is due tomorrow!</strong>
        </p>
      </div>

      <div style="${fieldStyle}">
        <span style="${labelStyle}">Priority</span>
        <span>${priorityBadge(ctx.priority)}</span>
      </div>

      <div style="${fieldStyle}">
        <span style="${labelStyle}">Status</span>
        <span>${columnBadge(ctx.columnId)}</span>
      </div>

      <div style="${fieldStyle}">
        <span style="${labelStyle}">Board</span>
        <span style="${valueStyle}">${ctx.boardTitle}</span>
      </div>

      ${ctx.taskDescription ? `
      <div style="margin-top:16px;padding:12px;background:#f9fafb;border-radius:8px;border-left:4px solid #FF5630;">
        <p style="margin:0;font-size:14px;color:#374151;white-space:pre-wrap;">${ctx.taskDescription}</p>
      </div>
      ` : ''}

      <div style="text-align:center;margin-top:24px;">
        <a href="${ctx.appUrl}/boards/${ctx.boardTitle}"
           style="display:inline-block;background:#FF5630;color:white;padding:12px 24px;border-radius:8px;text-decoration:none;font-weight:600;">
          View Task
        </a>
      </div>
    </div>
  </div>

  <p style="text-align:center;color:#9ca3af;font-size:12px;margin-top:16px;">
    This email was sent from TaskFlow. Do not reply to this email.
  </p>
</body>
</html>
  `.trim();
}

export function renderMentionEmail(ctx: TaskEmailContext, authorName: string, commentContent: string): string {
  const truncatedContent = commentContent.length > 200 ? commentContent.substring(0, 200) + '...' : commentContent;
  return `
<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Mentioned in Comment</title>
</head>
<body style="${baseStyle}">
  <div style="${cardStyle}">
    <div style="${headerStyle('#0052CC')}">
      <h1 style="margin:0;font-size:20px;">You were mentioned</h1>
      <p style="margin:8px 0 0;font-size:14px;opacity:0.9;">${authorName} mentioned you in a comment</p>
    </div>

    <div style="padding:20px;">
      <h2 style="margin:0 0 16px;font-size:18px;color:#111827;">${ctx.taskTitle}</h2>

      <div style="padding:12px;background:#f9fafb;border-radius:8px;margin-bottom:16px;">
        <p style="margin:0;font-size:13px;color:#5e6c84;">
          <strong>${authorName}</strong> wrote:
        </p>
        <p style="margin:8px 0 0;font-size:14px;color:#172b4d;white-space:pre-wrap;">
          ${truncatedContent}
        </p>
      </div>

      <div style="${fieldStyle}">
        <span style="${labelStyle}">Board</span>
        <span style="${valueStyle}">${ctx.boardTitle}</span>
      </div>

      <div style="text-align:center;margin-top:24px;">
        <a href="${ctx.appUrl}/boards/${ctx.boardTitle}"
           style="display:inline-block;background:#0052CC;color:white;padding:12px 24px;border-radius:8px;text-decoration:none;font-weight:600;">
          View Comment
        </a>
      </div>
    </div>
  </div>

  <p style="text-align:center;color:#9ca3af;font-size:12px;margin-top:16px;">
    This email was sent from TaskFlow. Do not reply to this email.
  </p>
</body>
</html>
  `.trim();
}
