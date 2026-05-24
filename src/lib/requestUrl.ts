export function buildAppUrl(request: Request, pathname: string) {
  const origin = request.headers.get("origin");
  if (origin) {
    return new URL(pathname, origin);
  }

  const forwardedHost = request.headers.get("x-forwarded-host");
  const host = forwardedHost || request.headers.get("host");
  const protocol = request.headers.get("x-forwarded-proto") || "http";

  if (host) {
    return new URL(`${protocol}://${host}${pathname}`);
  }

  return new URL(pathname, request.url);
}
