"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { OperixApiError } from "@/lib/api";
import type { OperixViewer } from "@/types/auth";
import { inventoryItemApi } from "../api/inventory-item.api";
import { canManageInventory, type InventoryItem } from "../types/inventory.types";

/**
 * Read-only low-stock alerts for the Inventory landing page.
 *
 * Uses the existing authorized `GET /inventory/items?lowStock=true&isActive=true`
 * filter so the alerts panel matches the active-item scope of
 * `/inventory/summary.lowStockItemCount`. The payload's `meta.total` is the
 * complete active low-stock count, not a page sample.
 */
export const useInventoryLowStock = (viewer: OperixViewer | null, limit = 5) => {
  const [items, setItems] = useState<InventoryItem[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<OperixApiError | Error | null>(null);
  const requestIdRef = useRef(0);

  const fetchLowStock = useCallback(
    async (signal?: AbortSignal) => {
      if (!canManageInventory(viewer)) {
        setLoading(false);
        return;
      }

      const requestId = requestIdRef.current + 1;
      requestIdRef.current = requestId;
      await Promise.resolve();
      if (signal?.aborted || requestIdRef.current !== requestId) return;
      setLoading(true);
      setError(null);

      try {
        const response = await inventoryItemApi.list(
          { page: 1, limit, lowStock: true, isActive: true },
          { signal },
        );
        if (requestIdRef.current !== requestId) return;
        setItems(response.data);
        setTotal(response.meta.total ?? response.data.length);
      } catch (fetchError) {
        if (signal?.aborted || requestIdRef.current !== requestId) return;
        setError(fetchError as OperixApiError | Error);
      } finally {
        if (requestIdRef.current === requestId) setLoading(false);
      }
    },
    [limit, viewer],
  );

  useEffect(() => {
    const controller = new AbortController();
    const timeoutId = window.setTimeout(() => void fetchLowStock(controller.signal), 0);
    return () => {
      window.clearTimeout(timeoutId);
      controller.abort();
    };
  }, [fetchLowStock]);

  return { items, total, loading, error, refresh: () => fetchLowStock() };
};
