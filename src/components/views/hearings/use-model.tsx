"use client";

import { useHearingsState } from "./use-hearings-state";
import { createHearingActions } from "./hearing-actions";
import { createCalendarInteractions } from "./calendar-interactions";
import { useCalendarProjection } from "./use-calendar-projection";

export function useHearingsViewModel(props: Parameters<typeof useHearingsState>[0] = {}) {
  const state = useHearingsState(props);
  const actions = createHearingActions(state);
  const projection = useCalendarProjection(state);
  const interactions = createCalendarInteractions({ ...state, ...actions, ...projection });
  return { ...state, ...actions, ...interactions, ...projection };
}

export type HearingsViewModel = ReturnType<typeof useHearingsViewModel>;
