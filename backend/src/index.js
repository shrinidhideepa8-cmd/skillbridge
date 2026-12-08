import http from 'node:http';
import { config } from './config.js';
import { createApp } from './app.js';
import { migrate } from './db/migrate.js';
import { seedIfEmpty } from './db/seed.js';
import { attachChat } from './sockets/chat.js';

async function main() {
  await migrate();
  if (config.seedDemo) await seedIfEmpty();

  const server = http.createServer(createApp());
  attachChat(server, { origins: config.clientOrigins });

  server.listen(config.port, () => {
    console.log(`SkillBridge API listening on :${config.port}`);
  });
}

main().catch((err) => {
  console.error('Failed to start:', err);
  process.exit(1);
});
