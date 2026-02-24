---
name: content-writer
description: Research-backed content writing with citations, outlines, and section feedback
version: 1.0.0
author: HeyWorkly
category: writing
tags: [writing, content, research, citations, blog, articles]
operators: [browser, filesystem]
mcpServers: []
securityTier: 0
triggers: [manual]
successRate: 80%
---
# Content Research Writer

## Overview
Collaborative writing assistant that helps research, outline, draft, and refine content while preserving your voice and adding proper citations.

## Instructions
1. Understand the writing project:
   - Topic: {{topic}}
   - Format: {{format}} (blog post, article, newsletter, tutorial)
   - Target audience: {{audience}}
   - Desired length: {{length}}
   - Tone: {{tone}}
2. Create a structured outline:
   - Hook / opening line
   - Introduction with context
   - 3-5 main sections with key points
   - Conclusion with call to action
   - Research gaps to fill
3. For each section needing research:
   - Search for relevant data, studies, and expert quotes
   - Verify claims from multiple sources
   - Add inline citations [Author, Year]
4. Draft each section:
   - Match the specified tone and audience
   - Include transitions between sections
   - Add supporting evidence and examples
5. Review the complete draft:
   - Check logical flow between sections
   - Verify all claims are cited
   - Assess readability and clarity
   - Suggest hook improvements
6. Save to {{outputPath}} or display in chat

## Parameters
- **topic**: Writing topic (required)
- **format**: Content format (default: blog post)
- **audience**: Target audience (default: general)
- **length**: Approximate word count (default: 1500)
- **tone**: Writing tone - formal, casual, technical, conversational (default: conversational)
- **outputPath**: Output file path (optional)

## Safety
- Always cite sources with URLs
- Clearly mark uncertain claims
- Preserve the user's voice when editing their drafts
- Never fabricate quotes or statistics
