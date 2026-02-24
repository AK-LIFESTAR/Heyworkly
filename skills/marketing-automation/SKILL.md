---
name: marketing-automation
description: Automate email marketing across Mailchimp, ActiveCampaign, ConvertKit, Klaviyo, and Brevo via Composio
version: 1.0.0
author: HeyWorkly
category: saas-automation
tags: [marketing, mailchimp, activecampaign, convertkit, klaviyo, brevo, campaigns, contacts, lists, email-marketing]
operators: [mcp]
mcpServers: [composio-rube]
securityTier: 2
triggers: [manual]
successRate: 80%
---
# Marketing & Email Marketing Automation via Composio

Automate campaign creation, contact management, and list operations.

## Prerequisites
- Call `RUBE_SEARCH_TOOLS` with toolkit (e.g., `mailchimp`, `activecampaign`, `convertkit`, `klaviyo`, `brevo`)
- Active connection via `RUBE_MANAGE_CONNECTIONS`

## Supported Platforms
- **Mailchimp**: Audiences, campaigns, templates, segments, reports
- **ActiveCampaign**: Contacts, deals, campaigns, lists, automations
- **ConvertKit (Kit)**: Subscribers, tags, sequences, broadcasts, forms
- **Klaviyo**: Profiles, lists, segments, campaigns, events
- **Brevo**: Contacts, email campaigns, transactional emails, lists

## Core Workflows

### 1. Manage Contacts/Subscribers
1. `{MKT}_SEARCH_CONTACTS` - Find subscribers
2. `{MKT}_ADD_SUBSCRIBER` / `{MKT}_CREATE_CONTACT` - Add new subscriber
3. `{MKT}_ADD_TAG` / `{MKT}_ADD_TO_LIST` - Segment contacts

### 2. Campaign Management
1. `{MKT}_LIST_CAMPAIGNS` - View existing campaigns
2. `{MKT}_CREATE_CAMPAIGN` - Create new campaign with content and audience
3. `{MKT}_SCHEDULE_CAMPAIGN` - Schedule for future send
4. `{MKT}_GET_CAMPAIGN_STATS` - View performance metrics

## Safety
- NEVER send campaigns without explicit user approval
- Show campaign preview including audience size before sending
- Respect unsubscribe lists and compliance requirements
