/**
 * Where a visit comes from, to the level of a city: what the host works out
 * from the request, handed back to the page. No address is read or kept.
 */
export function GET(request: Request): Response {
  const read = (name: string): string => {
    const value = request.headers.get(name) ?? '';

    try {
      // Names with accents travel percent-encoded.
      return decodeURIComponent(value);
    } catch {
      return value;
    }
  };

  return Response.json(
    {
      city: read('x-vercel-ip-city'),
      region: read('x-vercel-ip-country-region'),
      country: read('x-vercel-ip-country'),
      zone: read('x-vercel-ip-timezone'),
    },
    { headers: { 'cache-control': 'private, no-store' } },
  );
}
