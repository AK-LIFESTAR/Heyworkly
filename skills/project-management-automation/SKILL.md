---
name: project-management-automation
description: Automate project management across Asana, ClickUp, Jira, Linear, Monday, Notion, Todoist, Trello, and Wrike via Composio
version: 1.0.0
author: HeyWorkly
category: saas-automation
tags: [project-management, asana, jira, linear, clickup, monday, notion, todoist, trello, wrike, tasks, issues, sprints]
operators: [mcp]
mcpServers: [composio-rube]
securityTier: 2
triggers: [manual]
successRate: 82%
---
# Project Management Automation via Composio

Automate task creation, sprint management, and project workflows across major PM platforms.

## Prerequisites
- Call `RUBE_SEARCH_TOOLS` with toolkit name (e.g., `jira`, `linear`, `asana`, `clickup`, `notion`)
- Active connection via `RUBE_MANAGE_CONNECTIONS`
- Verify connection is ACTIVE before operations

## Supported Platforms
- **Jira**: Issues, projects, boards, sprints, JQL queries
- **Linear**: Issues, projects, cycles, teams, workflows
- **Asana**: Tasks, projects, sections, assignments, workspaces
- **ClickUp**: Tasks, lists, spaces, goals, time tracking
- **Monday.com**: Boards, items, columns, groups, workspaces
- **Notion**: Pages, databases, blocks, comments, search
- **Todoist**: Tasks, projects, sections, labels, filters
- **Trello**: Boards, cards, lists, members, checklists
- **Wrike**: Tasks, folders, projects, comments, workflows

## Core Workflows

### 1. Create and Manage Tasks/Issues
1. `{PM}_LIST_PROJECTS` - Find target project
2. `{PM}_CREATE_ISSUE` / `{PM}_CREATE_TASK` - Create with title, description, assignee, priority
3. `{PM}_UPDATE_ISSUE` - Update status, assignee, labels
4. `{PM}_SEARCH_ISSUES` - Find issues by keyword, status, assignee

### 2. Sprint/Cycle Management (Jira, Linear)
1. `{PM}_LIST_SPRINTS` / `{PM}_LIST_CYCLES` - View current sprints
2. `{PM}_ADD_TO_SPRINT` - Add issues to sprint
3. `{PM}_GET_SPRINT_ISSUES` - List sprint backlog

### 3. Board Operations (Trello, Monday)
1. `{PM}_LIST_BOARDS` - View available boards
2. `{PM}_CREATE_CARD` / `{PM}_CREATE_ITEM` - Add new items
3. `{PM}_MOVE_CARD` - Move between lists/columns

## Pitfalls
- Pagination: Most endpoints max 100 per page, iterate until empty
- Jira JQL: Requires proper syntax for complex filters
- Linear: Uses GraphQL-style IDs, not sequential numbers

## Safety
- Never delete projects without explicit user confirmation
- Confirm before bulk operations affecting >5 items
