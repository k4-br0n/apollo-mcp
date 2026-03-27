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

export function registerContactTools(server: McpServer, client: ApolloClient) {
  server.registerTool(
    'search_contacts',
    {
      title: 'Search Contacts',
      description:
        'Search contacts saved in your Apollo account (not the global database). Supports filtering by name, email, account, stage, and more.',
      inputSchema: {
        q_keywords: z.string().optional().describe('Keyword search across contact fields'),
        contact_emails: z.array(z.string()).optional().describe('Filter by specific email addresses'),
        account_id: z.string().optional().describe('Filter by account ID'),
        contact_stage_id: z.string().optional().describe('Filter by contact stage ID'),
        owner_id: z.string().optional().describe('Filter by owner (user) ID'),
        sort_by_field: z
          .string()
          .optional()
          .describe('Field to sort by (e.g. contact_last_activity_date)'),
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
        const result = await client.post('/contacts/search', params as Record<string, unknown>);
        return ok(result);
      } catch (e) {
        return err(e);
      }
    },
  );

  server.registerTool(
    'get_contact',
    {
      title: 'Get Contact',
      description: 'Retrieve a single contact by ID from your Apollo account.',
      inputSchema: {
        contact_id: z.string().describe('The Apollo contact ID'),
      },
      annotations: { readOnlyHint: true },
    },
    async ({ contact_id }) => {
      try {
        const result = await client.get(`/contacts/${contact_id}`);
        return ok(result);
      } catch (e) {
        return err(e);
      }
    },
  );

  server.registerTool(
    'create_contact',
    {
      title: 'Create Contact',
      description: 'Create a new contact in your Apollo account.',
      inputSchema: {
        first_name: z.string().describe('First name'),
        last_name: z.string().describe('Last name'),
        email: z.string().optional().describe('Email address'),
        title: z.string().optional().describe('Job title'),
        organization_name: z.string().optional().describe('Company name (creates/links organization)'),
        account_id: z.string().optional().describe('Apollo account ID to link this contact to'),
        contact_stage_id: z.string().optional().describe('Contact stage ID'),
        owner_id: z.string().optional().describe('User ID of the contact owner'),
        phone: z.string().optional().describe('Phone number'),
        website_url: z.string().optional().describe('Personal website URL'),
        linkedin_url: z.string().optional().describe('LinkedIn profile URL'),
        present_raw_address: z.string().optional().describe('Location (city, state, country)'),
        run_dedupe: z.boolean().optional().default(true).describe('Whether to run deduplication check'),
      },
    },
    async (params) => {
      try {
        const result = await client.post('/contacts', params as Record<string, unknown>);
        return ok(result);
      } catch (e) {
        return err(e);
      }
    },
  );

  server.registerTool(
    'update_contact',
    {
      title: 'Update Contact',
      description: 'Update an existing contact in your Apollo account.',
      inputSchema: {
        contact_id: z.string().describe('The Apollo contact ID to update'),
        first_name: z.string().optional().describe('First name'),
        last_name: z.string().optional().describe('Last name'),
        email: z.string().optional().describe('Email address'),
        title: z.string().optional().describe('Job title'),
        account_id: z.string().optional().describe('Apollo account ID'),
        contact_stage_id: z.string().optional().describe('Contact stage ID'),
        owner_id: z.string().optional().describe('User ID of the contact owner'),
        phone: z.string().optional().describe('Phone number'),
        linkedin_url: z.string().optional().describe('LinkedIn profile URL'),
        present_raw_address: z.string().optional().describe('Location'),
      },
    },
    async ({ contact_id, ...fields }) => {
      try {
        const result = await client.patch(`/contacts/${contact_id}`, fields as Record<string, unknown>);
        return ok(result);
      } catch (e) {
        return err(e);
      }
    },
  );

  server.registerTool(
    'bulk_create_contacts',
    {
      title: 'Bulk Create Contacts',
      description: 'Create multiple contacts at once in your Apollo account.',
      inputSchema: {
        contacts: z
          .array(
            z.object({
              first_name: z.string(),
              last_name: z.string(),
              email: z.string().optional(),
              title: z.string().optional(),
              organization_name: z.string().optional(),
              account_id: z.string().optional(),
              contact_stage_id: z.string().optional(),
              owner_id: z.string().optional(),
              phone: z.string().optional(),
              linkedin_url: z.string().optional(),
            }),
          )
          .describe('Array of contacts to create'),
      },
    },
    async ({ contacts }) => {
      try {
        const result = await client.post('/contacts/bulk_create', {
          contacts,
        } as Record<string, unknown>);
        return ok(result);
      } catch (e) {
        return err(e);
      }
    },
  );

  server.registerTool(
    'list_contact_stages',
    {
      title: 'List Contact Stages',
      description: 'List all available contact stages in your Apollo account.',
      inputSchema: {},
      annotations: { readOnlyHint: true },
    },
    async () => {
      try {
        const result = await client.get('/contact_stages');
        return ok(result);
      } catch (e) {
        return err(e);
      }
    },
  );
}
