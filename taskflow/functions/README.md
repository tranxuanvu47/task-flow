# Firebase Cloud Functions - SMTP Email Notifications

## Overview

This folder contains Firebase Cloud Functions that automatically send email notifications when task events occur in TaskFlow:

- **Task Created**: Email sent to the assignee when a new task is assigned
- **Task Moved**: Email sent to assignee + reporter when task moves between columns (To Do / In Progress / Review / Done)
- **Task Assigned**: Email sent to the new assignee when task ownership changes
- **Review Requested**: Email sent to the reviewer when task is moved to the Review column

## Setup

### 1. Install dependencies

```bash
cd functions
npm install
```

### 2. Configure SMTP credentials

Option A - Using `.runtimeconfig.json` (for local testing with Firebase CLI):

```bash
firebase functions:config:set \
  smtp.host="smtp.gmail.com" \
  smtp.port="587" \
  smtp.secure="false" \
  smtp.user="your-email@gmail.com" \
  smtp.pass="your-app-password" \
  smtp.from="TaskFlow <your-email@gmail.com>" \
  app.url="https://task-assignment-1fd0c.firebaseapp.com"
```

Option B - Using `.env` file (copy from `.env.example`):

```bash
cp .env.example .env
# Edit .env with your SMTP credentials
firebase functions:config:get > .runtimeconfig.json
```

### 3. Recommended: Use Gmail App Password

If using Gmail, enable 2-Factor Authentication and generate an App Password:
1. Go to Google Account > Security
2. Enable 2-Step Verification
3. Go to App passwords
4. Generate a new app password for "Mail"
5. Use that password as `SMTP_PASS`

### 4. Alternative SMTP providers

**SendGrid**:
```
SMTP_HOST=smtp.sendgrid.net
SMTP_PORT=587
SMTP_SECURE=false
SMTP_USER=apikey
SMTP_PASS=your-sendgrid-api-key
SMTP_FROM=TaskFlow <your@email.com>
```

**Mailgun**:
```
SMTP_HOST=smtp.mailgun.org
SMTP_PORT=587
SMTP_SECURE=false
SMTP_USER=postmaster@your-domain.mailgun.org
SMTP_PASS=your-mailgun-smtp-password
SMTP_FROM=TaskFlow <postmaster@your-domain.mailgun.org>
```

**Outlook/Office 365**:
```
SMTP_HOST=smtp.office365.com
SMTP_PORT=587
SMTP_SECURE=false
SMTP_USER=your-email@company.com
SMTP_PASS=your-password
SMTP_FROM=TaskFlow <your-email@company.com>
```

## Deploy

```bash
firebase deploy --only functions
```

## Local Testing

```bash
firebase emulators:start --only functions
```

## Monitor Logs

```bash
firebase functions:log
```

## Email Flow Summary

| Event | Recipient(s) | Template |
|-------|-------------|----------|
| Task created with assignee | Assignee | Task Created |
| Task moved to new column | Assignee + Reporter | Task Moved |
| Task assigned to new person | New Assignee | Task Assigned |
| Task moved to Review | Reviewer (reviewerId) | Review Request |

## Firestore Data Requirements

The Cloud Functions read from these Firestore collections:
- `users/{uid}` - Must have `email` and `displayName` fields
- `boards/{boardId}` - Must have `title` field
- `tasks/{taskId}` - Must have the standard Task interface fields
