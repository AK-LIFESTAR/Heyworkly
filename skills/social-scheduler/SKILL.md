---
name: social-scheduler
description: Schedule and post content across social media platforms
version: 1.0.0
author: HeyWorkly
category: social
tags: [social media, scheduling, marketing, content]
operators: [mcp, browser]
mcpServers: []
securityTier: 2
triggers: [manual, schedule]
successRate: 75%
---
# Social Media Scheduler

## Overview
Create and schedule social media posts across multiple platforms with optimal timing.

## Instructions
1. Read the content brief from {{contentSource}}
2. For each target platform ({{platforms}}):
   - Adapt the content to platform-specific format and character limits:
     - Twitter/X: 280 chars, hashtags, thread if needed
     - LinkedIn: Professional tone, 1300 chars, relevant hashtags
     - Instagram: Caption with emojis, 30 hashtags max
   - Generate platform-appropriate copy
3. Determine optimal posting times based on:
   - Platform best practices (e.g., LinkedIn: Tue-Thu 9-11am)
   - User's timezone: {{timezone}}
4. Schedule posts for the determined times
5. Generate a content calendar summary

## Parameters
- **contentSource**: Path to content brief or text (required)
- **platforms**: Target platforms (default: [twitter, linkedin])
- **timezone**: User's timezone (default: UTC)
- **scheduleDate**: When to post (default: next optimal time)

## Safety
- Always show preview before scheduling
- Require approval for first post to each platform
- Never post without user confirming the content
