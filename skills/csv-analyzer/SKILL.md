---
name: csv-analyzer
description: Analyze CSV files and generate comprehensive insights with statistics
version: 1.0.0
author: HeyWorkly
category: data
tags: [csv, data, analysis, statistics, insights]
operators: [filesystem]
mcpServers: []
securityTier: 0
triggers: [manual]
successRate: 90%
---
# CSV Data Analyzer

## Overview
Analyze CSV files to generate statistics, identify patterns, detect anomalies, and produce human-readable summaries.

## Instructions
1. Read the CSV file at {{filePath}}
2. Parse headers and detect column types (numeric, text, date, boolean)
3. Generate basic statistics for each column:
   - Numeric: min, max, mean, median, std dev, null count
   - Text: unique values, most common, avg length, null count
   - Date: range, gaps, most common day-of-week
4. Identify patterns and correlations:
   - Columns that correlate strongly
   - Outliers (values >3 standard deviations from mean)
   - Missing data patterns
5. Generate a summary report including:
   - Dataset overview (rows, columns, memory estimate)
   - Column-by-column analysis
   - Key findings and anomalies
   - Data quality assessment
6. Write report to {{outputPath}} or display in chat

## Parameters
- **filePath**: Path to CSV file (required)
- **outputPath**: Report output path (default: display in chat)
- **delimiter**: CSV delimiter (default: auto-detect)
- **sampleSize**: Max rows to analyze for large files (default: 10000)

## Safety
- Read-only operation
- Large files are sampled to avoid memory issues
- Never modifies the source CSV file
