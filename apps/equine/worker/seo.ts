/** robots.txt: everything may be crawled except the API. */
export function handleRobots(): Response {
  const body = ["User-agent: *", "Disallow: /api/", ""].join("\n");
  return new Response(body, { headers: { "content-type": "text/plain; charset=utf-8" } });
}
