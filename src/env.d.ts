/// <reference types="astro/client" />

// The View Transitions API is still ahead of the bundled DOM lib in places.
declare global {
  interface ViewTransition {
    finished: Promise<void>;
    ready: Promise<void>;
    updateCallbackDone: Promise<void>;
    skipTransition(): void;
  }

  interface Document {
    startViewTransition?: (callback: () => void | Promise<void>) => ViewTransition;
  }
}

export {};
