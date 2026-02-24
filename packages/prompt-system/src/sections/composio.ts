import type { PromptSection, MCPServerInfo } from '../types.js';

export function renderComposio(mcpServers: MCPServerInfo[]): PromptSection {
  const composioConnected = mcpServers.some(
    (s) => s.connected && (s.name.toLowerCase().includes('composio') || s.name.toLowerCase().includes('rube')),
  );

  if (!composioConnected) {
    return {
      id: 'composio',
      title: 'Composio Integration',
      priority: 5,
      modes: [],
      content: '',
    };
  }

  return {
    id: 'composio',
    title: 'Composio App Automation',
    priority: 5,
    modes: ['full', 'planning'],
    content: `## Composio App Automation (78+ SaaS Apps)

You have access to Composio's Rube MCP server, which connects to 78+ SaaS applications. Use the following patterns:

### Tool Discovery
Before using any app, call \`RUBE_SEARCH_TOOLS\` with the toolkit name to get the current tool schemas:
- Example: \`RUBE_SEARCH_TOOLS({ query: "slack" })\` returns all Slack tools
- Always check tool schemas before calling — parameter names and types may change

### Connection Management
Before calling app-specific tools, verify the connection is active:
1. Call \`RUBE_MANAGE_CONNECTIONS\` with the toolkit name (e.g., "gmail", "slack", "github")
2. If status is not ACTIVE, the user will need to complete OAuth — provide the auth link
3. Once ACTIVE, proceed with tool calls

### Multi-Step Workflows
For workflows spanning multiple tools or apps:
- Use \`RUBE_MULTI_EXECUTE_TOOL\` to chain actions in a single call when possible
- Always resolve IDs before using them (e.g., channel name → channel ID for Slack)
- Handle pagination: most list endpoints max out at 100 results per page

### Error Handling
- **OAuth required**: Prompt user to authorize via the provided link
- **Rate limit (429)**: Honor the Retry-After header, wait and retry
- **Scope error (403)**: The app connection lacks permissions — inform the user
- **Not found (404)**: The resource doesn't exist — verify IDs and parameters
- **Nested responses**: Results may be under \`response.data\` or \`response.data.results[0].response.data\`

### Safety Rules
- NEVER send emails, messages, or posts without showing a preview to the user first
- NEVER process payments, refunds, or financial operations without explicit confirmation
- NEVER delete resources (repos, files, tickets) without confirmation
- Always check CI status before merging pull requests
- Require user approval before any operation visible to external parties

### Available App Categories
CRM (HubSpot, Salesforce, Pipedrive, Close, Zoho), Project Management (Jira, Linear, Asana, ClickUp, Notion, Trello), Communication (Slack, Discord, Teams, Telegram), Email (Gmail, Outlook, SendGrid), Code & DevOps (GitHub, GitLab, Vercel, Sentry), Storage (Google Drive, Dropbox, OneDrive), Spreadsheets (Airtable, Google Sheets), Calendar (Google Calendar, Calendly), Social Media (Twitter, LinkedIn, Instagram, YouTube), Marketing (Mailchimp, ActiveCampaign, Klaviyo), Support (Zendesk, Freshdesk, Intercom), E-commerce (Shopify, Stripe, Square), Design (Figma, Canva, Miro, Confluence), Analytics (Amplitude, Mixpanel, PostHog, Segment)`,
  };
}
