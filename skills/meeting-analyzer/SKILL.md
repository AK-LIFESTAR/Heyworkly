---
name: meeting-analyzer
description: Analyze meeting transcripts for patterns, action items, and behavioral insights
version: 1.0.0
author: HeyWorkly
category: writing
tags: [meetings, transcripts, analysis, action-items, insights]
operators: [filesystem]
mcpServers: []
securityTier: 0
triggers: [manual]
successRate: 82%
---
# Meeting Analyzer

## Overview
Analyze meeting transcripts to extract action items, identify behavioral patterns, measure speaking ratios, and generate structured meeting summaries.

## Instructions
1. Read the meeting transcript from {{transcriptPath}}
2. Identify participants and their roles
3. Extract key information:
   - **Decisions made**: What was decided, by whom, with what context
   - **Action items**: Task, owner, deadline, dependencies
   - **Open questions**: Unresolved topics needing follow-up
   - **Blockers discussed**: Issues raised and proposed solutions
4. Analyze behavioral patterns:
   - Speaking ratio per participant
   - Question-to-statement ratio
   - Topics that generated most discussion
   - Potential conflict areas or disagreements
5. Generate meeting summary:
   - Executive summary (3-5 sentences)
   - Decisions log with rationale
   - Action items table (owner, task, deadline)
   - Follow-up topics for next meeting
   - Meeting effectiveness score (1-10)
6. Save to {{outputPath}} or display

## Parameters
- **transcriptPath**: Path to transcript file (required)
- **outputPath**: Report output path (optional)
- **format**: Output format - markdown, json (default: markdown)
- **includeAnalysis**: Include behavioral analysis (default: true)

## Safety
- Read-only: never modifies the transcript
- Handles confidential meeting content with care
- Does not share or transmit meeting data
