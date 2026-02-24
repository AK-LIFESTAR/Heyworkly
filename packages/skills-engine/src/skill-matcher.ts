import type { ParsedSkill } from './types.js';

export interface MatchResult {
  skill: ParsedSkill;
  score: number;
  matchedOn: string[];
}

const COMPOSIO_APP_KEYWORDS: Record<string, string[]> = {
  'crm-automation': ['hubspot', 'salesforce', 'pipedrive', 'close', 'zoho', 'crm', 'leads', 'deals', 'contacts'],
  'project-management-automation': ['jira', 'linear', 'asana', 'clickup', 'monday', 'notion', 'todoist', 'trello', 'wrike', 'basecamp', 'sprint', 'kanban'],
  'communication-automation': ['slack', 'discord', 'teams', 'telegram', 'whatsapp', 'channel', 'chat'],
  'email-automation': ['gmail', 'outlook', 'sendgrid', 'postmark', 'inbox', 'email'],
  'code-devops-automation': ['github', 'gitlab', 'bitbucket', 'circleci', 'sentry', 'vercel', 'render', 'datadog', 'pagerduty', 'supabase', 'deploy', 'ci/cd'],
  'storage-automation': ['google drive', 'dropbox', 'onedrive', 'box', 'upload', 'download'],
  'spreadsheet-database-automation': ['airtable', 'google sheets', 'coda', 'spreadsheet', 'cells', 'records'],
  'calendar-automation': ['google calendar', 'calendly', 'cal.com', 'outlook calendar', 'schedule', 'meeting', 'booking'],
  'social-media-automation': ['twitter', 'linkedin', 'instagram', 'reddit', 'tiktok', 'youtube', 'tweet', 'post'],
  'marketing-automation': ['mailchimp', 'activecampaign', 'convertkit', 'klaviyo', 'brevo', 'campaign', 'subscriber'],
  'support-automation': ['zendesk', 'freshdesk', 'freshservice', 'intercom', 'help scout', 'ticket', 'helpdesk'],
  'ecommerce-automation': ['shopify', 'stripe', 'square', 'order', 'product', 'payment', 'refund'],
  'design-automation': ['figma', 'canva', 'miro', 'confluence', 'docusign', 'webflow'],
  'analytics-automation': ['amplitude', 'google analytics', 'mixpanel', 'posthog', 'segment', 'funnel', 'cohort'],
  'hr-meetings-automation': ['bamboohr', 'zoom', 'make', 'integromat', 'employee', 'webinar'],
};

export class SkillMatcher {
  match(task: string, skills: ParsedSkill[]): MatchResult | null {
    if (!task || skills.length === 0) return null;

    const taskLower = task.toLowerCase();
    const taskWords = this.tokenize(taskLower);

    const results: MatchResult[] = [];

    for (const skill of skills) {
      if (!skill.enabled) continue;

      const { score, matchedOn } = this.scoreSkill(taskLower, taskWords, skill);

      if (score > 0) {
        results.push({ skill, score, matchedOn });
      }
    }

    if (results.length === 0) return null;

    results.sort((a, b) => b.score - a.score);
    return results[0].score >= 2 ? results[0] : null;
  }

  matchAll(task: string, skills: ParsedSkill[], minScore = 2): MatchResult[] {
    if (!task || skills.length === 0) return [];

    const taskLower = task.toLowerCase();
    const taskWords = this.tokenize(taskLower);

    const results: MatchResult[] = [];

    for (const skill of skills) {
      if (!skill.enabled) continue;
      const { score, matchedOn } = this.scoreSkill(taskLower, taskWords, skill);
      if (score >= minScore) {
        results.push({ skill, score, matchedOn });
      }
    }

    return results.sort((a, b) => b.score - a.score);
  }

  private scoreSkill(
    taskLower: string,
    taskWords: string[],
    skill: ParsedSkill,
  ): { score: number; matchedOn: string[] } {
    let score = 0;
    const matchedOn: string[] = [];

    if (taskLower.includes(skill.name)) {
      score += 5;
      matchedOn.push(`name:${skill.name}`);
    }

    for (const trigger of skill.triggers) {
      if (trigger !== 'manual' && trigger !== 'schedule' && taskLower.includes(trigger)) {
        score += 3;
        matchedOn.push(`trigger:${trigger}`);
      }
    }

    for (const tag of skill.tags) {
      if (taskWords.includes(tag) || taskLower.includes(tag)) {
        score += 2;
        matchedOn.push(`tag:${tag}`);
      }
    }

    const descWords = this.tokenize(skill.description.toLowerCase());
    for (const word of descWords) {
      if (word.length > 3 && taskWords.includes(word)) {
        score += 1;
        matchedOn.push(`desc:${word}`);
      }
    }

    const categoryWords = skill.category.split(/[-_\s]+/);
    for (const word of categoryWords) {
      if (taskWords.includes(word)) {
        score += 2;
        matchedOn.push(`category:${word}`);
      }
    }

    const appBoost = this.computeAppNameBoost(taskLower, skill.name);
    if (appBoost.score > 0) {
      score += appBoost.score;
      matchedOn.push(...appBoost.matchedOn);
    }

    return { score, matchedOn };
  }

  private computeAppNameBoost(
    taskLower: string,
    skillName: string,
  ): { score: number; matchedOn: string[] } {
    const keywords = COMPOSIO_APP_KEYWORDS[skillName];
    if (!keywords) return { score: 0, matchedOn: [] };

    let score = 0;
    const matchedOn: string[] = [];

    for (const keyword of keywords) {
      if (taskLower.includes(keyword)) {
        score += 4;
        matchedOn.push(`app:${keyword}`);
      }
    }

    return { score, matchedOn };
  }

  private tokenize(text: string): string[] {
    return text
      .split(/[\s,.\-_:;!?()[\]{}'"\/]+/)
      .filter((w) => w.length > 1);
  }
}
