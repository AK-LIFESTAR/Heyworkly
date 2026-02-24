---
name: email-automation
description: Automate email operations across Gmail, Outlook, Postmark, and SendGrid via Composio
version: 1.0.0
author: HeyWorkly
category: saas-automation
tags: [email, gmail, outlook, sendgrid, postmark, send, inbox, drafts, labels]
operators: [mcp]
mcpServers: [composio-rube]
securityTier: 2
triggers: [manual, schedule]
successRate: 85%
---
# Email Automation via Composio

Automate email operations including sending, searching, labeling, drafts, and template management.

## Prerequisites
- Call `RUBE_SEARCH_TOOLS` with toolkit (e.g., `gmail`, `outlook`, `sendgrid`)
- Active connection via `RUBE_MANAGE_CONNECTIONS`

## Supported Platforms
- **Gmail**: Send/reply, search, labels, drafts, attachments
- **Outlook**: Emails, folders, contacts, calendar integration
- **Postmark**: Transactional emails, templates, delivery stats
- **SendGrid**: Emails, templates, contacts, lists, campaign stats

## Core Workflows

### 1. Send/Reply to Email
1. `{EMAIL}_SEARCH_EMAILS` - Find relevant threads (optional)
2. `{EMAIL}_CREATE_DRAFT` - Draft the email
3. `{EMAIL}_SEND_EMAIL` - Send after user approval

### 2. Search and Organize
1. `{EMAIL}_SEARCH_EMAILS` - Search by from, subject, date, labels
2. `{EMAIL}_GET_EMAIL` - Read full email content
3. `{EMAIL}_ADD_LABEL` / `{EMAIL}_MOVE_TO_FOLDER` - Organize

### 3. Bulk Operations (SendGrid, Postmark)
1. `{EMAIL}_LIST_TEMPLATES` - View email templates
2. `{EMAIL}_SEND_TEMPLATE` - Send using template with variables
3. `{EMAIL}_GET_STATS` - View delivery statistics

## Safety
- NEVER send emails without showing draft to user first
- NEVER auto-reply to emails without explicit approval
- Only create drafts by default; require explicit "send" confirmation
- Never expose email content in logs or reflexion memory
