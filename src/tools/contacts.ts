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
        contact_label_ids: z
          .array(z.string())
          .optional()
          .describe('Filter by Apollo label/list IDs connected to contacts'),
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
        label_names: z
          .array(z.string())
          .optional()
          .describe('Apollo lists/labels to apply to the contact'),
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
        label_names: z
          .array(z.string())
          .optional()
          .describe(
            'Replace lists/labels this contact belongs to. Apollo overwrites existing contact labels when this is passed.',
          ),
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
              label_names: z.array(z.string()).optional(),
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
    'append_contact_labels',
    {
      title: 'Append Contact Labels',
      description:
        'Safely add Apollo lists/labels to an existing contact. Reads current labels first, merges by name, then updates label_names so existing labels are preserved.',
      inputSchema: {
        contact_id: z.string().describe('The Apollo contact ID to update'),
        label_names: z.array(z.string()).min(1).describe('Labels/lists to add to the contact'),
      },
    },
    async ({ contact_id, label_names }) => {
      try {
        const existing = await client.get<unknown>(`/contacts/${contact_id}`);
        const merged = mergeLabelNames(extractContactLabelNames(existing), label_names);
        const result = await client.patch(`/contacts/${contact_id}`, { label_names: merged });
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

function extractContactLabelNames(response: unknown): string[] {
  const root = isRecord(response) && isRecord(response.contact) ? response.contact : response;
  if (!isRecord(root) || !Array.isArray(root.labels)) return [];

  return root.labels
    .map((label) => (isRecord(label) && typeof label.name === 'string' ? label.name : undefined))
    .filter((name): name is string => Boolean(name));
}

function mergeLabelNames(existing: string[], additions: string[]): string[] {
  const seen = new Set<string>();
  const merged: string[] = [];
  for (const name of [...existing, ...additions]) {
    const trimmed = name.trim();
    const key = trimmed.toLowerCase();
    if (!trimmed || seen.has(key)) continue;
    seen.add(key);
    merged.push(trimmed);
  }
  return merged;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}
