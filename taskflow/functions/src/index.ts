import * as admin from 'firebase-admin';
import * as functions from 'firebase-functions';
import { onDocumentCreated, onDocumentUpdated, onDocumentDeleted } from 'firebase-functions/v2/firestore';
import { onSchedule } from 'firebase-functions/v2/scheduler';
import { sendEmail } from './services/email.service';
import {
  renderTaskCreatedEmail,
  renderTaskMovedEmail,
  renderTaskAssignedEmail,
  renderReviewRequestEmail,
  renderDueDateReminderEmail,
  renderMentionEmail,
  TaskEmailContext,
} from './templates/email-templates';

admin.initializeApp();

const db = admin.firestore();

const APP_URL = process.env.APP_URL || 'https://task-assignment-1fd0c.firebaseapp.com';

interface UserProfile {
  email: string;
  displayName: string;
  notifyOnAssignment: boolean;
  notifyOnReview: boolean;
  notifyOnDueDate: boolean;
  notifyOnMention: boolean;
}

interface TaskData {
  boardId: string;
  columnId: string;
  title: string;
  description?: string;
  priority: string;
  assigneeId?: string;
  reporterId: string;
  reviewerId?: string;
  order: number;
  dueDate?: admin.firestore.Timestamp | null;
  createdAt: admin.firestore.Timestamp | null;
  updatedAt: admin.firestore.Timestamp | null;
}

async function getUserProfile(userId: string): Promise<UserProfile | null> {
  const userDoc = await db.collection('users').doc(userId).get();
  if (!userDoc.exists) return null;
  const data = userDoc.data()!;
  return {
    email: data.email,
    displayName: data.displayName || 'Unknown',
    notifyOnAssignment: data.notifyOnAssignment ?? true,
    notifyOnReview: data.notifyOnReview ?? true,
    notifyOnDueDate: data.notifyOnDueDate ?? true,
    notifyOnMention: data.notifyOnMention ?? true,
  };
}

async function getUserEmail(userId: string): Promise<{ email: string; displayName: string } | null> {
  const profile = await getUserProfile(userId);
  if (!profile) return null;
  return { email: profile.email, displayName: profile.displayName };
}

async function getBoardTitle(boardId: string): Promise<string> {
  const boardDoc = await db.collection('boards').doc(boardId).get();
  if (!boardDoc.exists) return 'Unknown Board';
  return boardDoc.data()!.title || 'Unknown Board';
}

async function buildEmailContext(
  taskId: string,
  taskData: TaskData,
  changeColumnId?: string
): Promise<TaskEmailContext | null> {
  const assigneeEmail = taskData.assigneeId
    ? await getUserEmail(taskData.assigneeId)
    : null;
  const reporter = await getUserEmail(taskData.reporterId);
  const reviewer = taskData.reviewerId ? await getUserEmail(taskData.reviewerId) : undefined;
  const boardTitle = await getBoardTitle(taskData.boardId);

  const columnLabels: Record<string, string> = {
    todo: 'To Do',
    inprogress: 'In Progress',
    review: 'Review',
    done: 'Done',
  };

  return {
    taskId,
    taskTitle: taskData.title || 'Untitled Task',
    taskDescription: taskData.description || '',
    priority: taskData.priority || 'Medium',
    columnId: changeColumnId || taskData.columnId,
    columnTitle: columnLabels[changeColumnId || taskData.columnId] || taskData.columnId,
    boardTitle,
    assigneeName: assigneeEmail?.displayName || 'Unassigned',
    assigneeEmail: assigneeEmail?.email || '',
    reporterName: reporter?.displayName || 'Unknown',
    reviewerName: reviewer?.displayName,
    appUrl: APP_URL,
  };
}

export const onTaskCreated = onDocumentCreated(
  'tasks/{taskId}',
  async (event) => {
    const taskId = event.params.taskId;
    const snap = event.data;
    if (!snap) return;
    const taskData = snap.data() as TaskData;

    functions.logger.info(`Task created: ${taskId}`);

    if (!taskData.assigneeId) {
      functions.logger.info('No assignee, skipping email');
      return;
    }

    const assignee = await getUserEmail(taskData.assigneeId);
    if (!assignee) {
      functions.logger.warn(`Assignee not found: ${taskData.assigneeId}`);
      return;
    }

    const ctx = await buildEmailContext(taskId, taskData);
    if (!ctx) return;

    const html = renderTaskCreatedEmail(ctx);

    try {
      await sendEmail({
        to: assignee.email,
        subject: `[TaskFlow] New task assigned: ${taskData.title}`,
        html,
      });
      functions.logger.info(`Email sent to ${assignee.email} for task ${taskId}`);
    } catch (error) {
      functions.logger.error('Failed to send email:', error);
    }
  }
);

