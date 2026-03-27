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

export function registerDealTools(server: McpServer, client: ApolloClient) {
  server.registerTool(
    'list_deals',
    {
      title: 'List Deals',
      description:
        'List all deals (opportunities) in your Apollo account. Requires a master API key.',
      inputSchema: {
        page: z.number().int().positive().optional().default(1).describe('Page number'),
        per_page: z
          .number()
          .int()
          .min(1)
          .max(100)
          .optional()
          .default(25)
          .describe('Results per page (max 100)'),
      },
      annotations: { readOnlyHint: true },
    },
    async (params) => {
      try {
        const result = await client.get('/opportunities/search', params as Record<string, unknown>);
        return ok(result);
      } catch (e) {
        return err(e);
      }
    },
  );

  server.registerTool(
    'get_deal',
    {
      title: 'Get Deal',
      description: 'Retrieve a single deal (opportunity) by ID. Requires a master API key.',
      inputSchema: {
        deal_id: z.string().describe('The Apollo opportunity/deal ID'),
      },
      annotations: { readOnlyHint: true },
    },
    async ({ deal_id }) => {
      try {
        const result = await client.get(`/opportunities/${deal_id}`);
        return ok(result);
      } catch (e) {
        return err(e);
      }
    },
  );

  server.registerTool(
    'create_deal',
    {
      title: 'Create Deal',
      description:
        'Create a new deal (opportunity) in your Apollo account. Requires a master API key.',
      inputSchema: {
        name: z.string().describe('Deal name'),
        amount: z.number().optional().describe('Deal value in dollars'),
        deal_stage_id: z.string().optional().describe('Deal stage ID'),
        account_id: z.string().optional().describe('Associated account ID'),
        contact_ids: z
          .array(z.string())
          .optional()
          .describe('Contact IDs associated with this deal'),
        owner_id: z.string().optional().describe('User ID of the deal owner'),
        close_date: z
          .string()
          .optional()
          .describe('Expected close date (ISO 8601, e.g. 2025-12-31)'),
        description: z.string().optional().describe('Deal description or notes'),
      },
    },
    async (params) => {
      try {
        const result = await client.post('/opportunities', params as Record<string, unknown>);
        return ok(result);
      } catch (e) {
        return err(e);
      }
    },
  );

  server.registerTool(
    'update_deal',
    {
      title: 'Update Deal',
      description:
        'Update an existing deal (opportunity) in your Apollo account. Requires a master API key.',
      inputSchema: {
        deal_id: z.string().describe('The Apollo opportunity/deal ID to update'),
        name: z.string().optional().describe('Deal name'),
        amount: z.number().optional().describe('Deal value in dollars'),
        deal_stage_id: z.string().optional().describe('Deal stage ID'),
        account_id: z.string().optional().describe('Associated account ID'),
        owner_id: z.string().optional().describe('User ID of the deal owner'),
        close_date: z.string().optional().describe('Expected close date (ISO 8601)'),
        description: z.string().optional().describe('Deal description or notes'),
      },
    },
    async ({ deal_id, ...fields }) => {
      try {
        const result = await client.patch(`/opportunities/${deal_id}`, fields as Record<string, unknown>);
        return ok(result);
      } catch (e) {
        return err(e);
      }
    },
  );

  server.registerTool(
    'list_deal_stages',
    {
      title: 'List Deal Stages',
      description:
        'List all deal stages configured in your Apollo account. Requires a master API key.',
      inputSchema: {},
      annotations: { readOnlyHint: true },
    },
    async () => {
      try {
        const result = await client.get('/deal_stages');
        return ok(result);
      } catch (e) {
        return err(e);
      }
    },
  );
}
