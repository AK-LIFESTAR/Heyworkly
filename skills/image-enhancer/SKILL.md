---
name: image-enhancer
description: Improve image quality, resolution, and clarity for professional use
version: 1.0.0
author: HeyWorkly
category: creative
tags: [image, enhance, quality, resolution, screenshot, presentation]
operators: [filesystem, shell]
mcpServers: []
securityTier: 1
triggers: [manual]
successRate: 80%
---
# Image Enhancer

## Overview
Improve the quality of images and screenshots for professional presentations, documentation, and marketing materials.

## Instructions
1. Read the input image from {{imagePath}}
2. Analyze current quality:
   - Resolution and dimensions
   - Color depth and contrast
   - Noise level
   - Compression artifacts
3. Apply enhancements based on {{purpose}}:
   - **Presentation**: Increase contrast, sharpen text, clean background
   - **Documentation**: Annotate, add borders, resize for web
   - **Print**: Upscale resolution, adjust DPI, color correction
   - **Social media**: Crop to platform dimensions, optimize file size
4. Process using available tools:
   - Use ImageMagick or similar CLI tools if available
   - Apply sharpening, denoising, contrast adjustment
   - Resize and crop as needed
5. Save enhanced image to {{outputPath}}
6. Provide before/after comparison details

## Parameters
- **imagePath**: Path to source image (required)
- **outputPath**: Output path for enhanced image (default: enhanced-{original})
- **purpose**: Enhancement purpose - presentation, docs, print, social (default: presentation)
- **maxWidth**: Maximum output width in pixels (default: 1920)

## Safety
- Preserves original file (never overwrites)
- Creates backup before processing
- Warns if quality loss is detected
