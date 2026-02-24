---
name: code-devops-automation
description: Automate DevOps across GitHub, GitLab, Bitbucket, CircleCI, Sentry, Vercel, Render, Datadog, PagerDuty, and Supabase via Composio
version: 1.0.0
author: HeyWorkly
category: saas-automation
tags: [devops, github, gitlab, bitbucket, circleci, sentry, vercel, render, datadog, pagerduty, supabase, ci-cd, deployment]
operators: [mcp]
mcpServers: [composio-rube]
securityTier: 2
triggers: [manual]
successRate: 82%
---
# Code & DevOps Automation via Composio

Automate repository management, CI/CD, deployment, monitoring, and incident response.

## Prerequisites
- Call `RUBE_SEARCH_TOOLS` with toolkit (e.g., `github`, `gitlab`, `vercel`, `sentry`)
- Active connection via `RUBE_MANAGE_CONNECTIONS`

## Supported Platforms
- **GitHub/GitLab/Bitbucket**: Repos, issues, PRs/MRs, branches, actions
- **CircleCI**: Pipelines, workflows, jobs, configuration
- **Sentry**: Issues, events, projects, releases, alerts
- **Vercel**: Deployments, projects, domains, env variables, logs
- **Render**: Services, deploys, project management
- **Datadog**: Monitors, dashboards, metrics, incidents, alerts
- **PagerDuty**: Incidents, services, schedules, escalation policies
- **Supabase**: SQL queries, table schemas, edge functions, storage

## Core Workflows

### 1. Issue and PR Management (GitHub/GitLab)
1. `GITHUB_LIST_REPOSITORY_ISSUES` - List issues (includes PRs, check `pull_request` field)
2. `GITHUB_CREATE_AN_ISSUE` - Create issue with title, body, labels, assignees
3. `GITHUB_CREATE_A_PULL_REQUEST` - Create PR with head, base, title
4. `GITHUB_MERGE_A_PULL_REQUEST` - Merge after CI passes and user approves

### 2. CI/CD and Deployments
1. `GITHUB_LIST_REPOSITORY_WORKFLOWS` - List GitHub Actions workflows
2. `GITHUB_LIST_CHECK_RUNS_FOR_A_REF` - Check CI status
3. `VERCEL_LIST_DEPLOYMENTS` - View deployment history
4. `VERCEL_CREATE_DEPLOYMENT` - Trigger new deployment

### 3. Monitoring and Incidents
1. `SENTRY_LIST_ISSUES` - View error reports
2. `DATADOG_LIST_MONITORS` - Check monitor status
3. `PAGERDUTY_LIST_INCIDENTS` - View open incidents
4. `PAGERDUTY_ACKNOWLEDGE_INCIDENT` - Acknowledge incident

## Pitfalls
- GitHub: `LIST_REPOSITORY_ISSUES` returns both issues AND PRs
- GitHub: Merge requires explicit confirmation; check mergeable status first
- Pagination: max 100 per page for most endpoints

## Safety
- NEVER merge PRs without explicit user confirmation
- NEVER delete repos or branches without confirmation
- Check CI status before approving merges
- Require confirmation for production deployments
