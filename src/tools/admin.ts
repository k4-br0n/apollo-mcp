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

export function registerAdminTools(server: McpServer, client: ApolloClient) {
  server.registerTool(
    'get_users',
    {
      title: 'Get Users',
      description:
        'List all users in your Apollo organization. Useful for finding user IDs for owner assignment.',
      inputSchema: {},
      annotations: { readOnlyHint: true },
    },
    async () => {
      try {
        const result = await client.get('/users');
        return ok(result);
      } catch (e) {
        return err(e);
      }
    },
  );

  server.registerTool(
    'get_email_accounts',
    {
      title: 'Get Email Accounts',
      description:
        'List all connected email accounts in your Apollo organization. Use these IDs when adding contacts to sequences.',
      inputSchema: {},
      annotations: { readOnlyHint: true },
    },
    async () => {
      try {
        const result = await client.get('/email_accounts');
        return ok(result);
      } catch (e) {
        return err(e);
      }
    },
  );

  server.registerTool(
    'get_api_usage',
    {
      title: 'Get API Usage',
      description:
        'View your Apollo API usage statistics and rate limits per endpoint. Requires a master API key.',
      inputSchema: {
        start_time: z
          .string()
          .optional()
          .describe('Start of reporting period (ISO 8601 datetime)'),
        end_time: z
          .string()
          .optional()
          .describe('End of reporting period (ISO 8601 datetime)'),
      },
      annotations: { readOnlyHint: true },
    },
    async (params) => {
      try {
        const result = await client.post(
          '/usage_stats/api_usage_stats',
          params as Record<string, unknown>,
        );
        return ok(result);
      } catch (e) {
        return err(e);
      }
    },
  );

  server.registerTool(
    'get_custom_fields',
    {
      title: 'Get Custom Fields',
      description: 'List all custom fields defined in your Apollo account.',
      inputSchema: {
        resource_type: z
          .enum(['contact', 'account', 'opportunity'])
          .optional()
          .describe('Filter fields by resource type'),
      },
      annotations: { readOnlyHint: true },
    },
    async (params) => {
      try {
        const result = await client.get('/fields', params as Record<string, unknown>);
        return ok(result);
      } catch (e) {
        return err(e);
      }
    },
  );
}
