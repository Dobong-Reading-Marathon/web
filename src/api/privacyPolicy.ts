import { apiFetch } from "./client";

export type PolicyTextBlock = { type: "paragraph" | "item" | "note"; marker?: string | null; text: string };
export type PolicyArticleBlock = { type: "article"; title: string; icons?: string[] };
export type PolicyTableBlock = { type: "table"; columns: string[]; rows: string[][] };
export type PolicyLabelsBlock = { type: "labels"; title?: string; items: { icon: string; text: string }[] };
export type PolicyPreviousVersionsBlock = { type: "previousVersions"; title?: string };
export type PolicyBlock = PolicyTextBlock | PolicyArticleBlock | PolicyTableBlock | PolicyLabelsBlock | PolicyPreviousVersionsBlock;

export interface PrivacyPolicy {
  version: number;
  effectiveFrom: string;
  inEffect: boolean;
  blocks: PolicyBlock[];
}

export interface PrivacyPolicyVersion {
  version: number;
  effectiveFrom: string;
  current: boolean;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return Boolean(value && typeof value === "object" && !Array.isArray(value));
}

function normalizeBlocks(value: unknown): PolicyBlock[] {
  let blocks = value;
  if (typeof blocks === "string") {
    try { blocks = JSON.parse(blocks) as unknown; } catch { return []; }
  }
  if (!Array.isArray(blocks)) return [];

  return blocks.flatMap((raw): PolicyBlock[] => {
    if (!isRecord(raw) || typeof raw.type !== "string") return [];
    if (["paragraph", "item", "note"].includes(raw.type) && typeof raw.text === "string") {
      return [{ type: raw.type as PolicyTextBlock["type"], marker: typeof raw.marker === "string" ? raw.marker : null, text: raw.text }];
    }
    if (raw.type === "article" && typeof raw.title === "string") {
      return [{ type: "article", title: raw.title, icons: Array.isArray(raw.icons) ? raw.icons.filter((icon): icon is string => typeof icon === "string") : [] }];
    }
    if (raw.type === "table") {
      const columns = Array.isArray(raw.columns) ? raw.columns.map(String) : [];
      const rows = Array.isArray(raw.rows) ? raw.rows.map((row) => Array.isArray(row) ? row.map(String) : []) : [];
      return [{ type: "table", columns, rows }];
    }
    if (raw.type === "labels") {
      const items = Array.isArray(raw.items)
        ? raw.items.filter(isRecord).flatMap((item) => typeof item.icon === "string" && typeof item.text === "string" ? [{ icon: item.icon, text: item.text }] : [])
        : [];
      return [{ type: "labels", title: typeof raw.title === "string" ? raw.title : undefined, items }];
    }
    if (raw.type === "previousVersions") {
      return [{ type: "previousVersions", title: typeof raw.title === "string" ? raw.title : undefined }];
    }
    return [];
  });
}

function normalizePolicy(value: unknown): PrivacyPolicy {
  const body = isRecord(value) ? value : {};
  return {
    version: Number(body.version) || 0,
    effectiveFrom: String(body.effectiveFrom ?? ""),
    inEffect: body.inEffect !== false,
    blocks: normalizeBlocks(body.blocks),
  };
}

async function readError(response: Response) {
  try {
    const body = await response.json() as { message?: string };
    if (body.message) return body.message;
  } catch { /* The status-specific fallback is used when there is no JSON error body. */ }
  return response.status === 404
    ? "개인정보 처리방침을 찾을 수 없습니다."
    : "개인정보 처리방침을 불러오지 못했습니다. 잠시 후 다시 시도해 주세요.";
}

export async function getPrivacyPolicy(version?: number, signal?: AbortSignal): Promise<PrivacyPolicy> {
  const path = version == null ? "/api/privacy-policy" : `/api/privacy-policy/versions/${version}`;
  const response = await apiFetch(path, { signal }, { authenticated: false });
  if (!response.ok) throw new Error(await readError(response));
  return normalizePolicy(await response.json());
}

export async function getPrivacyPolicyVersions(signal?: AbortSignal): Promise<PrivacyPolicyVersion[]> {
  const response = await apiFetch("/api/privacy-policy/versions", { signal }, { authenticated: false });
  if (!response.ok) throw new Error(await readError(response));
  const body = await response.json() as unknown;
  return Array.isArray(body) ? body.filter(isRecord).flatMap((row) => {
    const version = Number(row.version);
    if (!Number.isFinite(version)) return [];
    return [{ version, effectiveFrom: String(row.effectiveFrom ?? ""), current: Boolean(row.current) }];
  }) : [];
}
