---
name: code-reviewer
description: Automated code review checking style, security, performance, and best practices
version: 1.0.0
author: HeyWorkly
category: development
tags: [code-review, security, quality, linting, best-practices]
operators: [filesystem, shell]
mcpServers: []
securityTier: 0
triggers: [manual]
successRate: 88%
---
# Code Reviewer

## Overview
Perform thorough automated code review on changed files, checking for style consistency, security vulnerabilities, performance issues, and adherence to best practices.

## Instructions
1. Identify changed files:
   - If {{diffRef}} provided, use `git diff {{diffRef}}` to find changes
   - Otherwise review files in {{targetPath}}
2. For each changed file, analyze:
   - **Style**: Consistent formatting, naming conventions, import organization
   - **Security**: SQL injection, XSS, hardcoded secrets, insecure dependencies
   - **Performance**: N+1 queries, unnecessary re-renders, memory leaks, missing indexes
   - **Best practices**: Error handling, type safety, proper abstractions, DRY violations
   - **Testing**: Missing tests for new functionality, edge cases not covered
3. Categorize findings by severity:
   - Critical: Security vulnerabilities, data loss risks
   - Warning: Performance issues, missing error handling
   - Suggestion: Style improvements, refactoring opportunities
   - Nitpick: Minor formatting, naming preferences
4. Generate a structured review report
5. For each finding, provide:
   - File path and line number
   - Description of the issue
   - Suggested fix with code example
   - Severity level

## Parameters
- **diffRef**: Git ref to diff against (default: main)
- **targetPath**: Specific file or directory to review (optional)
- **focus**: Review focus areas - security, performance, style, all (default: all)
- **severity**: Minimum severity to report (default: suggestion)

## Safety
- Read-only: never modifies code during review
- Does not execute any code being reviewed
