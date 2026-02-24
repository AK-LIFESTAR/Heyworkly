---
name: changelog-generator
description: Generate user-facing changelogs from git commit history
version: 1.0.0
author: HeyWorkly
category: development
tags: [git, changelog, release, documentation, commits]
operators: [shell, filesystem]
mcpServers: []
securityTier: 0
triggers: [manual]
successRate: 92%
---
# Changelog Generator

## Overview
Analyze git commit history and generate a professional, user-facing changelog grouped by type (features, fixes, improvements).

## Instructions
1. Read the git log from {{fromRef}} to {{toRef}} (default: last tag to HEAD)
2. Parse each commit message using conventional commit format:
   - feat: New features
   - fix: Bug fixes
   - perf: Performance improvements
   - refactor: Code refactoring
   - docs: Documentation changes
   - chore: Maintenance tasks
3. Group commits by category
4. For each commit, transform technical language into user-friendly descriptions
5. Generate the changelog in the specified format (markdown, JSON, or plain text)
6. Write to {{outputPath}} or display in chat
7. Optionally include contributor credits and PR links

## Parameters
- **fromRef**: Starting git reference (default: latest tag)
- **toRef**: Ending git reference (default: HEAD)
- **outputPath**: Output file path (default: CHANGELOG.md)
- **format**: Output format - markdown, json, plain (default: markdown)
- **includeAuthors**: Include commit authors (default: true)

## Safety
- Read-only operation on git history
- Never modifies git state or commits
