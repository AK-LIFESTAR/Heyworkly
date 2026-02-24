---
name: hr-meetings-automation
description: Automate HR and meetings across BambooHR, Zoom, and Make via Composio
version: 1.0.0
author: HeyWorkly
category: saas-automation
tags: [hr, meetings, bamboohr, zoom, make, integromat, employees, video-conferencing, automation]
operators: [mcp]
mcpServers: [composio-rube]
securityTier: 2
triggers: [manual]
successRate: 80%
---
# HR & Meetings Automation via Composio

Automate HR operations, video conferencing, and workflow automation platforms.

## Prerequisites
- Call `RUBE_SEARCH_TOOLS` with toolkit (e.g., `bamboohr`, `zoom`, `make`)
- Active connection via `RUBE_MANAGE_CONNECTIONS`

## Supported Platforms
- **BambooHR**: Employees, time off, reports, directory management
- **Zoom**: Meetings, recordings, participants, webinars, reports
- **Make (Integromat)**: Scenarios, connections, execution management

## Core Workflows

### 1. HR Operations (BambooHR)
1. `BAMBOOHR_LIST_EMPLOYEES` - View employee directory
2. `BAMBOOHR_GET_EMPLOYEE` - Get employee details
3. `BAMBOOHR_LIST_TIME_OFF_REQUESTS` - View PTO requests
4. `BAMBOOHR_GET_REPORTS` - Generate HR reports

### 2. Meeting Management (Zoom)
1. `ZOOM_LIST_MEETINGS` - View scheduled meetings
2. `ZOOM_CREATE_MEETING` - Schedule new meeting with topic, time, duration
3. `ZOOM_GET_MEETING` - Get meeting details and join link
4. `ZOOM_LIST_RECORDINGS` - View meeting recordings
5. `ZOOM_GET_MEETING_PARTICIPANTS` - View attendance

### 3. Automation Workflows (Make)
1. `MAKE_LIST_SCENARIOS` - View automation scenarios
2. `MAKE_RUN_SCENARIO` - Trigger a scenario execution
3. `MAKE_GET_SCENARIO_STATUS` - Check execution status

## Safety
- Handle employee PII with extreme care
- Confirm before scheduling meetings that invite others
- Require confirmation before running Make scenarios
