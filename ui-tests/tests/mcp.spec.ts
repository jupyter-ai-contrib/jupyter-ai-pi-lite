/*
 * Copyright (c) Jupyter Development Team.
 * Distributed under the terms of the Modified BSD License.
 */

import { expect, galata, test } from '@jupyterlab/galata';
import {
  createChat,
  CUSTOM_PROVIDER,
  mockModel,
  mockOpenRouter,
  removeAgentFiles,
  sendMessage
} from './test-utils';

/**
 * No server listens there: the test mocks its requests.
 */
const MCP_URL = 'http://localhost:11436/mcp';

test.use({
  mockSettings: {
    ...galata.DEFAULT_SETTINGS,
    ...CUSTOM_PROVIDER.settings,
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

  test('should call a tool of an HTTP server', async ({ page }) => {
    await page.route(MCP_URL, route => {
      const request = route.request();
      if (request.method() !== 'POST') {
        return route.fulfill({ status: 405 });
      }
      const { id, method, params } = request.postDataJSON();
      const results: Record<string, unknown> = {
        initialize: {
          protocolVersion: params?.protocolVersion,
          capabilities: { tools: {} },
          serverInfo: { name: 'test', version: '1.0.0' }
        },
        'tools/list': {
          tools: [{ name: 'echo', inputSchema: { type: 'object' } }]
        },
        'tools/call': {
          content: [{ type: 'text', text: 'Hello from the server.' }]
        }
      };
      return method in results
        ? route.fulfill({
            json: { jsonrpc: '2.0', id, result: results[method] }
          })
        : route.fulfill({ status: 202 });
    });
    const requests = await mockModel(
      page,
      [{ tool: 'mcp__test__echo', args: {} }, 'I called the tool.'],
      CUSTOM_PROVIDER.baseUrl
    );
    const listed = page.waitForResponse(
      response =>
        response.url() === MCP_URL &&
        response.request().postDataJSON()?.method === 'tools/list'
    );
    const chat = await createChat(page);
    await listed;

    await sendMessage(chat, 'Call the tool');
    await chat.getByRole('button', { name: 'Allow', exact: true }).click();

    await expect(chat.locator('.jp-chat-rendered-message').last()).toHaveText(
      'I called the tool.'
    );
    expect(requests[1].messages.at(-1)).toMatchObject({
      role: 'tool',
      content: 'Hello from the server.'
    });
  });
});
