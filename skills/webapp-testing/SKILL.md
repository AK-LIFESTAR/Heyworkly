---
name: webapp-testing
description: Test local web applications using Playwright browser automation
version: 1.0.0
author: HeyWorkly
category: development
tags: [testing, playwright, browser, qa, automation, webapp]
operators: [browser, shell]
mcpServers: []
securityTier: 1
triggers: [manual]
successRate: 85%
---
# Web Application Testing

## Overview
Test local web applications using Playwright browser automation. Verify frontend functionality, debug UI behavior, capture screenshots, and run integration tests.

## Instructions
1. Determine if the application server is already running on {{port}}
2. If not running, start the dev server using the appropriate command (npm run dev, etc.)
3. Wait for server to be ready (check health endpoint or port availability)
4. Navigate to the target URL and wait for network idle
5. Execute the test scenario:
   - **Visual check**: Take screenshot, verify expected elements are visible
   - **Interaction test**: Click buttons, fill forms, verify responses
   - **Navigation test**: Follow links, verify page transitions
   - **Responsive test**: Resize viewport, check layout breakpoints
6. For each assertion, take before/after screenshots
7. Generate a test report with pass/fail status for each check
8. Close browser and clean up

## Parameters
- **url**: Target URL to test (default: http://localhost:3000)
- **port**: Server port (default: 3000)
- **scenario**: Test scenario description (required)
- **viewport**: Viewport size (default: 1280x720)
- **headless**: Run in headless mode (default: true)

## Safety
- Only test on localhost or explicitly approved domains
- Never submit forms on production sites
- Do not interact with login/payment pages without approval
- Clean up any test data created during testing

## Verification
- Each test step produces a screenshot for visual confirmation
- Assert element visibility, text content, and URL changes
- Report network errors, console errors, and failed assertions
