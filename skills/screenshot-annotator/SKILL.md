---
name: screenshot-annotator
description: Annotate and highlight screenshots for documentation and bug reports
version: 1.0.0
author: HeyWorkly
category: creative
tags: [screenshot, annotate, highlight, documentation, bug-report]
operators: [filesystem, shell, browser]
mcpServers: []
securityTier: 1
triggers: [manual]
successRate: 82%
---
# Screenshot Annotator

## Overview
Capture, annotate, and highlight screenshots for documentation, bug reports, and tutorials.

## Instructions
1. Capture or load screenshot:
   - If {{url}} provided: navigate to URL and capture screenshot
   - If {{imagePath}} provided: load existing image
   - Options: full page, visible viewport, or specific element
2. Identify areas to annotate based on {{purpose}}:
   - **Bug report**: Highlight the error, add arrow pointing to issue
   - **Tutorial**: Number the steps, add explanatory callouts
   - **Documentation**: Label UI elements, add descriptive text
   - **Comparison**: Side-by-side with before/after labels
3. Apply annotations:
   - Red rectangles for bugs/errors
   - Numbered circles for step-by-step
   - Arrows pointing to relevant areas
   - Text callouts with descriptions
   - Blur/redact sensitive information
4. Save annotated screenshot to {{outputPath}}
5. Generate a description of what's shown for accessibility

## Parameters
- **url**: URL to capture (optional)
- **imagePath**: Existing screenshot path (optional)
- **outputPath**: Output path (default: annotated-{original})
- **purpose**: Annotation purpose - bug-report, tutorial, docs, comparison (default: docs)
- **redactAreas**: Areas to blur/redact for privacy (optional)

## Safety
- Automatically detects and offers to redact PII (emails, names, addresses)
- Preserves original screenshots
- Only captures from allowed sites/paths
