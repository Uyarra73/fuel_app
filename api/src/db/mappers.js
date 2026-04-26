export function mapPagination(searchParams) {
  const limit = Math.min(Number(searchParams.limit ?? 20), 100);
  const offset = Math.max(Number(searchParams.offset ?? 0), 0);

  return {
    limit: Number.isNaN(limit) ? 20 : limit,
    offset: Number.isNaN(offset) ? 0 : offset
  };
}
