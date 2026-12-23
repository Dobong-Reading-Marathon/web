import { apiFetch } from "./client";

export interface PrivacyPolicySection {
  title: string;
  body: string;
}

export interface PrivacyPolicy {
  version: number;
  effectiveFrom: string;
  sections: PrivacyPolicySection[];
}

type PolicyBlock = { type?: string; title?: string; text?: string; columns?: string[]; rows?: unknown[][] };

export function normalizePrivacyPolicy(value: unknown): PrivacyPolicy {
  const body = value && typeof value === "object" ? value as Record<string, unknown> : {};
  if (Array.isArray(body.sections)) {
    return {
      version: Number(body.version) || 0,
      effectiveFrom: String(body.effectiveFrom ?? ""),
      sections: body.sections.filter((item): item is PrivacyPolicySection => Boolean(item && typeof item === "object" && "title" in item && "body" in item)),
    };
  }

  const blocks: PolicyBlock[] = Array.isArray(body.blocks) ? body.blocks as PolicyBlock[] : [];
  const sections: PrivacyPolicySection[] = [];
  let current: PrivacyPolicySection = { title: "개인정보 처리방침", body: "" };
  for (const block of blocks) {
    if (block.type === "article" && block.title) {
      if (current.body) sections.push(current);
      current = { title: block.title, body: "" };
    } else if ((block.type === "paragraph" || block.type === "note") && typeof block.text === "string") {
      current.body += `${current.body ? "\n\n" : ""}${block.text}`;
    } else if (block.type === "table" && Array.isArray(block.rows)) {
      const tableText = block.rows.map((row) => row.map(String).join(" · ")).join("\n");
      current.body += `${current.body ? "\n\n" : ""}${tableText}`;
    } else if (block.type === "previousVersions") {
      current.body += `${current.body ? "\n\n" : ""}이전 처리방침은 도서관에 문의해 주세요.`;
    }
  }
  if (current.body) sections.push(current);
  return { version: Number(body.version) || 0, effectiveFrom: String(body.effectiveFrom ?? ""), sections };
}

export async function getPrivacyPolicy(signal?: AbortSignal): Promise<PrivacyPolicy> {
  const response = await apiFetch("/api/privacy-policy", { signal });
  if (!response.ok) {
    let message = response.status === 404
      ? "현재 시행 중인 개인정보 처리방침이 없습니다."
      : "개인정보 처리방침을 불러오지 못했습니다. 잠시 후 다시 시도해 주세요.";
    try {
      const body = await response.json() as { message?: string };
      if (body.message) message = body.message;
    } catch {
      // Use the status-specific message when the response has no JSON body.
    }
    throw new Error(message);
  }
  return normalizePrivacyPolicy(await response.json());
}
