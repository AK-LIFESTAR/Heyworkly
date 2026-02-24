---
name: brand-guidelines
description: Apply brand colors, typography, and voice to content and artifacts
version: 1.0.0
author: HeyWorkly
category: business
tags: [brand, design, guidelines, typography, colors, voice]
operators: [filesystem]
mcpServers: []
securityTier: 0
triggers: [manual]
successRate: 85%
---
# Brand Guidelines

## Overview
Apply consistent brand identity (colors, typography, voice, and tone) to documents, presentations, and content artifacts.

## Instructions
1. Load brand guidelines from {{guidelinesPath}} or use provided specifications:
   - Primary colors and their hex values
   - Secondary/accent colors
   - Typography: heading and body fonts
   - Voice: formal, casual, technical, friendly
   - Logo usage rules
2. Analyze the target content at {{contentPath}}
3. Apply brand guidelines:
   - **Colors**: Replace generic colors with brand palette
   - **Typography**: Suggest font pairings, sizes, and hierarchy
   - **Voice**: Rewrite text to match brand tone
   - **Layout**: Suggest layouts consistent with brand feel
4. Generate a style sheet or template with brand specifications
5. Create before/after comparison for key sections

## Parameters
- **guidelinesPath**: Path to brand guidelines document (optional)
- **contentPath**: Content to apply guidelines to (required)
- **primaryColor**: Primary brand color hex (optional)
- **voice**: Brand voice - formal, casual, technical, friendly (default: professional)

## Safety
- Only modifies copies of files, never originals
- Preserves source content for comparison
