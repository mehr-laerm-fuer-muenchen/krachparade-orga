"use client";

import { createContext, useContext, type ReactNode } from "react";
import { DEFAULT_EVENT, type EventWord } from "../lib/branding";

const EventContext = createContext<EventWord>(DEFAULT_EVENT);

/** Passes the name of the event (spec 042) from the server to client components. */
export function EventProvider({ event, children }: { event: EventWord; children: ReactNode }) {
  return <EventContext.Provider value={event}>{children}</EventContext.Provider>;
}

export function useEventWord(): EventWord {
  return useContext(EventContext);
}
