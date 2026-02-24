---
name: calendar-automation
description: Automate scheduling across Google Calendar, Outlook Calendar, Calendly, and Cal.com via Composio
version: 1.0.0
author: HeyWorkly
category: saas-automation
tags: [calendar, google-calendar, outlook-calendar, calendly, cal-com, scheduling, events, meetings, availability]
operators: [mcp]
mcpServers: [composio-rube]
securityTier: 2
triggers: [manual, schedule]
successRate: 83%
---
# Calendar & Scheduling Automation via Composio

Automate event creation, scheduling, and availability management.

## Prerequisites
- Call `RUBE_SEARCH_TOOLS` with toolkit (e.g., `googlecalendar`, `outlookcalendar`, `calendly`, `calcom`)
- Active connection via `RUBE_MANAGE_CONNECTIONS`

## Supported Platforms
- **Google Calendar**: Events, attendees, free/busy, recurring schedules
- **Outlook Calendar**: Events, attendees, reminders, recurring schedules
- **Calendly**: Events, invitees, event types, scheduling links, availability
- **Cal.com**: Event types, bookings, availability, scheduling

## Core Workflows

### 1. Create/Manage Events
1. `{CAL}_LIST_EVENTS` - View upcoming events for a date range
2. `{CAL}_CREATE_EVENT` - Create with title, time, attendees, location
3. `{CAL}_UPDATE_EVENT` - Modify time, attendees, or details
4. `{CAL}_DELETE_EVENT` - Cancel event (with confirmation)

### 2. Check Availability
1. `{CAL}_GET_FREE_BUSY` - Check availability for time range
2. `{CAL}_LIST_CALENDARS` - View available calendars
3. `{CAL}_FIND_AVAILABLE_SLOTS` - Find open meeting slots

## Safety
- Always confirm before creating events that invite other people
- Show event details before creation for review
- Never delete recurring events without understanding impact