export const onTaskUpdated = onDocumentUpdated(
  'tasks/{taskId}',
  async (event) => {
    const taskId = event.params.taskId;
    if (!event.data) return;
    const beforeSnap = event.data.before;
    const afterSnap = event.data.after;
    if (!beforeSnap || !afterSnap) return;
    const beforeData = beforeSnap.data() as TaskData;
    const afterData = afterSnap.data() as TaskData;

    functions.logger.info(`Task updated: ${taskId}`);

    // Column changed (task moved between todo/inprogress/review/done)
    if (beforeData.columnId !== afterData.columnId) {
      functions.logger.info(`Column changed: ${beforeData.columnId} -> ${afterData.columnId}`);

      if (afterData.assigneeId) {
        const assignee = await getUserEmail(afterData.assigneeId);
        if (assignee) {
          const ctx = await buildEmailContext(taskId, afterData, afterData.columnId);
          if (ctx) {
            const html = renderTaskMovedEmail(ctx, beforeData.columnId, afterData.columnId);
            try {
              await sendEmail({
                to: assignee.email,
                subject: `[TaskFlow] Task moved to "${ctx.columnTitle}": ${afterData.title}`,
                html,
              });
              functions.logger.info(`Column change email sent to ${assignee.email}`);
            } catch (error) {
              functions.logger.error('Failed to send column change email:', error);
            }
          }
        }
      }

      const reporter = await getUserEmail(afterData.reporterId);
      const assigneeEmail = afterData.assigneeId ? await getUserEmail(afterData.assigneeId) : null;
      if (reporter && reporter.email !== assigneeEmail?.email) {
        const ctx = await buildEmailContext(taskId, afterData, afterData.columnId);
        if (ctx) {
          const html = renderTaskMovedEmail(ctx, beforeData.columnId, afterData.columnId);
          try {
            await sendEmail({
              to: reporter.email,
              subject: `[TaskFlow] Task "${afterData.title}" moved to "${ctx.columnTitle}"`,
              html,
            });
          } catch (error) {
            functions.logger.error('Failed to send column change email to reporter:', error);
          }
        }
      }
    }

    // Assignee changed
    if (beforeData.assigneeId !== afterData.assigneeId && afterData.assigneeId) {
      functions.logger.info(`Assignee changed: ${beforeData.assigneeId} -> ${afterData.assigneeId}`);

      const newAssignee = await getUserEmail(afterData.assigneeId);
      if (newAssignee) {
        const ctx = await buildEmailContext(taskId, afterData);
        if (ctx) {
          const html = renderTaskAssignedEmail(ctx);
          try {
            await sendEmail({
              to: newAssignee.email,
              subject: `[TaskFlow] Task assigned to you: ${afterData.title}`,
              html,
            });
            functions.logger.info(`Assignee change email sent to ${newAssignee.email}`);
          } catch (error) {
            functions.logger.error('Failed to send assignee email:', error);
          }
        }
      }
    }

    // Reviewer requested (column moved to 'review')
    if (beforeData.columnId !== 'review' && afterData.columnId === 'review' && afterData.reviewerId) {
      functions.logger.info(`Review requested for task ${taskId}`);

      const reviewer = await getUserEmail(afterData.reviewerId);
      if (reviewer) {
        const ctx = await buildEmailContext(taskId, afterData);
        if (ctx) {
          const html = renderReviewRequestEmail(ctx);
          try {
            await sendEmail({
              to: reviewer.email,
              subject: `[TaskFlow] Review requested: ${afterData.title}`,
              html,
            });
            functions.logger.info(`Review request email sent to ${reviewer.email}`);
          } catch (error) {
            functions.logger.error('Failed to send review request email:', error);
          }
        }
      }
    }
  }
);

export const onTaskDeleted = onDocumentDeleted(
  'tasks/{taskId}',
  async (event) => {
    const taskId = event.params.taskId;
    const snap = event.data;
    if (!snap) return;
    const taskData = snap.data() as TaskData;
    functions.logger.info(`Task deleted: ${taskId} - ${taskData.title}`);
  }
);

