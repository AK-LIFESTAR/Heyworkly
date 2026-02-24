---
name: design-automation
description: Automate design and collaboration across Figma, Canva, Miro, Confluence, DocuSign, and Webflow via Composio
version: 1.0.0
author: HeyWorkly
category: saas-automation
tags: [design, figma, canva, miro, confluence, docusign, webflow, collaboration, documents]
operators: [mcp]
mcpServers: [composio-rube]
securityTier: 2
triggers: [manual]
successRate: 78%
---
# Design & Collaboration Automation via Composio

Automate design file management, document collaboration, and publishing workflows.

## Prerequisites
- Call `RUBE_SEARCH_TOOLS` with toolkit (e.g., `figma`, `canva`, `miro`, `confluence`, `docusign`, `webflow`)
- Active connection via `RUBE_MANAGE_CONNECTIONS`

## Supported Platforms
- **Figma**: Files, components, comments, projects, team management
- **Canva**: Designs, templates, assets, folders, brand kits
- **Miro**: Boards, sticky notes, shapes, connectors, items
- **Confluence**: Pages, spaces, search, CQL, labels, versions
- **DocuSign**: Envelopes, templates, signing, document management
- **Webflow**: CMS collections, items, sites, publishing, assets

## Core Workflows

### 1. Design Management (Figma, Canva)
1. `{DESIGN}_LIST_FILES` / `{DESIGN}_LIST_DESIGNS` - Browse files
2. `{DESIGN}_GET_FILE` - Get file details and components
3. `{DESIGN}_LIST_COMMENTS` - View feedback
4. `{DESIGN}_POST_COMMENT` - Add design feedback

### 2. Document Collaboration (Confluence)
1. `CONFLUENCE_SEARCH_CONTENT` - Search pages by CQL query
2. `CONFLUENCE_CREATE_PAGE` - Create new page with content
3. `CONFLUENCE_UPDATE_PAGE` - Update page content
4. `CONFLUENCE_GET_PAGE` - Read page content

### 3. Publishing (Webflow)
1. `WEBFLOW_LIST_COLLECTIONS` - View CMS collections
2. `WEBFLOW_CREATE_ITEM` - Add CMS content item
3. `WEBFLOW_PUBLISH_SITE` - Publish changes (with confirmation)

## Safety
- Confirm before publishing to production (Webflow)
- Confirm before sending documents for signing (DocuSign)
- Never delete design files without confirmation
