import { Database } from "bun:sqlite";
import { expect, test } from "bun:test";

import { takeSearch } from "./search-limit.ts";

const limiter = (limits) => {
  const db = new Database(":memory:");
  const exec = (query, ...params) => db.query(query).all(...params);
  return (ip, now) => takeSearch(exec, ip, now, limits);
};

test("limits each client per minute and resets in the next minute", () => {
  const take = limiter({ perMinute: 2, perDay: 100 });
  expect([take("a", 0), take("a", 1), take("a", 2), take("b", 3)]).toEqual([
    true,
    true,
    false,
    true,
  ]);
  expect(take("a", 60_000)).toBe(true);
});

test("caps all clients per day, ignores refused calls, and resets the next day", () => {
  const take = limiter({ perMinute: 1, perDay: 2 });
  expect([take("a", 0), take("a", 1), take("b", 2), take("c", 3)]).toEqual([
    true,
    false,
    true,
    false,
  ]);
  expect(take("c", 86_400_000)).toBe(true);
});
