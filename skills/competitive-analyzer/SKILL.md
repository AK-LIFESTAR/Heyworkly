---
name: competitive-analyzer
description: Analyze competitor strategies, messaging, pricing, and market positioning
version: 1.0.0
author: HeyWorkly
category: business
tags: [competitive, analysis, marketing, strategy, market-research]
operators: [browser]
mcpServers: []
securityTier: 1
triggers: [manual]
successRate: 78%
---
# Competitive Analyzer

## Overview
Research and analyze competitors to understand their positioning, messaging, pricing, features, and market strategy.

## Instructions
1. Identify competitors to analyze: {{competitors}}
2. For each competitor, research:
   - **Product**: Core features, unique selling points, limitations
   - **Pricing**: Plans, tiers, pricing model, free tier availability
   - **Messaging**: Homepage headlines, value props, target audience language
   - **Content**: Blog topics, social media presence, thought leadership
   - **Reviews**: Customer sentiment from G2, Capterra, ProductHunt
   - **Team**: Size, recent hires (signals focus areas), funding
3. Create comparison matrix:
   - Feature-by-feature comparison
   - Pricing comparison table
   - Strengths/weaknesses for each competitor
4. Identify market gaps and opportunities:
   - Features competitors lack
   - Underserved customer segments
   - Messaging angles not being used
5. Generate strategic recommendations

## Parameters
- **competitors**: Comma-separated competitor names or URLs (required)
- **product**: Your product for comparison context (optional)
- **focus**: Analysis focus - features, pricing, messaging, all (default: all)

## Safety
- Only uses publicly available information
- Does not access competitor backend systems
- Does not create accounts on competitor platforms
