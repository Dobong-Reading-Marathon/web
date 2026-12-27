const STORAGE_KEY = "dobong-faq-questions";

export type SubmittedQuestion = {
  id: string;
  ownerId: number;
  category: string;
  title: string;
  content: string;
  createdAt: string;
};

function readAll(): SubmittedQuestion[] {
  try {
    const parsed: unknown = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? "[]");
    if (!Array.isArray(parsed)) return [];
    return parsed.filter((item): item is SubmittedQuestion => {
      if (!item || typeof item !== "object") return false;
      const value = item as Record<string, unknown>;
      return typeof value.id === "string"
        && typeof value.ownerId === "number"
        && typeof value.category === "string"
        && typeof value.title === "string"
        && typeof value.content === "string"
        && typeof value.createdAt === "string";
    });
  } catch {
    return [];
  }
}

export function getMyFaqQuestions(ownerId: number): SubmittedQuestion[] {
  return readAll()
    .filter((question) => question.ownerId === ownerId)
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}

export function saveFaqQuestion(input: Omit<SubmittedQuestion, "id" | "createdAt">): SubmittedQuestion {
  const question: SubmittedQuestion = {
    ...input,
    id: `FAQ-${Date.now()}`,
    createdAt: new Date().toISOString(),
  };
  localStorage.setItem(STORAGE_KEY, JSON.stringify([question, ...readAll()]));
  return question;
}
