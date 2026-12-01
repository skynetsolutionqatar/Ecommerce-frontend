export const PUSH_PROMPT_OPEN_EVENT = "skynet-open-push-prompt";

export type PushPromptSource = "login" | "order" | "manual";

export function requestOpenPushPrompt(source: PushPromptSource) {
  if (typeof window === "undefined") return;
  window.dispatchEvent(
    new CustomEvent(PUSH_PROMPT_OPEN_EVENT, { detail: { source } satisfies { source: PushPromptSource } })
  );
}