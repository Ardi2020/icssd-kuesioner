import { neon } from '@neondatabase/serverless';
import { drizzle } from 'drizzle-orm/neon-http';
import * as schema from './schema';

type DbInstance = ReturnType<typeof drizzle<typeof schema>>;

let _db: DbInstance | undefined;

function getInstance(): DbInstance {
  if (!_db) {
    const url = process.env.DATABASE_URL;
    if (!url) throw new Error('[db] DATABASE_URL environment variable is not set');
    _db = drizzle(neon(url), { schema });
  }
  return _db;
}

// Proxy so callers can write `db.select()` etc. without calling a getter function.
// Initialization is deferred until the first actual DB call (inside a request handler).
export const db = new Proxy({} as DbInstance, {
  get(_, prop: string | symbol) {
    return getInstance()[prop as keyof DbInstance];
  },
});

export { schema };
