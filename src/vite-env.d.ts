/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly VITE_SUPABASE_URL: string;
  readonly VITE_SUPABASE_ANON_KEY: string;
  readonly VITE_RAG_SSE_URL?: string;
  readonly VITE_SHARE_SNAPSHOT_URL?: string;
  readonly VITE_TURNSTILE_SITE_KEY?: string;
  /** Anima-RAG-Lab triage base URL, e.g. http://127.0.0.1:8000 */
  readonly VITE_ANIMA_TRIAGE_URL?: string;
  /** Local/demo only — prefer Edge proxy in production; never commit real keys */
  readonly VITE_ANIMA_TRIAGE_API_KEY?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
