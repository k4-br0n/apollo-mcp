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

export function registerTaskTools(server: McpServer, client: ApolloClient) {
  server.registerTool(
    'search_tasks',
    {
      title: 'Search Tasks',
      description:
        'Search for tasks in your Apollo account. Requires a master API key.',
      inputSchema: {
        open_factor_names: z
          .array(z.enum(['call', 'email', 'action_item', 'linkedin']))
          .optional()
          .describe('Filter by task type'),
        contact_id: z.string().optional().describe('Filter tasks by contact ID'),
        account_id: z.string().optional().describe('Filter tasks by account ID'),
        owner_id: z.string().optional().describe('Filter tasks by owner (user) ID'),
        due_today: z.boolean().optional().describe('Show only tasks due today'),
        overdue: z.boolean().optional().describe('Show only overdue tasks'),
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
        const result = await client.post('/tasks/search', params as Record<string, unknown>);
        return ok(result);
      } catch (e) {
        return err(e);
      }
    },
  );

  server.registerTool(
    'create_tasks',
    {
      title: 'Create Tasks',
      description:
        'Create one or more tasks in your Apollo account. Requires a master API key.',
      inputSchema: {
        tasks: z
          .array(
            z.object({
              user_id: z.string().describe('User ID the task is assigned to'),
              status: z
                .enum(['scheduled', 'completed'])
                .optional()
                .default('scheduled')
                .describe('Task status'),
              type: z
                .enum(['call', 'email', 'action_item', 'linkedin'])
                .describe('Type of task'),
              priority: z
                .enum(['high', 'medium', 'low'])
                .optional()
                .describe('Task priority'),
              due_at: z
                .string()
                .optional()
                .describe('Due date/time in ISO 8601 format'),
              note: z.string().optional().describe('Task note or description'),
              contact_ids: z
                .array(z.string())
                .optional()
                .describe('Contact IDs associated with this task'),
              account_id: z.string().optional().describe('Account ID associated with this task'),
            }),
          )
          .describe('Array of tasks to create'),
      },
    },
    async ({ tasks }) => {
      try {
        const result = await client.post('/tasks/bulk_create', {
          tasks,
        } as Record<string, unknown>);
        return ok(result);
      } catch (e) {
        return err(e);
      }
    },
  );
}
