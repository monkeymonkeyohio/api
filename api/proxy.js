export default async function handler(req, res) {
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader("Access-Control-Allow-Methods", "GET, POST, OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "*");

  if (req.method === "OPTIONS") {
    return res.status(200).end();
  }

  const target = req.query.url || req.query.quest;
  if (!target) {
    return res.status(400).send("Missing target url");
  }

  // Re-encode POST form body if Vercel parsed it
  let body;
  if (req.method !== "GET" && req.method !== "HEAD" && req.body) {
    body =
      typeof req.body === "string"
        ? req.body
        : new URLSearchParams(req.body).toString();
  }

  try {
    const upstream = await fetch(target, {
      method: req.method,
      headers: {
        "Content-Type":
          req.headers["content-type"] || "application/x-www-form-urlencoded",
        "Accept": "*/*",
        "User-Agent": "",
      },
      body,
    });

    const buffer = Buffer.from(await upstream.arrayBuffer());
    res.status(upstream.status);
    res.setHeader(
      "Content-Type",
      upstream.headers.get("content-type") || "text/plain; charset=utf-8"
    );
    return res.send(buffer);
  } catch (err) {
    return res.status(502).send("Proxy error: " + err.message);
  }
}
