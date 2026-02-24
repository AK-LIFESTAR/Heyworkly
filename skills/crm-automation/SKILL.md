---
name: crm-automation
description: Automate CRM operations across Close, HubSpot, Pipedrive, Salesforce, and Zoho via Composio
version: 1.0.0
author: HeyWorkly
category: saas-automation
tags: [crm, sales, hubspot, salesforce, pipedrive, close, zoho, leads, contacts, deals]
operators: [mcp]
mcpServers: [composio-rube]
securityTier: 2
triggers: [manual]
successRate: 80%
---
# CRM Automation via Composio

Automate CRM operations including contact management, deal tracking, pipeline updates, and activity logging across major CRM platforms.

## Prerequisites
- Always call `RUBE_SEARCH_TOOLS` first with the relevant toolkit name to get current tool schemas
- Active connection via `RUBE_MANAGE_CONNECTIONS` with the target CRM toolkit (e.g., `hubspot`, `salesforce`, `pipedrive`, `close`, `zohocrm`)
- Verify connection status is ACTIVE before running workflows

## Supported Platforms
- **HubSpot**: Contacts, deals, companies, tickets, email engagement
- **Salesforce**: Objects, records, SOQL queries, bulk operations
- **Pipedrive**: Deals, contacts, organizations, activities, pipelines
- **Close**: Leads, contacts, opportunities, activities, pipelines
- **Zoho CRM**: Leads, contacts, deals, accounts, modules

## Core Workflows

### 1. Manage Contacts/Leads
1. `{CRM}_SEARCH_CONTACTS` - Find existing contacts
2. `{CRM}_CREATE_CONTACT` - Create new contact with details
3. `{CRM}_UPDATE_CONTACT` - Update contact fields
4. `{CRM}_LIST_CONTACTS` - List contacts with filters

### 2. Manage Deals/Opportunities
1. `{CRM}_LIST_DEALS` - View pipeline
2. `{CRM}_CREATE_DEAL` - Create new deal with stage, value, owner
3. `{CRM}_UPDATE_DEAL` - Move deal through stages
4. `{CRM}_GET_DEAL` - Get deal details

### 3. Pipeline Operations
1. `{CRM}_LIST_PIPELINES` - View available pipelines
2. `{CRM}_GET_PIPELINE_STAGES` - See stage definitions
3. `{CRM}_MOVE_DEAL` - Move deal between stages

## Parameters
- **platform**: Target CRM platform (required)
- **action**: Operation to perform (required)

## Safety
- Require confirmation before bulk updates affecting >10 records
- Never delete contacts without explicit approval
- Log all CRM modifications in audit trail
