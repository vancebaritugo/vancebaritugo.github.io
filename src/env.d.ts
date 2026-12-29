/// <reference types="astro/client" />

interface ImportMetaEnv {
  /** GoatCounter site code (the `code` in code.goatcounter.com). Unset = no analytics. */
  readonly PUBLIC_GOATCOUNTER?: string;
}
interface ImportMeta {
  readonly env: ImportMetaEnv;
}
