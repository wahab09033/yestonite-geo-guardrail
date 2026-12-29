import http from "node:http";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import {
  applyModerationAction,
  BurstSimulateSchema,
  evaluateFirstMessageBurst,
  GeoQuerySchema,
  ModerationActionSchema,
  runGeoQuery,
  SCENARIOS,
  type ScenarioId,
} from "./engine.js";
import {
  applySecurityHeaders,
  assertNoPrototypePollution,
  assertSameOrigin,
  HttpError,
  readRawBody,
} from "./security.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));

function resolvePublicHtmlPath(): string {
  const candidates = [
    path.resolve(__dirname, "../public/index.html"),
    path.resolve(process.cwd(), "public/index.html"),
  ];
  for (const candidate of candidates) {
    if (fs.existsSync(candidate)) return candidate;
  }
  throw new HttpError(500, "UI shell not found.");
}

function sendJson(res: http.ServerResponse, status: number, payload: unknown): void {
  const body = JSON.stringify(payload);
  res.writeHead(status, {
    "Content-Type": "application/json; charset=utf-8",
    "Cache-Control": "no-store",
  });
  res.end(body);
}

async function parseJsonBody(req: http.IncomingMessage & { body?: unknown }): Promise<unknown> {
  if (req.body !== undefined) {
    assertNoPrototypePollution(JSON.stringify(req.body));
    return req.body;
  }
  const raw = await readRawBody(req);
  assertNoPrototypePollution(raw);
  return raw ? JSON.parse(raw) : {};
}

export default async function handleRequest(
  req: http.IncomingMessage & { body?: unknown },
  res: http.ServerResponse
): Promise<void> {
  applySecurityHeaders(res);

  try {
    const rawUrl = req.url ?? "/";
    if (rawUrl.includes("..") || rawUrl.toLowerCase().includes("%2e%2e")) {
      throw new HttpError(400, "Invalid request path.");
    }
    const url = new URL(rawUrl, `http://${req.headers.host ?? "127.0.0.1"}`);
    const pathname = url.pathname;

    if ((req.method === "GET" || req.method === "HEAD") && pathname === "/") {
      const html = fs.readFileSync(resolvePublicHtmlPath(), "utf8");
      res.writeHead(200, {
        "Content-Type": "text/html; charset=utf-8",
        "Cache-Control": "no-store",
      });
      res.end(req.method === "HEAD" ? "" : html);
      return;
    }

    if (req.method === "GET" && pathname === "/api/state") {
      const initial = runGeoQuery({
        scenario: "london",
        radiusKm: 15,
        sort: "out_tonight",
        rateLimitPerMin: 5,
      });
      return sendJson(res, 200, {
        scenarios: Object.values(SCENARIOS).map((s) => ({
          id: s.id,
          title: s.title,
          subtitle: s.subtitle,
        })),
        result: initial,
      });
    }

    if (req.method === "POST" && pathname === "/api/geo-query") {
      assertSameOrigin(req);
      const bodyObj = await parseJsonBody(req);
      const parsed = GeoQuerySchema.safeParse(bodyObj);
      if (!parsed.success) {
        throw new HttpError(400, parsed.error.issues.map((i) => i.message).join("; "));
      }
      const result = runGeoQuery(parsed.data);
      return sendJson(res, 200, { result });
    }

    if (req.method === "POST" && pathname === "/api/messages/simulate-burst") {
      assertSameOrigin(req);
      const bodyObj = await parseJsonBody(req);
      const parsed = BurstSimulateSchema.safeParse(bodyObj);
      if (!parsed.success) {
        throw new HttpError(400, parsed.error.issues.map((i) => i.message).join("; "));
      }
      const evaluation = evaluateFirstMessageBurst(parsed.data);
      return sendJson(res, evaluation.httpStatus, { evaluation });
    }

    if (req.method === "POST" && pathname === "/api/moderation/action") {
      assertSameOrigin(req);
      const bodyObj = (await parseJsonBody(req)) as Record<string, unknown>;
      const scenarioRaw = bodyObj?.scenario;
      const scenario: ScenarioId =
        scenarioRaw === "nyc" || scenarioRaw === "spam" ? scenarioRaw : "london";
      const parsed = ModerationActionSchema.safeParse(bodyObj);
      if (!parsed.success) {
        throw new HttpError(400, parsed.error.issues.map((i) => i.message).join("; "));
      }
      const outcome = applyModerationAction(scenario, parsed.data);
      return sendJson(res, 200, { outcome });
    }

    return sendJson(res, 404, { error: "Not found." });
  } catch (err) {
    if (err instanceof HttpError) {
      return sendJson(res, err.status, { error: err.message });
    }
    return sendJson(res, 500, { error: "Internal server error." });
  }
}

export function createYesToniteServer(): http.Server {
  return http.createServer(handleRequest);
}

const port = Number(process.env.PORT ?? 3470);
if (
  !process.env.VERCEL &&
  (import.meta.url === `file://${process.argv[1]}` ||
    process.argv[1]?.endsWith("server.ts"))
) {
  const server = createYesToniteServer();
  server.listen(port, "127.0.0.1", () => {
    console.log(`YesTonite Guardrail Workbench listening at http://127.0.0.1:${port}`);
  });
}
