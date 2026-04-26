export function mapPagination(searchParams: URLSearchParams) {
  const parsedLimit = Number(searchParams.get("limit") ?? 20);
  const parsedOffset = Number(searchParams.get("offset") ?? 0);

  const limit = Number.isNaN(parsedLimit) ? 20 : Math.min(parsedLimit, 100);
  const offset = Number.isNaN(parsedOffset) ? 0 : Math.max(parsedOffset, 0);

  return { limit, offset };
}
