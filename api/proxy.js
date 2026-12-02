export const config = {
  api: {
    bodyParser: false, // Critical: Prevent Vercel from mangling or dropping raw POST bytes
  },
};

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

  // Read the exact raw bytes sent by the WASM client
  let rawBody;
  if (req.method !== "GET" && req.method !== "HEAD") {
    const chunks = [];
    for await (const chunk of req) {
      chunks.push(chunk);
    }
    rawBody = Buffer.concat(chunks);
  }

  try {
    const upstream = await fetch(target, {
      method: req.method,
      headers: {
        "Content-Type": "application/x-www-form-urlencoded",
        "Accept": "*/*",
        "User-Agent": "",
      },
      body: rawBody && rawBody.length > 0 ? rawBody : undefined,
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
