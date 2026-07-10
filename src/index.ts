#!/usr/bin/env node

import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';
import { ApolloClient } from './client.js';
import { registerPeopleTools } from './tools/people.js';
import { registerOrganizationTools } from './tools/organizations.js';
import { registerContactTools } from './tools/contacts.js';
import { registerAccountTools } from './tools/accounts.js';
import { registerSequenceTools } from './tools/sequences.js';
import { registerDealTools } from './tools/deals.js';
import { registerTaskTools } from './tools/tasks.js';
import { registerAdminTools } from './tools/admin.js';
import { registerLabelTools } from './tools/labels.js';

const apiKey = process.env.APOLLO_API_KEY;
if (!apiKey) {
  console.error('Error: APOLLO_API_KEY environment variable is required.');
  console.error('Get your API key at: https://app.apollo.io/#/settings/integrations/api');
  process.exit(1);
}

const client = new ApolloClient(apiKey);

const server = new McpServer({
  name: 'apollo-mcp',
  version: '0.1.0',
});

registerPeopleTools(server, client);
registerOrganizationTools(server, client);
registerContactTools(server, client);
registerAccountTools(server, client);
registerSequenceTools(server, client);
registerDealTools(server, client);
registerTaskTools(server, client);
registerAdminTools(server, client);
registerLabelTools(server, client);

async function main() {
  const transport = new StdioServerTransport();
  await server.connect(transport);
  console.error('Apollo MCP server running on stdio');
}

main().catch((error) => {
  console.error('Fatal error:', error);
  process.exit(1);
});
