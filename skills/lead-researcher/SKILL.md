---
name: lead-researcher
description: Identify and qualify potential leads with research and outreach strategies
version: 1.0.0
author: HeyWorkly
category: business
tags: [leads, sales, research, outreach, prospecting]
operators: [browser, mcp]
mcpServers: []
securityTier: 1
triggers: [manual]
successRate: 70%
---
# Lead Researcher

## Overview
Research and qualify potential business leads by analyzing companies, identifying decision makers, and creating personalized outreach strategies.

## Instructions
1. Understand the target profile:
   - Product/service: {{product}}
   - Ideal customer: {{idealCustomer}}
   - Industry focus: {{industry}}
2. Search for companies matching the ideal customer profile
3. For each prospect company, gather:
   - Company size, location, industry
   - Key decision makers (titles, LinkedIn profiles)
   - Recent news, funding rounds, or announcements
   - Technology stack (if relevant)
   - Pain points the product could solve
4. Score each lead (1-10) based on:
   - Fit with ideal customer profile
   - Buying signals (hiring, funding, growth)
   - Accessibility of decision makers
5. Create outreach strategy for top leads:
   - Personalized opening referencing their specific situation
   - Value proposition tailored to their pain points
   - Suggested channels (email, LinkedIn, warm intro)
6. Generate a lead report with all findings

## Parameters
- **product**: Your product or service description (required)
- **idealCustomer**: Ideal customer profile (required)
- **industry**: Target industry (default: any)
- **maxLeads**: Maximum leads to research (default: 10)

## Safety
- Only uses publicly available information
- Does not send any outreach automatically
- Does not create accounts or log into services
