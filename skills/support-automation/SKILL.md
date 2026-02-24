---
name: support-automation
description: Automate helpdesk operations across Zendesk, Freshdesk, Freshservice, Intercom, and Help Scout via Composio
version: 1.0.0
author: HeyWorkly
category: saas-automation
tags: [support, helpdesk, zendesk, freshdesk, freshservice, intercom, help-scout, tickets, conversations]
operators: [mcp]
mcpServers: [composio-rube]
securityTier: 2
triggers: [manual]
successRate: 82%
---
# Support & Helpdesk Automation via Composio

Automate ticket management, customer conversations, and support workflows.

## Prerequisites
- Call `RUBE_SEARCH_TOOLS` with toolkit (e.g., `zendesk`, `freshdesk`, `intercom`, `helpscout`)
- Active connection via `RUBE_MANAGE_CONNECTIONS`

## Supported Platforms
- **Zendesk**: Tickets, users, organizations, search, macros
- **Freshdesk**: Tickets, contacts, agents, groups, canned responses
- **Freshservice**: Tickets, assets, changes, problems, service catalog
- **Intercom**: Conversations, contacts, companies, tickets, articles
- **Help Scout**: Conversations, customers, mailboxes, tags

## Core Workflows

### 1. Ticket Management
1. `{SUPPORT}_LIST_TICKETS` - View open tickets with filters
2. `{SUPPORT}_CREATE_TICKET` - Create new ticket
3. `{SUPPORT}_UPDATE_TICKET` - Update status, priority, assignee
4. `{SUPPORT}_ADD_COMMENT` - Add internal/public reply

### 2. Customer Operations
1. `{SUPPORT}_SEARCH_CUSTOMERS` - Find customer by email/name
2. `{SUPPORT}_GET_CUSTOMER_TICKETS` - View customer history
3. `{SUPPORT}_CREATE_CUSTOMER` - Add new customer record

## Safety
- Never send public replies without user review
- Mark internal notes clearly distinct from public replies
- Handle customer PII carefully
