"use client";
import { Component, type ReactNode } from "react";
import { IndicatorError } from "@/shared/components/IndicatorError";

/**
 * Catches a crash inside one tab or section so the rest of the screen (header, tabs, other cards)
 * keeps working, and offers "Try again". Key it by the tab so switching tabs starts fresh.
 */
export class TabBoundary extends Component<
  { children: ReactNode; fallback?: ReactNode },
  { failed: boolean }
> {
  override state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  override componentDidCatch(error: unknown) {
    console.error("Section failed to render", error);
  }

  override render() {
    if (!this.state.failed) return this.props.children;
    return (
      this.props.fallback ?? (
        <IndicatorError onRetry={() => this.setState({ failed: false })} />
      )
    );
  }
}
