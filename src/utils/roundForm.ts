import type { CourseRequest, RoundPeriodRequest } from "../api/admin";

/** 입력칸 값. 숫자도 지우고 다시 쓸 수 있게 글자로 둔다 */
export interface PeriodDraft { startDate: string; endDate: string; applyStart: string; applyEnd: string; awardText: string }
export interface CourseDraft { name: string; family: boolean; books: string; reviews: string; pages: string }

export const emptyPeriod: PeriodDraft = { startDate: "", endDate: "", applyStart: "", applyEnd: "", awardText: "" };
export const emptyCourse: CourseDraft = { name: "", family: false, books: "", reviews: "", pages: "0" };

export const toPeriodRequest = (draft: PeriodDraft): RoundPeriodRequest => ({ ...draft, awardText: draft.awardText.trim() ? draft.awardText : null });
export const toCourseDraft = (course: CourseRequest): CourseDraft => ({
  name: course.name, family: course.family, books: String(course.targetBooks), reviews: String(course.targetReviews), pages: String(course.targetPages),
});
export const toCourseRequest = (draft: CourseDraft): CourseRequest => ({
  name: draft.name.trim(), family: draft.family, targetBooks: Number(draft.books), targetReviews: Number(draft.reviews), targetPages: Number(draft.pages),
});
export const errorText = (cause: unknown, fallback: string) => cause instanceof Error ? cause.message : fallback;
