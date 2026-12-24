export type SqlExec = (query: string, ...params: (string | number)[]) => Record<string, unknown>[];

export type SearchLimits = { perMinute: number; perDay: number };

/**
 * 送信元ごとの 1 分あたりと、全体の 1 日（UTC）あたりの両方を超えないときだけ 1 回分を数える。
 * 断った分は数えない。
 */
export function takeSearch(exec: SqlExec, ip: string, now: number, limits: SearchLimits): boolean {
  const minute = Math.floor(now / 60_000);
  const day = Math.floor(now / 86_400_000);
  exec("CREATE TABLE IF NOT EXISTS hits (ip TEXT PRIMARY KEY, minute INTEGER, n INTEGER)");
  exec("CREATE TABLE IF NOT EXISTS daily (day INTEGER PRIMARY KEY, n INTEGER)");
  exec("DELETE FROM hits WHERE minute < ?", minute);
  exec("DELETE FROM daily WHERE day < ?", day);

  const mine = Number(exec("SELECT n FROM hits WHERE ip = ?", ip)[0]?.n ?? 0);
  const total = Number(exec("SELECT n FROM daily WHERE day = ?", day)[0]?.n ?? 0);
  if (mine >= limits.perMinute || total >= limits.perDay) return false;

  exec("INSERT INTO hits VALUES (?, ?, 1) ON CONFLICT (ip) DO UPDATE SET n = n + 1", ip, minute);
  exec("INSERT INTO daily VALUES (?, 1) ON CONFLICT (day) DO UPDATE SET n = n + 1", day);
  return true;
}
