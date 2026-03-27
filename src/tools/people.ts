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

export function registerPeopleTools(server: McpServer, client: ApolloClient) {
  server.registerTool(
    'search_people',
    {
      title: 'Search People',
      description:
        "Search Apollo's database of 275M+ people. Returns profile data without email/phone — use enrich_person to reveal contact info. Requires a master API key.",
      inputSchema: {
        q_keywords: z.string().optional().describe('Keyword search across all fields'),
        name: z.string().optional().describe('Full name'),
        first_name: z.string().optional().describe('First name'),
        last_name: z.string().optional().describe('Last name'),
        email: z.string().optional().describe('Email address'),
        linkedin_url: z.string().optional().describe('LinkedIn profile URL'),
        domain: z.string().optional().describe('Company domain (e.g. apollo.io)'),
        q_organization_name: z.string().optional().describe('Company name keyword search'),
        organization_ids: z
          .array(z.string())
          .optional()
          .describe('Filter by Apollo organization IDs'),
        person_titles: z
          .array(z.string())
          .optional()
          .describe('Job titles to filter by (e.g. ["CEO", "VP of Sales"])'),
        person_seniorities: z
          .array(
            z.enum([
              'owner',
              'founder',
              'c_suite',
              'partner',
              'vp',
              'head',
              'director',
              'manager',
              'senior',
              'entry',
              'intern',
            ]),
          )
          .optional()
          .describe('Seniority levels to filter by'),
        person_departments: z
          .array(
            z.enum([
              'engineering',
              'finance',
              'human_resources',
              'legal',
              'marketing',
              'operations',
              'product_management',
              'sales',
              'support',
            ]),
          )
          .optional()
          .describe('Departments to filter by'),
        person_locations: z
          .array(z.string())
          .optional()
          .describe('Locations to filter by (e.g. ["San Francisco, CA", "New York, NY"])'),
        organization_locations: z
          .array(z.string())
          .optional()
          .describe('Company locations to filter by'),
        organization_num_employees_ranges: z
          .array(z.string())
          .optional()
          .describe(
            'Employee count ranges (e.g. ["1,10", "11,50", "51,200", "201,500", "501,1000", "1001,5000", "5001,10000", "10001,"])',
          ),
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
        const result = await client.post('/mixed_people/api_search', params as Record<string, unknown>);
        return ok(result);
      } catch (e) {
        return err(e);
      }
    },
  );

  server.registerTool(
    'enrich_person',
    {
      title: 'Enrich Person',
      description:
        'Match and enrich a person using any available identifier (email, LinkedIn URL, name + company, etc.). Can reveal personal email addresses. Consumes enrichment credits.',
      inputSchema: {
        first_name: z.string().optional().describe('First name'),
        last_name: z.string().optional().describe('Last name'),
        name: z.string().optional().describe('Full name'),
        email: z.string().optional().describe('Email address'),
        hashed_email: z
          .string()
          .optional()
          .describe('MD5 or SHA-256 hash of the email address'),
        linkedin_url: z.string().optional().describe('LinkedIn profile URL'),
        domain: z
          .string()
          .optional()
          .describe('Company domain — combine with name for best results'),
        organization_name: z.string().optional().describe('Company name'),
        reveal_personal_emails: z
          .boolean()
          .optional()
          .describe('Whether to attempt revealing personal email addresses'),
        reveal_phone_number: z
          .boolean()
          .optional()
          .describe('Whether to reveal phone number (requires webhook_url)'),
        webhook_url: z
          .string()
          .optional()
          .describe('Webhook URL to receive results for phone number reveal'),
      },
      annotations: { readOnlyHint: true },
    },
    async (params) => {
      try {
        const result = await client.post('/people/match', params as Record<string, unknown>);
        return ok(result);
      } catch (e) {
        return err(e);
      }
    },
  );

  server.registerTool(
    'bulk_enrich_people',
    {
      title: 'Bulk Enrich People',
      description:
        'Enrich up to 10 people in a single request. Each record needs at least one identifier. Consumes enrichment credits per matched record.',
      inputSchema: {
        details: z
          .array(
            z.object({
              first_name: z.string().optional(),
              last_name: z.string().optional(),
              name: z.string().optional(),
              email: z.string().optional(),
              hashed_email: z.string().optional(),
              linkedin_url: z.string().optional(),
              domain: z.string().optional(),
              organization_name: z.string().optional(),
            }),
          )
          .max(10)
          .describe('Array of up to 10 people to enrich'),
        reveal_personal_emails: z
          .boolean()
          .optional()
          .describe('Whether to attempt revealing personal email addresses'),
      },
      annotations: { readOnlyHint: true },
    },
    async (params) => {
      try {
        const result = await client.post('/people/bulk_match', params as Record<string, unknown>);
        return ok(result);
      } catch (e) {
        return err(e);
      }
    },
  );
}