// ============ SCHEDULED: Due Date Reminder (1 day before) ============
export const sendDueDateReminders = onSchedule(
  { schedule: 'every 24 hours', timeZone: 'Asia/Ho_Chi_Minh' },
  async () => {
    functions.logger.info('Running due date reminder check');

    const tomorrow = new Date();
    tomorrow.setDate(tomorrow.getDate() + 1);
    tomorrow.setHours(0, 0, 0, 0);

    const dayAfterTomorrow = new Date(tomorrow);
    dayAfterTomorrow.setDate(dayAfterTomorrow.getDate() + 1);

    const tasksRef = db.collection('tasks');
    const snapshot = await tasksRef
      .where('dueDate', '>=', admin.firestore.Timestamp.fromDate(tomorrow))
      .where('dueDate', '<', admin.firestore.Timestamp.fromDate(dayAfterTomorrow))
      .where('columnId', '!=', 'done')
      .get();

    if (snapshot.empty) {
      functions.logger.info('No tasks due tomorrow');
      return;
    }

    const emailPromises: Promise<void>[] = [];

    for (const taskDoc of snapshot.docs) {
      const taskData = taskDoc.data() as TaskData;

      if (taskData.assigneeId) {
        const assignee = await getUserProfile(taskData.assigneeId);
        if (assignee && assignee.notifyOnDueDate) {
          const ctx = await buildEmailContext(taskDoc.id, taskData);
          if (ctx) {
            const html = renderDueDateReminderEmail(ctx);
            emailPromises.push(
              sendEmail({
                to: assignee.email,
                subject: `[TaskFlow] Reminder: Task due tomorrow - ${taskData.title}`,
                html,
              }).then(() => {
                functions.logger.info(`Due date reminder sent to ${assignee.email} for task ${taskDoc.id}`);
              }).catch((error) => {
                functions.logger.error(`Failed to send due date reminder:`, error);
              })
            );
          }
        }
      }
    }

    await Promise.all(emailPromises);
    functions.logger.info(`Processed ${snapshot.size} tasks for due date reminders`);
  }
);

// ============ COMMENTS: @Mention Notifications ============
export const onCommentCreated = onDocumentCreated(
  'comments/{commentId}',
  async (event) => {
    const commentId = event.params.commentId;
    const snap = event.data;
    if (!snap) return;

    const commentData = snap.data();
    const content: string = commentData.content || '';
    const authorId: string = commentData.authorId;
    const taskId: string = commentData.taskId;

    // Find all @mentions in the comment content
    const mentionRegex = /@(\w+)/g;
    const mentions: string[] = [];
    let match;
    while ((match = mentionRegex.exec(content)) !== null) {
      mentions.push(match[1]);
    }

    if (mentions.length === 0) return;

    // Get the task to find board and other info
    const taskDoc = await db.collection('tasks').doc(taskId).get();
    if (!taskDoc.exists) return;
    const taskData = taskDoc.data() as TaskData;

    // Find users by display name (case-insensitive)
    const usersRef = db.collection('users');
    const mentionedUsers: string[] = [];

    for (const mentionName of mentions) {
      const usersSnapshot = await usersRef
        .where('displayName', '>=', mentionName)
        .where('displayName', '<=', mentionName + '\uf8ff')
        .get();

      for (const userDoc of usersSnapshot.docs) {
        if (userDoc.id !== authorId && !mentionedUsers.includes(userDoc.id)) {
          mentionedUsers.push(userDoc.id);
        }
      }
    }

    if (mentionedUsers.length === 0) return;

    // Get author info
    const author = await getUserProfile(authorId);
    if (!author) return;

    // Send emails to mentioned users
    const emailPromises: Promise<void>[] = [];

    for (const mentionedUserId of mentionedUsers) {
      const mentionedUser = await getUserProfile(mentionedUserId);
      if (!mentionedUser || !mentionedUser.notifyOnMention) continue;

      const ctx = await buildEmailContext(taskId, taskData);
      if (ctx) {
        const html = renderMentionEmail(ctx, author.displayName, content);
        emailPromises.push(
          sendEmail({
            to: mentionedUser.email,
            subject: `[TaskFlow] ${author.displayName} mentioned you in "${taskData.title}"`,
            html,
          }).then(() => {
            functions.logger.info(`Mention email sent to ${mentionedUser.email}`);
          }).catch((error) => {
            functions.logger.error(`Failed to send mention email:`, error);
          })
        );
      }
    }

    await Promise.all(emailPromises);
    functions.logger.info(`Sent ${emailPromises.length} mention notifications for comment ${commentId}`);
  }
);
