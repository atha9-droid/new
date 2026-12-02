import crypto from 'node:crypto';
import { store } from '../database/store.ts';
import { ALL_RETAILER_ADAPTERS } from '../integrations/retailers.ts';
import type { SyncLogEntry } from '../../shared/types.ts';

export async function runRetailerSyncJob(
  jobType: SyncLogEntry['jobType'] = 'PRICE_SYNC'
): Promise<SyncLogEntry[]> {
  const createdLogs: SyncLogEntry[] = [];

  for (const adapter of ALL_RETAILER_ADAPTERS) {
    const retailer = store.retailers.find((r) => r.slug === adapter.slug);
    if (!retailer || !retailer.isEnabled) continue;

    const startedAt = new Date().toISOString();
    const result = await adapter.syncCatalog();
    const completedAt = new Date().toISOString();

    retailer.isConnected = result.connected;
    if (result.connected) {
      retailer.lastVerifiedAt = completedAt;
    }

    const log: SyncLogEntry = {
      id: `sync-${crypto.randomUUID().slice(0, 10)}`,
      retailerSlug: adapter.slug,
      retailerName: adapter.name,
      jobType,
      status: result.connected ? 'SUCCESS' : 'DISCONNECTED',
      itemsChecked: result.itemsChecked,
      itemsUpdated: result.itemsUpdated,
      errorsCount: 0,
      message: result.message,
      startedAt,
      completedAt,
    };

    store.syncLogs.unshift(log);
    createdLogs.push(log);
  }

  // Cap in-memory sync log history
  if (store.syncLogs.length > 50) {
    store.syncLogs.length = 50;
  }

  return createdLogs;
}

// Standalone Render worker entry point when executed directly via `tsx server/jobs/syncWorker.ts`
const isDirectExecution =
  typeof process !== 'undefined' &&
  process.argv[1] &&
  process.argv[1].endsWith('syncWorker.ts');

if (isDirectExecution) {
  console.log('[ZanFest Sync Worker] Starting scheduled retailer synchronization check...');
  runRetailerSyncJob('PRICE_SYNC')
    .then((logs) => {
      console.log(`[ZanFest Sync Worker] Completed ${logs.length} retailer checks.`);
      for (const l of logs) {
        console.log(` - ${l.retailerName}: ${l.status} (${l.message})`);
      }
    })
    .catch((err) => {
      console.error('[ZanFest Sync Worker] Sync error:', err);
      process.exitCode = 1;
    });
}
