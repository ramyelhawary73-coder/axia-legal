import crypto from "crypto";
import { tables } from "./mock-db/fixtures";
export { clientUuidMap, matterUuidMap } from "./mock-db/fixtures";

// Chainable mock builder to simulate Supabase queries in-memory
export class MockQueryBuilder {
  private tableName: string;
  private filters: { type: string; column: string; value: unknown; values?: unknown[] }[] = [];
  private orderings: { column: string; ascending: boolean }[] = [];
  private isSingle: boolean = false;
  private isMaybeSingle: boolean = false;
  private insertData: unknown = null;
  private updateData: Record<string, unknown> | null = null;

  constructor(tableName: string) {
    this.tableName = tableName;
  }

  select() {
    return this;
  }

  eq(column: string, value: unknown) {
    this.filters.push({ type: "eq", column, value });
    return this;
  }

  in(column: string, values: unknown[]) {
    this.filters.push({ type: "in", column, value: null, values });
    return this;
  }

  order(column: string, options?: { ascending?: boolean }) {
    this.orderings.push({ column, ascending: options?.ascending !== false });
    return this;
  }

  single() {
    this.isSingle = true;
    return this;
  }

  maybeSingle() {
    this.isMaybeSingle = true;
    return this;
  }

  insert(data: unknown) {
    this.insertData = data;
    return this;
  }

  update(data: Record<string, unknown>) {
    this.updateData = data;
    return this;
  }

  // Support thenable/Promise pattern so users can await the chain
  async then(
    resolve: (value: { data: unknown; error: unknown }) => void,
    reject?: (reason: unknown) => void,
  ) {
    try {
      const result = await this.execute();
      return resolve(result);
    } catch (err) {
      if (reject) return reject(err);
      throw err;
    }
  }

  private async execute() {
    const list = tables[this.tableName];
    if (!list) {
      return { data: null, error: { message: `Table ${this.tableName} not found in Mock DB` } };
    }

    if (this.insertData) {
      const itemsToInsert = Array.isArray(this.insertData) ? this.insertData : [this.insertData];
      const insertedRows: Record<string, unknown>[] = [];

      for (const item of itemsToInsert) {
        const newRow = {
          id: (item as { id?: string })?.id || crypto.randomUUID(),
          created_at: new Date().toISOString(),
          updated_at: new Date().toISOString(),
          ...(item as Record<string, unknown>),
        };
        list.push(newRow);
        insertedRows.push(newRow);
      }

      const returned = Array.isArray(this.insertData) ? insertedRows : insertedRows[0];
      return { data: returned, error: null };
    }

    if (this.updateData) {
      // Find matching items to update
      const matches = list.filter((item) => {
        return this.filters.every((filter) => {
          if (filter.type === "eq") {
            return item[filter.column] === filter.value;
          }
          if (filter.type === "in" && filter.values) {
            return filter.values.includes(item[filter.column]);
          }
          return true;
        });
      });

      for (const match of matches) {
        Object.assign(match, {
          ...this.updateData,
          updated_at: new Date().toISOString(),
        });
      }

      const returned = this.isSingle || this.isMaybeSingle ? (matches[0] || null) : matches;
      return { data: returned, error: null };
    }

    // Default SELECT operation
    const matches = list.filter((item) => {
      return this.filters.every((filter) => {
        if (filter.type === "eq") {
          return item[filter.column] === filter.value;
        }
        if (filter.type === "in" && filter.values) {
          return filter.values.includes(item[filter.column]);
        }
        return true;
      });
    });

    // Apply sorting
    for (const ord of this.orderings) {
      matches.sort((a, b) => {
        const valA = a[ord.column];
        const valB = b[ord.column];
        if (valA === valB) return 0;
        if (valA === null || valA === undefined) return 1;
        if (valB === null || valB === undefined) return -1;

        if (ord.ascending) {
          return String(valA) > String(valB) ? 1 : -1;
        } else {
          return String(valA) < String(valB) ? 1 : -1;
        }
      });
    }

    if (this.isSingle) {
      if (matches.length === 0) {
        return { data: null, error: { message: "Item not found" } };
      }
      return { data: matches[0], error: null };
    }

    if (this.isMaybeSingle) {
      return { data: matches[0] || null, error: null };
    }

    return { data: matches, error: null };
  }
}

// Complete mock client
export class MockSupabaseClient {
  from(tableName: string) {
    return new MockQueryBuilder(tableName);
  }

  auth = {
    async getClaims() {
      return {
        data: {
          claims: {
            sub: "mock-user-id",
            email: "staff.demo@example.invalid",
            full_name: "موظف تجريبي",
          },
        },
        error: null,
      };
    },
    async signInWithPassword() {
      return { data: { user: {} }, error: null };
    },
    async signOut() {
      return { error: null };
    },
  };
}

export function createMockSupabaseServerClient() {
  return new MockSupabaseClient();
}
