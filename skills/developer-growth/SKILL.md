---
name: developer-growth
description: Analyze coding patterns and recommend personalized learning resources
version: 1.0.0
author: HeyWorkly
category: productivity
tags: [developer, growth, learning, patterns, skills, career]
operators: [filesystem, browser]
mcpServers: []
securityTier: 0
triggers: [manual, schedule]
successRate: 76%
---
# Developer Growth Analysis

## Overview
Analyze your recent coding work to identify patterns, development gaps, and areas for improvement, then recommend curated learning resources.

## Instructions
1. Analyze recent coding activity:
   - Read recent files modified in {{projectPath}}
   - Identify languages, frameworks, and tools used
   - Note common patterns and anti-patterns
2. Categorize observations:
   - **Technologies used**: Language, framework, library distribution
   - **Problem types**: Debugging, feature implementation, refactoring, testing
   - **Recurring challenges**: Patterns that appear in multiple files
   - **Code quality indicators**: Error handling, type safety, test coverage
3. Identify 3-5 improvement areas, each with:
   - Specific skill gap description (not vague)
   - Evidence from the analyzed code
   - Impact on productivity if improved
   - Estimated learning time
4. Search for relevant learning resources:
   - Documentation links for identified technologies
   - Tutorial articles for improvement areas
   - Best practice guides
5. Generate a personalized growth report

## Parameters
- **projectPath**: Project directory to analyze (default: current workspace)
- **timeframe**: Analysis period - week, month, quarter (default: week)
- **focus**: Focus area - all, testing, architecture, performance (default: all)

## Safety
- Read-only: only analyzes code, never modifies it
- Analysis stays local, data is not transmitted
