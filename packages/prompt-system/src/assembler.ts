import type { ChatMessage } from '@heyworkly/core';
import type { PromptAssemblyContext, PromptSection } from './types.js';
import { renderIdentity } from './sections/identity.js';
import { renderProactiveness } from './sections/proactiveness.js';
import { renderRuntime } from './sections/runtime.js';
import { renderTaskManagement } from './sections/task-management.js';
import { renderPlanning, renderDeepPlanning } from './sections/planning.js';
import { renderConventions } from './sections/conventions.js';
import { renderToolCalling } from './sections/tool-calling.js';
import { renderExecution } from './sections/execution.js';
import { renderToolDefinitions } from './sections/tool-definitions.js';
import { renderComputerUse } from './sections/computer-use.js';
import { renderSkills } from './sections/skills.js';
import { renderSafety } from './sections/safety.js';
import { renderMemory } from './sections/memory.js';
import { renderComposio } from './sections/composio.js';

export class PromptAssembler {
  assemble(context: PromptAssemblyContext): ChatMessage[] {
    const sections = this.collectSections(context);
    const filtered = sections
      .filter((s) => s.modes.includes(context.mode))
      .sort((a, b) => a.priority - b.priority);

    const content = filtered.map((s) => s.content).join('\n\n---\n\n');

    return [{ role: 'system' as const, content }];
  }

  assembleText(context: PromptAssemblyContext): string {
    const messages = this.assemble(context);
    return typeof messages[0].content === 'string' ? messages[0].content : '';
  }

  private collectSections(context: PromptAssemblyContext): PromptSection[] {
    const sections: PromptSection[] = [
      renderIdentity(),
      renderProactiveness(),
      renderRuntime(context.runtime, context.budgetRemaining),
      renderSafety(context.securityPolicy),
      renderToolDefinitions(context.availableOperators, context.connectedMCPServers),
      renderToolCalling(),
    ];

    if (context.mode !== 'minimal') {
      sections.push(renderTaskManagement());
      sections.push(renderPlanning());
      sections.push(renderConventions());
      sections.push(renderExecution());
      sections.push(renderComputerUse());
      sections.push(
        renderSkills(
          context.skills,
          context.activeSkill
            ? {
                name: context.activeSkill.name,
                instructions: context.activeSkill.instructions,
                operators: context.activeSkill.operators,
                parameters: context.activeSkill.parameters,
              }
            : undefined,
        ),
      );
      sections.push(renderMemory(context.reflexionInsights, context.userPreferences));
      sections.push(renderComposio(context.connectedMCPServers));
    }

    if (context.mode === 'planning') {
      sections.push(renderDeepPlanning());
    }

    return sections;
  }
}
