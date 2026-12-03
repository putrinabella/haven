"use client";

import type { ElementType } from "react";
import { IndicatorLoading } from "./IndicatorLoading";
import { IndicatorError } from "./IndicatorError";
import { IndicatorEmpty } from "./IndicatorEmptyData";

/**
 * Loading / error / empty states for a block of data. Renders nothing once there is data,
 * so it sits right above the list: `<DataSection ... />{data?.map(...)}`.
 */
export default function DataSection({
  loading,
  error,
  data,
  emptyTitle,
  emptyDescription,
  emptyIcon,
  onAdd,
  addLabel,
  onRetry,
}: {
  loading: boolean;
  error: boolean | Error | null;
  data: unknown;
  emptyTitle?: string;
  emptyDescription?: string;
  emptyIcon?: ElementType;
  onAdd?: () => void;
  addLabel?: string;
  onRetry?: () => void;
}) {
  if (loading) return <IndicatorLoading compact />;
  if (error) return <IndicatorError onRetry={onRetry} />;
  if (data == null || (Array.isArray(data) && data.length === 0))
    return (
      <IndicatorEmpty
        title={emptyTitle}
        description={emptyDescription}
        icon={emptyIcon}
        onAction={onAdd}
        actionLabel={addLabel}
      />
    );
  return null;
}
