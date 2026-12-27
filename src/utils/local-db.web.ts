/**
 * Web has no native SQLite. The scan/outbox features are native-only; the
 * web build only needs the module to resolve. Every caller guards on Platform
 * before opening the database.
 */
export function getDatabase(): Promise<never> {
  return Promise.reject(new Error('SQLite lokal tidak tersedia di web.'));
}
