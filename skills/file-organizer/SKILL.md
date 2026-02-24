---
name: file-organizer
description: Automatically organize files by type, date, or project
version: 1.0.0
author: HeyWorkly
category: files
tags: [files, organize, cleanup, productivity]
operators: [filesystem]
mcpServers: []
securityTier: 1
triggers: [manual, schedule, file-change]
successRate: 90%
---
# File Organizer

## Overview
Organize files in a directory by categorizing them into folders based on file type, date, or custom rules.

## Instructions
1. List all files in the target directory (path: {{targetPath}})
2. For each file, determine its category based on extension:
   - Documents: .pdf, .doc, .docx, .txt, .rtf, .odt, .pages
   - Spreadsheets: .xls, .xlsx, .csv, .numbers
   - Images: .jpg, .jpeg, .png, .gif, .svg, .webp, .heic
   - Videos: .mp4, .mov, .avi, .mkv, .wmv
   - Audio: .mp3, .wav, .flac, .aac, .m4a
   - Archives: .zip, .rar, .7z, .tar, .gz
   - Code: .js, .ts, .py, .rb, .go, .rs, .java, .c, .cpp, .h
   - Design: .psd, .ai, .sketch, .fig, .xd
   - Other: everything else
3. Create category folders if they don't exist
4. Move each file to its category folder
5. Report summary: X files organized into Y categories

## Parameters
- **targetPath**: Directory to organize (default: ~/Downloads)
- **dryRun**: If true, only report what would be moved without moving (default: false)
- **skipHidden**: Skip hidden files starting with . (default: true)

## Verification
- Verify each file was moved successfully
- Verify no files were lost (count before == count after)
- Report any files that failed to move
