/** JSON-safe clone: BigInt → string, Decimal → string, Date → ISO. */
export function toJsonSafe<T = unknown>(v: unknown): T {
  return JSON.parse(JSON.stringify(v, (_k, x) => (typeof x === "bigint" ? x.toString() : x))) as T;
}
