---
name: spreadsheet-database-automation
description: Automate spreadsheets and databases across Airtable, Google Sheets, and Coda via Composio
version: 1.0.0
author: HeyWorkly
category: saas-automation
tags: [spreadsheets, databases, airtable, google-sheets, coda, records, tables, formulas]
operators: [mcp]
mcpServers: [composio-rube]
securityTier: 2
triggers: [manual]
successRate: 85%
---
# Spreadsheet & Database Automation via Composio

Automate data operations across spreadsheet and database platforms.

## Prerequisites
- Call `RUBE_SEARCH_TOOLS` with toolkit (e.g., `airtable`, `googlesheets`, `coda`)
- Active connection via `RUBE_MANAGE_CONNECTIONS`

## Supported Platforms
- **Airtable**: Records, tables, bases, views, field management
- **Google Sheets**: Read/write cells, formatting, formulas, batch operations
- **Coda**: Docs, tables, rows, formulas, automations

## Core Workflows

### 1. Read/Write Data
1. `{DB}_LIST_TABLES` / `{DB}_LIST_SHEETS` - Find target table
2. `{DB}_GET_RECORDS` / `{DB}_GET_CELLS` - Read data with filters
3. `{DB}_CREATE_RECORD` / `{DB}_UPDATE_CELLS` - Write data
4. `{DB}_UPDATE_RECORD` - Modify existing records

### 2. Bulk Operations
1. `{DB}_BATCH_CREATE_RECORDS` - Insert multiple rows
2. `{DB}_BATCH_UPDATE_RECORDS` - Update multiple records
3. `{DB}_SEARCH_RECORDS` - Filter by field values

### 3. Schema Management (Airtable)
1. `AIRTABLE_LIST_BASES` - List available bases
2. `AIRTABLE_GET_BASE_SCHEMA` - View table structure
3. `AIRTABLE_CREATE_FIELD` - Add new fields

## Pitfalls
- Google Sheets: Cell ranges use A1 notation (e.g., "Sheet1!A1:C10")
- Airtable: Max 10 records per batch create request
- Always paginate large result sets

## Safety
- Confirm before bulk writes affecting >10 records
- Back up data before overwriting existing cells
