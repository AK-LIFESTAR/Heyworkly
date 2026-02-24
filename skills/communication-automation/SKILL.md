---
name: communication-automation
description: Automate messaging across Slack, Discord, Microsoft Teams, Telegram, and WhatsApp via Composio
version: 1.0.0
author: HeyWorkly
category: saas-automation
tags: [communication, slack, discord, teams, telegram, whatsapp, messaging, channels, chat]
operators: [mcp]
mcpServers: [composio-rube]
securityTier: 2
triggers: [manual]
successRate: 85%
---
# Communication Automation via Composio

Automate messaging, channel management, and notification workflows across major communication platforms.

## Prerequisites
- Call `RUBE_SEARCH_TOOLS` with toolkit name (e.g., `slack`, `discord`, `teams`)
- Active connection via `RUBE_MANAGE_CONNECTIONS`

## Supported Platforms
- **Slack**: Messages, channels, search, reactions, threads, scheduling
- **Discord**: Messages, channels, servers, roles, reactions
- **Microsoft Teams**: Messages, channels, teams, chats, meetings
- **Telegram**: Messages, chats, media, groups, bots
- **WhatsApp**: Messages, media, templates, groups, business profiles

## Core Workflows

### 1. Send Messages
1. `{PLATFORM}_FIND_CHANNELS` - Resolve channel name to ID
2. `{PLATFORM}_SEND_MESSAGE` - Send message with formatting
3. `{PLATFORM}_SEND_MESSAGE` with `thread_ts` - Reply in thread

Key: Always resolve channel/user IDs before sending. Use `markdown_text` for Slack.

### 2. Search Conversations
1. `{PLATFORM}_SEARCH_MESSAGES` - Search with `in:#channel from:@user` modifiers
2. `{PLATFORM}_FETCH_MESSAGE_THREAD` - Expand thread replies

### 3. Channel/Server Management
1. `{PLATFORM}_LIST_CHANNELS` - List available channels
2. `{PLATFORM}_LIST_USERS` - List workspace members
3. `{PLATFORM}_GET_CHANNEL_INFO` - Get channel metadata

## Pitfalls
- Slack: `FIND_CHANNELS` requires `query` param, not channel name directly
- Slack: `markdown_text` preferred over `text` or `blocks`
- Discord: Rate limits are strict, honor Retry-After headers
- Always paginate with cursor until empty

## Safety
- ALWAYS show message preview before sending
- Never send messages to channels without user confirmation
- Respect rate limits to avoid account suspension
