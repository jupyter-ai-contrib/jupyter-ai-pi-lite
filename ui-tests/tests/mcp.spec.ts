/*
 * Copyright (c) Jupyter Development Team.
 * Distributed under the terms of the Modified BSD License.
 */

import { expect, galata, test } from '@jupyterlab/galata';
import { createChat, mockOpenRouter, removeAgentFiles } from './test-utils';

/**
 * No server listens there: the test mocks its requests.
 */
const MCP_URL = 'http://localhost:11436/mcp';

test.use({
  mockSettings: {
    ...galata.DEFAULT_SETTINGS,
    'jupyter-mcp-manager:manager': {
      mcpSettings: {
        mcp_servers: [{ name: 'test', type: 'http', url: MCP_URL }]
      }
    }
  }
});

test.describe('MCP', () => {
  test.beforeEach(async ({ page }) => {
    await removeAgentFiles(page);
    await mockOpenRouter(page);
  });

  test.afterEach(async ({ page }) => {
    await removeAgentFiles(page);
  });

  test('should list the tools of an HTTP server', async ({ page }) => {
    const methods: string[] = [];
    await page.route(MCP_URL, route => {
      const { id, method, params } = route.request().postDataJSON() ?? {};
      methods.push(method);
      const results: Record<string, unknown> = {
        initialize: {
          protocolVersion: params?.protocolVersion,
          capabilities: { tools: {} },
          serverInfo: { name: 'test', version: '1.0.0' }
        },
        'tools/list': {
          tools: [{ name: 'echo', inputSchema: { type: 'object' } }]
        }
      };
      return method in results
        ? route.fulfill({
            json: { jsonrpc: '2.0', id, result: results[method] }
          })
        : route.fulfill({ status: id === undefined ? 202 : 404 });
    });
    await createChat(page);

    await expect.poll(() => methods).toContain('tools/list');
  });
});
