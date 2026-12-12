import type { PlaybackAction } from "./playback";

export interface KeyEventLike {
  readonly key: string;
  readonly code?: string;
  readonly ctrlKey?: boolean;
  readonly metaKey?: boolean;
  readonly altKey?: boolean;
  readonly target: EventTarget | null;
}

const TEXT_OR_FORM_TAGS = new Set(["INPUT", "SELECT", "TEXTAREA"]);
const ACTIVATABLE_TAGS = new Set(["BUTTON", "A", "SUMMARY"]);

function targetTag(target: EventTarget | null): string | null {
  if (target === null || typeof target !== "object") {
    return null;
  }
  const element = target as { tagName?: unknown; isContentEditable?: unknown };
  if (element.isContentEditable === true) {
    return "CONTENTEDITABLE";
  }
  return typeof element.tagName === "string" ? element.tagName.toUpperCase() : null;
}

export function playbackActionFromKey(event: KeyEventLike): PlaybackAction | null {
  if (event.ctrlKey || event.metaKey || event.altKey) {
    return null;
  }
  const tag = targetTag(event.target);
  if (tag !== null && (TEXT_OR_FORM_TAGS.has(tag) || tag === "CONTENTEDITABLE")) {
    return null;
  }
  if (event.key === " " || event.code === "Space") {
    if (tag !== null && ACTIVATABLE_TAGS.has(tag)) {
      return null;
    }
    return { type: "toggle" };
  }
  switch (event.key) {
    case "ArrowLeft":
      return { type: "step", delta: -1 };
    case "ArrowRight":
      return { type: "step", delta: 1 };
    case "Home":
      return { type: "jumpStart" };
    case "End":
      return { type: "jumpEnd" };
    default:
      return null;
  }
}
