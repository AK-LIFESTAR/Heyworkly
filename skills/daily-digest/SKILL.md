---
name: daily-digest
description: Generate a morning briefing with emails, calendar, tasks, and news
version: 1.0.0
author: HeyWorkly
category: productivity
tags: [digest, morning, briefing, productivity, summary]
operators: [mcp, browser]
mcpServers: [gmail, google-calendar]
securityTier: 1
triggers: [manual, schedule]
successRate: 78%
---
# Daily Digest

## Overview
Generate a personalized morning briefing combining email highlights, calendar events, pending tasks, and relevant news.

## Instructions
1. **Email Summary** (via Gmail MCP):
   - Fetch unread emails from last {{hours}} hours
   - Identify top 5 most important emails
   - Generate one-line summary for each
   - Note any requiring immediate response

2. **Calendar Overview** (via Google Calendar MCP):
   - Fetch today's events and meetings
   - Include: time, title, attendees, location/link
   - Highlight conflicts or back-to-back meetings
   - Note preparation needed for important meetings

3. **Task Summary**:
   - List pending tasks from {{taskSource}} if available
   - Prioritize by due date and importance
   - Suggest top 3 priorities for today

4. **Weather & Context**:
   - Note current date, day of week
   - Include any relevant reminders

5. **Compile Digest**:
   - Format as a clean, scannable briefing
   - Lead with most urgent items
   - Include estimated time for each action item
   - Save to {{outputPath}} and display in chat

## Parameters
- **hours**: Hours to look back for emails (default: 12)
- **taskSource**: Task management source (default: none)
- **outputPath**: Where to save digest (default: display only)
- **includeWeather**: Include weather info (default: false)

## Safety
- Read-only operations only
- Never modify emails or calendar events
- Only summarize, never take action without explicit request
