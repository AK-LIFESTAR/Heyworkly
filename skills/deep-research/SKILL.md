---
name: deep-research
description: Multi-step autonomous web research with source compilation and citations
version: 1.0.0
author: HeyWorkly
category: data
tags: [research, web, analysis, citations, report]
operators: [browser, mcp]
mcpServers: []
securityTier: 1
triggers: [manual]
successRate: 75%
---
# Deep Research

## Overview
Execute autonomous multi-step web research on a topic, compiling findings from multiple sources into a comprehensive, cited report.

## Instructions
1. Parse the research question: {{topic}}
2. Break down into 3-5 sub-questions that need answering
3. For each sub-question:
   a. Search the web for relevant sources
   b. Visit top 3-5 results and extract key information
   c. Note source URL, date, author, and key claims
   d. Cross-reference claims across sources
4. Synthesize findings:
   - Group by theme or sub-question
   - Identify consensus vs. conflicting views
   - Note confidence level for each finding
5. Compile into a structured report:
   - Executive summary (2-3 paragraphs)
   - Detailed findings per sub-question
   - Numbered citations
   - Confidence assessment
   - Areas needing further research
6. Save to {{outputPath}} or display in chat

## Parameters
- **topic**: Research topic or question (required)
- **depth**: Research depth - quick (3 sources), standard (8), thorough (15) (default: standard)
- **outputPath**: Report output path (default: display in chat)
- **format**: Output format - markdown, html, plain (default: markdown)

## Safety
- Only visits public web pages
- Does not submit forms or create accounts
- Cites all sources with URLs
- Clearly marks uncertain or conflicting information
