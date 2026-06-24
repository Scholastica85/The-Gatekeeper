declare module "pg" {
  import { EventEmitter } from "events";

  interface PoolConfig {
    connectionString?: string;
    ssl?: { rejectUnauthorized: boolean } | boolean;
    max?: number;
    idleTimeoutMillis?: number;
  }

  interface QueryResult<T = any> {
    rows: T[];
    rowCount: number;
    command: string;
    fields: { name: string }[];
  }

  interface PoolClient {
    query(text: string, params?: (string | number | boolean | null)[]): Promise<QueryResult>;
    release(err?: Error): void;
  }

  export class Pool extends EventEmitter {
    constructor(config?: PoolConfig);
    connect(): Promise<PoolClient>;
    query(text: string, params?: (string | number | boolean | null)[]): Promise<QueryResult>;
    end(): Promise<void>;
  }
}
