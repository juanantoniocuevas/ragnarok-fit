import { env } from "cloudflare:workers";

type Env = { DB: D1; SETUP_CODE?: string };
export type D1Statement = {
  bind: (...values: unknown[]) => D1Statement;
  first: <T = any>() => Promise<T | null>;
  all: <T = any>() => Promise<{ results: T[] }>;
  run: () => Promise<{ meta: { changes: number } }>;
};
export type D1 = {
  prepare: (sql: string) => D1Statement;
  batch: (statements: D1Statement[]) => Promise<unknown>;
};

export const bindings = () => env as unknown as Env;

const stmt = (sql: string, args: unknown[]) => bindings().DB.prepare(sql).bind(...args);
export const one = <T = any>(sql: string, ...args: unknown[]) => stmt(sql, args).first<T>();
export const many = async <T = any>(sql: string, ...args: unknown[]) => (await stmt(sql, args).all<T>()).results;
export const exec = async (sql: string, ...args: unknown[]) => (await stmt(sql, args).run()).meta.changes;
export const now = () => new Date().toISOString();
