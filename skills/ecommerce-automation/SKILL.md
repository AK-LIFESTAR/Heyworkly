---
name: ecommerce-automation
description: Automate e-commerce and payments across Shopify, Stripe, and Square via Composio
version: 1.0.0
author: HeyWorkly
category: saas-automation
tags: [ecommerce, shopify, stripe, square, payments, orders, products, customers, inventory]
operators: [mcp]
mcpServers: [composio-rube]
securityTier: 3
triggers: [manual]
successRate: 80%
---
# E-commerce & Payments Automation via Composio

Automate product management, order processing, and payment operations.

## Prerequisites
- Call `RUBE_SEARCH_TOOLS` with toolkit (e.g., `shopify`, `stripe`, `square`)
- Active connection via `RUBE_MANAGE_CONNECTIONS`

## Supported Platforms
- **Shopify**: Products, orders, customers, inventory, GraphQL queries
- **Stripe**: Charges, customers, products, subscriptions, refunds
- **Square**: Payments, customers, catalog, orders, locations

## Core Workflows

### 1. Product Management (Shopify)
1. `SHOPIFY_LIST_PRODUCTS` - View product catalog
2. `SHOPIFY_CREATE_PRODUCT` - Add new product
3. `SHOPIFY_UPDATE_PRODUCT` - Update price, inventory, description
4. `SHOPIFY_UPDATE_INVENTORY` - Adjust stock levels

### 2. Order Management
1. `{PLATFORM}_LIST_ORDERS` - View recent orders with filters
2. `{PLATFORM}_GET_ORDER` - Get order details
3. `{PLATFORM}_UPDATE_ORDER` - Update order status

### 3. Payment Operations (Stripe)
1. `STRIPE_LIST_CHARGES` - View recent charges
2. `STRIPE_CREATE_REFUND` - Process refund (with confirmation)
3. `STRIPE_LIST_CUSTOMERS` - View customer records
4. `STRIPE_LIST_SUBSCRIPTIONS` - View active subscriptions

## Safety
- Security Tier 3 required due to financial operations
- ALWAYS require explicit confirmation for refunds
- NEVER process payments without user approval
- Handle payment data with extreme care, never log card details
