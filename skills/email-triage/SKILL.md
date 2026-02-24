---
name: email-triage
description: Categorize unread emails and draft replies for urgent ones
version: 1.0.0
author: HeyWorkly
category: email
tags: [email, triage, productivity, communication]
operators: [mcp]
mcpServers: [gmail]
securityTier: 1
triggers: [manual, schedule]
successRate: 82%
---
# Email Triage

## Overview
Scan unread emails, categorize them by priority, and draft replies for urgent messages.

## Instructions
1. Fetch the latest {{maxEmails}} unread emails from inbox
2. For each email, analyze the subject and body to determine category:
   - **urgent**: Time-sensitive requests from known contacts, deadlines within 24h
   - **action-needed**: Requires a response but not time-critical
   - **fyi**: Newsletters, updates, CC'd threads - no response needed
   - **spam**: Promotional, unsolicited, or suspicious emails
3. Apply labels/tags matching the category
4. For each **urgent** email:
   - Draft a professional, context-appropriate reply
   - Save as draft (do NOT send automatically)
   - Flag for user review
5. Generate summary report:
   - Total emails processed
   - Count per category
   - List of urgent emails with draft status

## Parameters
- **maxEmails**: Maximum emails to process (default: 20)
- **autoLabel**: Automatically apply category labels (default: true)
- **draftReplies**: Draft replies for urgent emails (default: true)

## Safety
- NEVER send emails automatically - only draft
- NEVER delete emails - only categorize
- Flag uncertain categorizations for human review
