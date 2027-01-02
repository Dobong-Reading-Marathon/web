import { useEffect, useState } from "react";
import { apiFetch } from "./client";

export interface Course {
  id: number;
  name: string;
  family: boolean;
  targetPages: number;
  targetBooks: number;
  targetReviews: number;
  distanceKm: number;
}

export interface CurrentRound {
  id: number;
  year: number;
  roundNo: number;
  startDate: string;
  endDate: string;
  applyStart: string | null;
  applyEnd: string | null;
  applyOpen: boolean;
  awardText?: string | null;
  courses: Course[];
}

interface CurrentRoundState {
  round: CurrentRound | null;
  loading: boolean;
  error: string | null;
}

export function useCurrentRound(): CurrentRoundState {
  const [state, setState] = useState<CurrentRoundState>({
    round: null,
    loading: true,
    error: null,
  });

  useEffect(() => {
    const controller = new AbortController();
    async function loadCurrentRound() {
      try {
        const response = await apiFetch("/api/rounds/current", {
          signal: controller.signal,
        });
        if (!response.ok) {
          throw new Error(
            response.status === 404
              ? "현재 진행 중인 회차를 찾을 수 없습니다."
              : `회차 정보를 불러오지 못했습니다. (${response.status})`,
          );
        }

        const round = (await response.json()) as CurrentRound;
        setState({ round, loading: false, error: null });
      } catch (error) {
        if (controller.signal.aborted) return;
        setState({
          round: null,
          loading: false,
          error:
            error instanceof Error
              ? error.message
              : "회차 정보를 불러오지 못했습니다.",
        });
      }
    }

    void loadCurrentRound();
    return () => controller.abort();
  }, []);

  return state;
}

export function formatDate(date: string): string {
  return new Intl.DateTimeFormat("ko-KR", {
    year: "numeric",
    month: "long",
    day: "numeric",
  }).format(new Date(`${date}T00:00:00`));
}

export function formatCourseCriteria(course: Course): string {
  const distance = formatCourseDistance(course);
  const pages = new Intl.NumberFormat("ko-KR").format(course.targetPages);
  const pageCriteria = course.targetPages > 0 ? `${pages}쪽` : "쪽수 제한 없음";
  return `${distance} · ${pageCriteria} · ${course.targetBooks}권 · 서평 ${course.targetReviews}편`;
}

export function formatCourseSelectionCriteria(course: Course): string {
  return `${formatCourseDistance(course)} · ${course.targetBooks}권 · 서평 ${course.targetReviews}편`;
}

export function formatCourseName(course: Pick<Course, "name" | "family">): string {
  const name = course.name.trim();
  const familyAlreadyNamed = /\(가족\)|,\s*가족\s*\)/.test(name);
  return course.family && !familyAlreadyNamed ? `${name} (가족)` : name;
}

export function formatCourseDistance(course: Pick<Course, "name" | "distanceKm">): string {
  // 코스명에 운영 거리가 들어간 경우 그 값을 우선합니다. 서버 distanceKm은
  // 완주 쪽수 기준으로 계산되므로 쪽수 제한이 없는 코스에서는 0일 수 있습니다.
  const namedDistance = course.name.match(/\((\d+(?:\.\d+)?)\s*km\b/i)?.[1];
  const distance = namedDistance ? Number(namedDistance) : course.distanceKm;
  return `${new Intl.NumberFormat("ko-KR", { maximumFractionDigits: 3 }).format(distance)}km`;
}
