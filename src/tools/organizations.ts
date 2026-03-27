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

export function registerOrganizationTools(server: McpServer, client: ApolloClient) {
  server.registerTool(
    'search_organizations',
    {
      title: 'Search Organizations',
      description:
        "Search Apollo's database of companies. Returns firmographic data including headcount, industry, revenue, technologies, and more.",
      inputSchema: {
        q_organization_name: z.string().optional().describe('Company name keyword search'),
        organization_locations: z
          .array(z.string())
          .optional()
          .describe('Locations (e.g. ["San Francisco, CA", "United States"])'),
        organization_num_employees_ranges: z
          .array(z.string())
          .optional()
          .describe(
            'Employee count ranges (e.g. ["1,10", "11,50", "51,200", "201,500", "501,1000", "1001,5000"])',
          ),
        organization_industry_tag_ids: z
          .array(z.string())
          .optional()
          .describe('Apollo industry tag IDs to filter by'),
        q_keywords: z.string().optional().describe('Keyword search'),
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
        const result = await client.post('/mixed_companies/search', params as Record<string, unknown>);
        return ok(result);
      } catch (e) {
        return err(e);
      }
    },
  );

  server.registerTool(
    'enrich_organization',
    {
      title: 'Enrich Organization',
      description:
        'Enrich a company with full firmographic data: headcount, revenue, technologies, funding, location, and more. Consumes enrichment credits.',
      inputSchema: {
        domain: z.string().optional().describe('Company website domain (e.g. apollo.io)'),
        name: z.string().optional().describe('Company name'),
        organization_id: z.string().optional().describe("Apollo's internal organization ID"),
      },
      annotations: { readOnlyHint: true },
    },
    async (params) => {
      try {
        const result = await client.get('/organizations/enrich', params as Record<string, unknown>);
        return ok(result);
      } catch (e) {
        return err(e);
      }
    },
  );

  server.registerTool(
    'get_organization',
    {
      title: 'Get Organization',
      description:
        "Get complete information about an organization by its Apollo ID, including all firmographic data and related contacts.",
      inputSchema: {
        organization_id: z.string().describe("Apollo's internal organization ID"),
      },
      annotations: { readOnlyHint: true },
    },
    async ({ organization_id }) => {
      try {
        const result = await client.get(`/organizations/${organization_id}`);
        return ok(result);
      } catch (e) {
        return err(e);
      }
    },
  );

  server.registerTool(
    'get_organization_job_postings',
    {
      title: 'Get Organization Job Postings',
      description: "Retrieve active job postings for an organization. Useful for understanding a company's growth areas and hiring signals.",
      inputSchema: {
        organization_id: z.string().describe("Apollo's internal organization ID"),
      },
      annotations: { readOnlyHint: true },
    },
    async ({ organization_id }) => {
      try {
        const result = await client.get(`/organizations/${organization_id}/job_postings`);
        return ok(result);
      } catch (e) {
        return err(e);
      }
    },
  );
}
