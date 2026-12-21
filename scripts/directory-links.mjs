import { lookup } from "node:dns/promises";
import { request } from "node:https";
import { BlockList, isIPv4 } from "node:net";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { readDirectory } from "./validate.mjs";

// Keep this opt-in probe independent of MCP and the offline build.
const reserved = new BlockList();
for (const subnet of [
  "0.0.0.0/8",
  "10.0.0.0/8",
  "100.64.0.0/10",
  "127.0.0.0/8",
  "169.254.0.0/16",
  "172.16.0.0/12",
  "192.0.0.0/24",
  "192.0.2.0/24",
  "192.88.99.0/24",
  "192.168.0.0/16",
  "198.18.0.0/15",
  "198.51.100.0/24",
  "203.0.113.0/24",
  "224.0.0.0/4",
  "240.0.0.0/4",
]) {
  const [address, bits] = subnet.split("/");
  reserved.addSubnet(address, Number(bits));
}

export function publicUrl(raw) {
  const url = new URL(raw);
  const host = url.hostname;
  if (
    url.protocol !== "https:" ||
    url.username ||
    url.password ||
    url.port ||
    !host.includes(".") ||
    !/^[a-z0-9.-]+\.[a-z]{2,}$/.test(host) ||
    /\.(localhost|internal|local|home|lan|test|invalid|onion|example)$/.test(
      host,
    )
  ) {
    throw new Error(
      "Expected a public HTTPS hostname without credentials or a custom port",
    );
  }
  return url;
}

function head(url, address, signal) {
  return new Promise((accept, reject) => {
    const req = request(
      url,
      {
        method: "HEAD",
        agent: false,
        family: 4,
        signal,
        headers: { "user-agent": "DesignCore/1.0 (manual public link review)" },
        // Pin the checked IPv4 address while preserving TLS hostname verification.
        lookup: (_name, _opts, done) => done(null, address, 4),
      },
      (response) => {
        response.destroy();
        accept(response.statusCode);
      },
    );
    req.once("error", reject);
    req.end();
  });
}

export async function inspectLink(record, dns = lookup, probe = head) {
  const url = publicUrl(record.website);
  if (url.search)
    throw new Error("Review query parameters manually before any request");
  const answers = await dns(url.hostname, { family: 4, all: true });
  if (
    !answers.length ||
    answers.some(({ address }) => !isIPv4(address) || reserved.check(address))
  ) {
    throw new Error("No safe public IPv4 destination");
  }
  const status = await probe(
    url,
    answers[0].address,
    AbortSignal.timeout(8000),
  );
  const result =
    status === 404 || status === 410
      ? "possibly-missing"
      : status >= 300 && status < 400
        ? "redirect-review"
        : status >= 200 && status < 300
          ? "reachable"
          : "inconclusive";
  return {
    id: record.id,
    url: url.href,
    checked: new Date().toISOString(),
    status,
    result,
  };
}

if (resolve(process.argv[1] || ".") === fileURLToPath(import.meta.url)) {
  const ids = process.argv.slice(2);
  const record = readDirectory().resources.find((r) => r.id === ids[0]);
  if (ids.length !== 1 || !record) {
    console.error("Usage: npm run check-links -- <catalog-id>");
    process.exitCode = 2;
  } else {
    try {
      const report = await inspectLink(record);
      console.log(JSON.stringify(report));
      if (report.result !== "reachable") process.exitCode = 1;
    } catch (error) {
      console.error(
        JSON.stringify({
          id: record.id,
          result: "inconclusive",
          message: error.message,
        }),
      );
      process.exitCode = 1;
    }
  }
}
