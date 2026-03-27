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

export function registerSequenceTools(server: McpServer, client: ApolloClient) {
  server.registerTool(
    'search_sequences',
    {
      title: 'Search Sequences',
      description:
        'Search for email sequences (campaigns) in your Apollo account. Requires a master API key.',
      inputSchema: {
        q_keywords: z.string().optional().describe('Keyword search in sequence name'),
        active: z.boolean().optional().describe('Filter by active/inactive status'),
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
        const result = await client.post('/emailer_campaigns/search', params as Record<string, unknown>);
        return ok(result);
      } catch (e) {
        return err(e);
      }
    },
  );

  server.registerTool(
    'add_contacts_to_sequence',
    {
      title: 'Add Contacts to Sequence',
      description:
        'Add one or more contacts to an Apollo sequence (email campaign). Requires a master API key.',
      inputSchema: {
        emailer_campaign_id: z.string().describe('The sequence (emailer campaign) ID'),
        contact_ids: z.array(z.string()).describe('Array of contact IDs to add to the sequence'),
        send_email_from_email_account_id: z
          .string()
          .optional()
          .describe('Email account ID to send from'),
        sequence_active_in_other_campaigns: z
          .boolean()
          .optional()
          .describe(
            'Whether to add contacts already active in other sequences (default: false)',
          ),
      },
    },
    async ({ emailer_campaign_id, ...body }) => {
      try {
        const result = await client.post(
          `/emailer_campaigns/${emailer_campaign_id}/add_contact_ids`,
          body as Record<string, unknown>,
        );
        return ok(result);
      } catch (e) {
        return err(e);
      }
    },
  );

  server.registerTool(
    'update_contact_sequence_status',
    {
      title: 'Update Contact Sequence Status',
      description:
        "Update a contact's status within a sequence (e.g. pause, resume, or finish them). Requires a master API key.",
      inputSchema: {
        emailer_campaign_id: z.string().describe('The sequence (emailer campaign) ID'),
        contact_id: z.string().describe('The contact ID'),
        status: z
          .enum(['active', 'paused', 'finished', 'bounced', 'not_sent'])
          .describe('New status for the contact in this sequence'),
      },
    },
    async ({ emailer_campaign_id, ...body }) => {
      try {
        const result = await client.post(
          `/emailer_campaigns/${emailer_campaign_id}/update_contact_status`,
          body as Record<string, unknown>,
        );
        return ok(result);
      } catch (e) {
        return err(e);
      }
    },
  );

  server.registerTool(
    'get_sequence_email_stats',
    {
      title: 'Get Sequence Email Stats',
      description:
        'Retrieve email performance statistics for a sequence: opens, clicks, replies, bounces, etc. Requires a master API key.',
      inputSchema: {
        emailer_campaign_id: z.string().describe('The sequence (emailer campaign) ID'),
      },
      annotations: { readOnlyHint: true },
    },
    async ({ emailer_campaign_id }) => {
      try {
        const result = await client.get(
          `/emailer_campaigns/${emailer_campaign_id}/email_stats`,
        );
        return ok(result);
      } catch (e) {
        return err(e);
      }
    },
  );

  server.registerTool(
    'activate_sequence',
    {
      title: 'Activate Sequence',
      description: 'Activate (enable) a sequence so it starts sending emails. Requires a master API key.',
      inputSchema: {
        emailer_campaign_id: z.string().describe('The sequence (emailer campaign) ID'),
      },
    },
    async ({ emailer_campaign_id }) => {
      try {
        const result = await client.post(`/emailer_campaigns/${emailer_campaign_id}/activate`);
        return ok(result);
      } catch (e) {
        return err(e);
      }
    },
  );

  server.registerTool(
    'deactivate_sequence',
    {
      title: 'Deactivate Sequence',
      description: 'Pause/deactivate a sequence to stop sending emails. Requires a master API key.',
      inputSchema: {
        emailer_campaign_id: z.string().describe('The sequence (emailer campaign) ID'),
      },
    },
    async ({ emailer_campaign_id }) => {
      try {
        const result = await client.post(
          `/emailer_campaigns/${emailer_campaign_id}/deactivate`,
        );
        return ok(result);
      } catch (e) {
        return err(e);
      }
    },
  );
}
