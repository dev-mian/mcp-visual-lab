import { startHttpServer, startStdioServer } from './mcp/transports.js';

async function main(): Promise<void> {
  const transportMode = (process.env['MCP_TRANSPORT'] ?? 'stdio').toLowerCase();

  if (transportMode === 'http' || transportMode === 'streamable-http') {
    const rawPort = Number.parseInt(process.env['PORT'] ?? '3001', 10);
    const port = Number.isNaN(rawPort) ? 3001 : rawPort;
    const host = process.env['HOST'] ?? '0.0.0.0';

    const running = await startHttpServer({ port, host });

    const shutdown = async () => {
      console.error('[orders-mcp-server] Cerrando servidor HTTP...');
      await running.close();
      process.exit(0);
    };

    process.once('SIGINT', () => {
      void shutdown();
    });
    process.once('SIGTERM', () => {
      void shutdown();
    });
    return;
  }

  await startStdioServer();
}

void main().catch((error: unknown) => {
  console.error('[orders-mcp-server] Error fatal al iniciar:', error);
  process.exit(1);
});
