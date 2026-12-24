import { DurableObject } from "cloudflare:workers";

import { type SearchLimits, takeSearch } from "./search-limit";

export class SearchLimiter extends DurableObject {
  take(ip: string, limits: SearchLimits): boolean {
    return takeSearch(
      (query, ...params) => this.ctx.storage.sql.exec(query, ...params).toArray(),
      ip,
      Date.now(),
      limits,
    );
  }
}
