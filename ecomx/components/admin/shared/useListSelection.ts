"use client";

import { useCallback, useMemo, useState } from "react";

const MAX_SELECTED = 100;

export function useListSelection(max = MAX_SELECTED) {
  const [selected, setSelected] = useState<Set<string>>(new Set());

  const ids = useMemo(() => Array.from(selected), [selected]);

  const toggle = useCallback(
    (id: string) => {
      if (!selected.has(id) && selected.size >= max) return false;
      setSelected((prev) => {
        const next = new Set(prev);
        if (next.has(id)) next.delete(id);
        else if (next.size < max) next.add(id);
        return next;
      });
      return true;
    },
    [max, selected]
  );

  const togglePage = useCallback(
    (pageIds: string[], checked: boolean) => {
      if (!checked) {
        setSelected((prev) => {
          const next = new Set(prev);
          for (const id of pageIds) next.delete(id);
          return next;
        });
        return true;
      }
      const next = new Set(selected);
      let truncated = false;
      for (const id of pageIds) {
        if (next.has(id)) continue;
        if (next.size >= max) {
          truncated = true;
          break;
        }
        next.add(id);
      }
      setSelected(next);
      return !truncated;
    },
    [max, selected]
  );

  const clear = useCallback(() => setSelected(new Set()), []);

  const pageState = useCallback(
    (pageIds: string[]) => {
      const selectedOnPage = pageIds.filter((id) => selected.has(id)).length;
      return {
        all: pageIds.length > 0 && selectedOnPage === pageIds.length,
        some: selectedOnPage > 0 && selectedOnPage < pageIds.length,
      };
    },
    [selected]
  );

  return { selected, ids, count: selected.size, toggle, togglePage, clear, pageState };
}
