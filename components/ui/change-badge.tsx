"use client";

import { memo } from "react";
import { ArrowDownRight, ArrowUpRight, Minus } from "lucide-react";
import type { ChangeResult } from "@ai-rankers/core";
import { formatChange, changeColor } from "@ai-rankers/core";

export const ChangeBadge = memo(function ChangeBadge({
  result,
  higherIsBetter = true,
}: {
  result: ChangeResult;
  higherIsBetter?: boolean;
}) {
  if (result.kind === "no_data") return null;

  const color = changeColor(result, higherIsBetter);
  const text = formatChange(result);
  const icon =
    result.kind === "change" && result.direction === "up" ? (
      <ArrowUpRight size={13} />
    ) : result.kind === "change" && result.direction === "down" ? (
      <ArrowDownRight size={13} />
    ) : (
      <Minus size={13} />
    );

  return (
    <span className={`change-badge change-badge--${color}`}>
      {icon} {text}
    </span>
  );
});
