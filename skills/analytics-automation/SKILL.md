---
name: analytics-automation
description: Automate analytics across Amplitude, Google Analytics, Mixpanel, PostHog, and Segment via Composio
version: 1.0.0
author: HeyWorkly
category: saas-automation
tags: [analytics, amplitude, google-analytics, mixpanel, posthog, segment, events, reports, funnels, cohorts]
operators: [mcp]
mcpServers: [composio-rube]
securityTier: 1
triggers: [manual]
successRate: 82%
---
# Analytics & Data Automation via Composio

Automate analytics queries, report generation, and event tracking.

## Prerequisites
- Call `RUBE_SEARCH_TOOLS` with toolkit (e.g., `amplitude`, `googleanalytics`, `mixpanel`, `posthog`, `segment`)
- Active connection via `RUBE_MANAGE_CONNECTIONS`

## Supported Platforms
- **Amplitude**: Events, cohorts, user properties, analytics queries
- **Google Analytics**: Reports, dimensions, metrics, property management
- **Mixpanel**: Events, funnels, cohorts, annotations, JQL queries
- **PostHog**: Events, persons, feature flags, insights, annotations
- **Segment**: Sources, destinations, tracking, warehouse connections

## Core Workflows

### 1. Query Analytics Data
1. `{ANALYTICS}_LIST_EVENTS` - View tracked events
2. `{ANALYTICS}_QUERY_REPORT` / `{ANALYTICS}_RUN_QUERY` - Execute analytics query
3. `{ANALYTICS}_GET_FUNNEL` - View conversion funnels
4. `{ANALYTICS}_LIST_COHORTS` - View user segments

### 2. Feature Flag Management (PostHog)
1. `POSTHOG_LIST_FEATURE_FLAGS` - View flags
2. `POSTHOG_UPDATE_FEATURE_FLAG` - Toggle flag (with confirmation)

### 3. Tracking Setup (Segment)
1. `SEGMENT_LIST_SOURCES` - View connected sources
2. `SEGMENT_LIST_DESTINATIONS` - View data destinations

## Safety
- Read-only by default (Security Tier 1)
- Confirm before modifying feature flags
- Handle user analytics data with privacy in mind
