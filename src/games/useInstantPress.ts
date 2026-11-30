import { type MouseEvent, type PointerEvent, useCallback, useRef } from "react";

/**
 * Triggers actions immediately on pointerDown (eliminating mobile tap-release delay)
 * while preserving click activation for keyboard and synthetic test events.
 */
export function useInstantPress() {
  const lastPointerRef = useRef<{ target: EventTarget; at: number } | null>(null);

  return useCallback((action: () => void, disabled = false) => {
    const onPointerDown = (event: PointerEvent<HTMLElement>) => {
      if (disabled) return;
      if (event.pointerType === "mouse" && event.button !== 0) return;
      lastPointerRef.current = { target: event.currentTarget, at: Date.now() };
      action();
    };

    const onPointerCancel = () => {
      lastPointerRef.current = null;
    };

    const onClick = (event: MouseEvent<HTMLElement>) => {
      const last = lastPointerRef.current;
      lastPointerRef.current = null;
      if (last && last.target === event.currentTarget && Date.now() - last.at < 700) return;
      if (!disabled) action();
    };

    return { onPointerDown, onPointerCancel, onClick };
  }, []);
}
