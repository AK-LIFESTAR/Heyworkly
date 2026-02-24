---
name: social-media-automation
description: Automate social media across Twitter/X, LinkedIn, Instagram, Reddit, TikTok, and YouTube via Composio
version: 1.0.0
author: HeyWorkly
category: saas-automation
tags: [social-media, twitter, linkedin, instagram, reddit, tiktok, youtube, posts, comments, analytics]
operators: [mcp]
mcpServers: [composio-rube]
securityTier: 3
triggers: [manual]
successRate: 75%
---
# Social Media Automation via Composio

Automate posting, engagement, and analytics across major social platforms.

## Prerequisites
- Call `RUBE_SEARCH_TOOLS` with toolkit (e.g., `twitter`, `linkedin`, `instagram`, `youtube`, `reddit`)
- Active connection via `RUBE_MANAGE_CONNECTIONS`

## Supported Platforms
- **Twitter/X**: Tweets, search, users, lists, engagement
- **LinkedIn**: Posts, profiles, companies, images, comments
- **Instagram**: Posts, stories, comments, media, business insights
- **Reddit**: Posts, comments, subreddits, voting, moderation
- **TikTok**: Video uploads, queries, creator management
- **YouTube**: Videos, channels, playlists, comments, subscriptions

## Core Workflows

### 1. Create Posts
1. `{PLATFORM}_CREATE_POST` / `{PLATFORM}_CREATE_TWEET` - Draft content
2. Adapt content per platform (character limits, hashtags, formatting)
3. Show preview to user before publishing

### 2. Monitor Engagement
1. `{PLATFORM}_SEARCH_POSTS` - Find relevant content
2. `{PLATFORM}_GET_ANALYTICS` - View post performance
3. `{PLATFORM}_LIST_COMMENTS` - Read engagement

## Safety
- ALWAYS show post content preview before publishing
- NEVER auto-post without explicit user approval
- Respect rate limits per platform
- Security Tier 3 required due to public-facing nature
