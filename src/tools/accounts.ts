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

export function registerAccountTools(server: McpServer, client: ApolloClient) {
  server.registerTool(
    'search_accounts',
    {
      title: 'Search Accounts',
      description:
        'Search accounts (companies) saved in your Apollo account. Distinct from the global organization search.',
      inputSchema: {
        q_keywords: z.string().optional().describe('Keyword search across account fields'),
        account_stage_id: z.string().optional().describe('Filter by account stage ID'),
        owner_id: z.string().optional().describe('Filter by account owner user ID'),
        sort_by_field: z.string().optional().describe('Field to sort by'),
        sort_ascending: z.boolean().optional().describe('Sort direction (true = ascending)'),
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
        const result = await client.post('/accounts/search', params as Record<string, unknown>);
        return ok(result);
      } catch (e) {
        return err(e);
      }
    },
  );

  server.registerTool(
    'get_account',
    {
      title: 'Get Account',
      description: 'Retrieve a single account by ID from your Apollo account.',
      inputSchema: {
        account_id: z.string().describe('The Apollo account ID'),
      },
      annotations: { readOnlyHint: true },
    },
    async ({ account_id }) => {
      try {
        const result = await client.get(`/accounts/${account_id}`);
        return ok(result);
      } catch (e) {
        return err(e);
      }
    },
  );

  server.registerTool(
    'create_account',
    {
      title: 'Create Account',
      description: 'Create a new account (company) in your Apollo account.',
      inputSchema: {
        name: z.string().describe('Company name'),
        domain: z.string().optional().describe('Company website domain (e.g. acme.com)'),
        phone_number: z.string().optional().describe('Main phone number'),
        raw_address: z.string().optional().describe('Address or location'),
        industry: z.string().optional().describe('Industry'),
        num_employees: z.number().optional().describe('Number of employees'),
        account_stage_id: z.string().optional().describe('Account stage ID'),
        owner_id: z.string().optional().describe('User ID of the account owner'),
        annual_revenue: z.number().optional().describe('Annual revenue in dollars'),
        linkedin_url: z.string().optional().describe('LinkedIn company page URL'),
        website_url: z.string().optional().describe('Website URL'),
      },
    },
    async (params) => {
      try {
        const result = await client.post('/accounts', params as Record<string, unknown>);
        return ok(result);
      } catch (e) {
        return err(e);
      }
    },
  );

  server.registerTool(
    'update_account',
    {
      title: 'Update Account',
      description: 'Update an existing account in your Apollo account.',
      inputSchema: {
        account_id: z.string().describe('The Apollo account ID to update'),
        name: z.string().optional().describe('Company name'),
        domain: z.string().optional().describe('Company website domain'),
        phone_number: z.string().optional().describe('Main phone number'),
        raw_address: z.string().optional().describe('Address or location'),
        industry: z.string().optional().describe('Industry'),
        num_employees: z.number().optional().describe('Number of employees'),
        account_stage_id: z.string().optional().describe('Account stage ID'),
        owner_id: z.string().optional().describe('User ID of the account owner'),
        annual_revenue: z.number().optional().describe('Annual revenue in dollars'),
        linkedin_url: z.string().optional().describe('LinkedIn company page URL'),
      },
    },
    async ({ account_id, ...fields }) => {
      try {
        const result = await client.patch(`/accounts/${account_id}`, fields as Record<string, unknown>);
        return ok(result);
      } catch (e) {
        return err(e);
      }
    },
  );

  server.registerTool(
    'list_account_stages',
    {
      title: 'List Account Stages',
      description: 'List all available account stages in your Apollo account.',
      inputSchema: {},
      annotations: { readOnlyHint: true },
    },
    async () => {
      try {
        const result = await client.get('/account_stages');
        return ok(result);
      } catch (e) {
        return err(e);
      }
    },
  );
}
