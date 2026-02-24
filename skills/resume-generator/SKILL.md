---
name: resume-generator
description: Generate tailored resumes by matching experience to job descriptions
version: 1.0.0
author: HeyWorkly
category: productivity
tags: [resume, job, career, cv, application, hiring]
operators: [filesystem]
mcpServers: []
securityTier: 0
triggers: [manual]
successRate: 85%
---
# Tailored Resume Generator

## Overview
Analyze a job description and generate a tailored resume that highlights the most relevant experience, skills, and achievements.

## Instructions
1. Read the job description from {{jobDescPath}} or use provided text
2. Extract key requirements:
   - Required skills and technologies
   - Years of experience needed
   - Soft skills and culture signals
   - Company values and mission
3. Read the user's base resume/CV from {{resumePath}}
4. Match and prioritize:
   - Map user's experience to job requirements
   - Identify strongest matches to lead with
   - Rewrite bullet points to use job description keywords
   - Quantify achievements where possible (%, $, metrics)
5. Generate tailored resume:
   - Professional summary aligned with the role
   - Experience section with most relevant items first
   - Skills section matching job requirements
   - Education and certifications
6. Format and save:
   - Clean, ATS-friendly formatting
   - Save to {{outputPath}} as markdown
   - Highlight changes from original resume

## Parameters
- **jobDescPath**: Path to job description file (required)
- **resumePath**: Path to base resume/CV (required)
- **outputPath**: Output path for tailored resume (default: resume-tailored.md)
- **format**: Output format - markdown, plain (default: markdown)

## Safety
- Never fabricates experience or qualifications
- Only reorganizes and rephrases existing content
- Preserves factual accuracy of dates and titles
