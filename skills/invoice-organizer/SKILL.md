---
name: invoice-organizer
description: Organize invoices and receipts for tax preparation
version: 1.0.0
author: HeyWorkly
category: finance
tags: [invoices, receipts, tax, finance, organize]
operators: [filesystem]
mcpServers: []
securityTier: 1
triggers: [manual, schedule]
successRate: 88%
---
# Invoice Organizer

## Overview
Scan a directory for invoices and receipts, extract key information, organize by date and vendor, and generate a summary.

## Instructions
1. Scan {{sourcePath}} for invoice/receipt files (.pdf, .jpg, .png, .doc)
2. For each file, extract:
   - Vendor/company name (from filename or content)
   - Date (from filename pattern or file modification date)
   - Amount (if visible in filename)
   - Category: invoice, receipt, statement, tax-form
3. Create organized folder structure:
   ```
   {{outputPath}}/
   ├── {{year}}/
   │   ├── Q1/ (Jan-Mar)
   │   ├── Q2/ (Apr-Jun)
   │   ├── Q3/ (Jul-Sep)
   │   └── Q4/ (Oct-Dec)
   ```
4. Copy (not move) files to appropriate quarter folder
5. Rename files with consistent format: YYYY-MM-DD_vendor_amount.ext
6. Generate summary CSV with columns: Date, Vendor, Amount, Category, FilePath

## Parameters
- **sourcePath**: Directory containing invoices (required)
- **outputPath**: Organized output directory (default: ~/Documents/Invoices)
- **year**: Tax year to organize (default: current year)
- **generateCSV**: Create summary spreadsheet (default: true)

## Safety
- COPY files, never move (preserve originals)
- Back up before any renaming operations
- Flag ambiguous files for manual review
