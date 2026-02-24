---
name: storage-automation
description: Automate cloud storage across Google Drive, Dropbox, OneDrive, and Box via Composio
version: 1.0.0
author: HeyWorkly
category: saas-automation
tags: [storage, google-drive, dropbox, onedrive, box, files, upload, download, share]
operators: [mcp]
mcpServers: [composio-rube]
securityTier: 2
triggers: [manual]
successRate: 85%
---
# Cloud Storage Automation via Composio

Automate file operations across cloud storage platforms.

## Prerequisites
- Call `RUBE_SEARCH_TOOLS` with toolkit (e.g., `googledrive`, `dropbox`, `onedrive`, `box`)
- Active connection via `RUBE_MANAGE_CONNECTIONS`

## Supported Platforms
- **Google Drive**: Upload, download, search, share, organize
- **Dropbox**: Files, folders, search, sharing, batch operations
- **OneDrive**: Files, folders, search, sharing, permissions, versioning
- **Box**: Files, folders, search, sharing, collaborations, sign requests

## Core Workflows

### 1. File Operations
1. `{STORAGE}_SEARCH_FILES` - Find files by name, type, or content
2. `{STORAGE}_DOWNLOAD_FILE` - Download file content
3. `{STORAGE}_UPLOAD_FILE` - Upload new file
4. `{STORAGE}_CREATE_FOLDER` - Create folder structure

### 2. Sharing and Permissions
1. `{STORAGE}_SHARE_FILE` - Share with specific users or generate link
2. `{STORAGE}_LIST_PERMISSIONS` - View current sharing settings
3. `{STORAGE}_UPDATE_PERMISSIONS` - Modify access levels

## Safety
- Never delete files without user confirmation
- Verify sharing permissions before granting public access
- Back up files before overwriting
