import { spawnSync } from 'node:child_process';
import { MongoMemoryReplSet } from 'mongodb-memory-server-core';

export async function createTestReplica() {
  const locator = spawnSync(process.platform === 'win32' ? 'where.exe' : 'which', ['mongod'], {
    encoding: 'utf8'
  });
  const binary =
    process.env.MONGOMS_SYSTEM_BINARY ||
    (locator.status === 0 ? locator.stdout.trim().split(/\r?\n/)[0] : '');
  const version = binary
    ? spawnSync(binary, ['--version'], { encoding: 'utf8' }).stdout?.match(/v(\d+\.\d+\.\d+)/)?.[1]
    : undefined;
  return MongoMemoryReplSet.create({
    replSet: { count: 1, storageEngine: 'wiredTiger' },
    ...(binary ? { binary: { systemBinary: binary, ...(version ? { version } : {}) } } : {})
  });
}
