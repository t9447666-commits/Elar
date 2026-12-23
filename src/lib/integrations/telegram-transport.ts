import dns from "node:dns";
import https from "node:https";
import { SocksProxyAgent } from "socks-proxy-agent";

dns.setDefaultResultOrder("ipv4first");

let cachedAgentUrl = "";
let cachedAgent: SocksProxyAgent | undefined;

function getSocksAgent(): SocksProxyAgent | undefined {
  const raw = process.env.TELEGRAM_SOCKS5_PROXY?.trim();
  if (!raw) return undefined;
  // socks5h:// передает DNS-резолвинг api.telegram.org на сторону прокси (аналог curl --socks5-hostname)
  const normalized = raw.startsWith("socks5://")
    ? raw.replace(/^socks5:\/\//i, "socks5h://")
    : raw.startsWith("socks")
      ? raw
      : `socks5h://${raw}`;
  if (cachedAgent && cachedAgentUrl === normalized) {
    return cachedAgent;
  }
  cachedAgentUrl = normalized;
  cachedAgent = new SocksProxyAgent(normalized);
  return cachedAgent;
}

export async function telegramApiRequest<T>(
  token: string,
  method: string,
  body?: Record<string, unknown>,
  timeoutMs = 30000
): Promise<T> {
  const agent = getSocksAgent();
  const payload = body ? JSON.stringify(body) : "{}";
  const url = `https://api.telegram.org/bot${token}/${method}`;

  return new Promise<T>((resolve, reject) => {
    const req = https.request(
      url,
      {
        method: "POST",
        agent,
        timeout: timeoutMs,
        headers: {
          "Content-Type": "application/json",
          "Content-Length": Buffer.byteLength(payload),
        },
      },
      (res) => {
        const chunks: Buffer[] = [];
        res.on("data", (c: Buffer) => chunks.push(c));
        res.on("end", () => {
          const raw = Buffer.concat(chunks).toString("utf-8");
          try {
            const json = JSON.parse(raw) as {
              ok: boolean;
              result: T;
              description?: string;
            };
            if (!json.ok) {
              reject(
                new Error(`TG_${method}: ${json.description || `HTTP_${res.statusCode}`}`)
              );
              return;
            }
            resolve(json.result);
          } catch (err) {
            reject(err);
          }
        });
      }
    );

    req.on("timeout", () => {
      req.destroy(new Error(`TG_${method}_TIMEOUT`));
    });
    req.on("error", (err) => reject(err));
    req.write(payload);
    req.end();
  });
}

export async function telegramDownloadText(
  token: string,
  filePath: string,
  timeoutMs = 15000
): Promise<string> {
  const agent = getSocksAgent();
  const url = `https://api.telegram.org/file/bot${token}/${filePath}`;

  return new Promise<string>((resolve, reject) => {
    const req = https.request(
      url,
      { method: "GET", agent, timeout: timeoutMs },
      (res) => {
        if ((res.statusCode ?? 500) >= 400) {
          resolve("");
          return;
        }
        const chunks: Buffer[] = [];
        res.on("data", (c: Buffer) => chunks.push(c));
        res.on("end", () => resolve(Buffer.concat(chunks).toString("utf-8")));
      }
    );
    req.on("timeout", () => req.destroy(new Error("TG_DOWNLOAD_TIMEOUT")));
    req.on("error", (err) => reject(err));
    req.end();
  });
}
