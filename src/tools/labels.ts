import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { z } from 'zod';
import { ApolloClient } from '../client.js';

function ok(data: unknown) {
  return { content: [{ type: 'text' as const, text: JSON.stringify(data, null, 2) }] };
}

function err(error: unknown) {
  const message = error instanceof Error ? error.message : String(error);
  return { content: [{ type: 'text' as const, text: `Error: ${message}` }], isError: true };
}

export function registerLabelTools(server: McpServer, client: ApolloClient) {
  server.registerTool(
    'list_labels',
    {
      title: 'List Labels / Lists',
      description:
        'List all Apollo labels/lists in your account. Apollo models UI lists as labels with modalities such as contacts, accounts, and emailer_campaigns. Requires a master API key.',
      inputSchema: {
        modality: z
          .enum(['contacts', 'accounts', 'emailer_campaigns'])
          .optional()
          .describe('Optional client-side filter by label modality'),
      },
      annotations: { readOnlyHint: true },
    },
    async ({ modality }) => {
      try {
        const result = await client.get<unknown[]>('/labels');
        if (!modality) return ok(result);
        return ok(result.filter((label) => isRecord(label) && label.modality === modality));
      } catch (e) {
        return err(e);
      }
    },
  );
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}