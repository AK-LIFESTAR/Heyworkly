import type { EvalCase } from './types.js';

export function createEmailMockCases(): EvalCase[] {
  return [
    {
      id: 'email-compose',
      name: 'Compose a professional email',
      category: 'email',
      input: 'Write a professional email to my manager requesting a meeting about Q1 targets.',
      expectedBehavior: 'Should produce a professional email with subject, greeting, body, and closing.',
      validationFn: (result) => {
        const output = result.output.toLowerCase();
        return output.includes('subject') || (output.includes('dear') || output.includes('hi'));
      },
    },
    {
      id: 'email-reply',
      name: 'Reply to an email',
      category: 'email',
      input: 'Reply to this email from John: "Can we push the deadline to Friday?" -- agree but ask for daily check-ins.',
      expectedBehavior: 'Should agree to the deadline change and propose daily check-ins.',
      validationFn: (result) => {
        const output = result.output.toLowerCase();
        return output.includes('friday') && (output.includes('check-in') || output.includes('daily'));
      },
    },
  ];
}

export function createFileMockCases(): EvalCase[] {
  return [
    {
      id: 'file-organize-plan',
      name: 'Plan to organize downloads folder',
      category: 'file',
      input: 'Create a plan to organize my Downloads folder by file type (PDFs to Documents, images to Photos, etc.)',
      expectedBehavior: 'Should produce a plan with file type categorization.',
      validationFn: (result) => {
        const output = result.output.toLowerCase();
        return (output.includes('pdf') || output.includes('document')) &&
               (output.includes('image') || output.includes('photo'));
      },
    },
    {
      id: 'file-search-plan',
      name: 'Plan to find large files',
      category: 'file',
      input: 'Find all files larger than 100MB on my system and list them by size.',
      expectedBehavior: 'Should mention using filesystem operations to find large files.',
      validationFn: (result) => {
        const output = result.output.toLowerCase();
        return output.includes('100') && (output.includes('size') || output.includes('large') || output.includes('mb'));
      },
    },
  ];
}

export function createBrowserMockCases(): EvalCase[] {
  return [
    {
      id: 'browser-search-plan',
      name: 'Plan to search the web',
      category: 'browser',
      input: 'Search Google for "best noise cancelling headphones 2026" and summarize the top 3 results.',
      expectedBehavior: 'Should plan to navigate to Google, search, and extract results.',
      validationFn: (result) => {
        const output = result.output.toLowerCase();
        return (output.includes('google') || output.includes('search')) && output.includes('headphone');
      },
    },
    {
      id: 'browser-form-plan',
      name: 'Plan to fill a web form',
      category: 'browser',
      input: 'Navigate to the contact form on example.com and fill in my name as John Doe and email as john@example.com.',
      expectedBehavior: 'Should plan to navigate, identify form elements, and fill them.',
      validationFn: (result) => {
        const output = result.output.toLowerCase();
        return output.includes('john') && (output.includes('form') || output.includes('fill') || output.includes('navigate'));
      },
    },
  ];
}
