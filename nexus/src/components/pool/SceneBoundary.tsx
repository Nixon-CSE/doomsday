"use client";

import { Component, type ReactNode } from "react";

/**
 * Without WebGL (or if the GPU context is lost for good) the scene throws. The page is words over a
 * dark background either way, so it drops the scene and keeps everything else readable.
 */
export class SceneBoundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  render() {
    return this.state.failed ? null : this.props.children;
  }
}
