// Supabase Edge Function: 分享快照讀取（附 IP 雜湊限流）
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.49.1';
import { serve } from 'https://deno.land/std@0.168.0/http/server.ts';
import { hashAccessorWithSalt } from '../../../shared/accessorHash.ts';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers':
    'authorization, x-client-info, apikey, content-type',
};

type ShareSnapshotRequest = {
  token?: string;
};

function jsonError(message: string, status: number): Response {
  return new Response(
    JSON.stringify({ status: 'error', code: status, message, debug: null }),
    {
      status,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    },
  );
}

function resolveClientIp(req: Request): string {
  const forwarded = req.headers.get('x-forwarded-for');
  if (forwarded) {
    const first = forwarded.split(',')[0]?.trim();
    if (first) return first;
  }

  const candidates = [
    req.headers.get('cf-connecting-ip'),
    req.headers.get('x-real-ip'),
    req.headers.get('x-client-ip'),
  ];

  for (const candidate of candidates) {
    if (candidate?.trim()) return candidate.trim();
  }

  return 'unknown';
}

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }

  if (req.method !== 'POST') {
    return jsonError('Method not allowed', 405);
  }

  const supabaseUrl = Deno.env.get('SUPABASE_URL');
  const supabaseAnonKey = Deno.env.get('SUPABASE_ANON_KEY');
  const accessorSalt = Deno.env.get('ACCESSOR_HASH_SALT') ?? 'animalink-dev-salt';

  if (!supabaseUrl || !supabaseAnonKey) {
    return jsonError('服務設定不完整', 503);
  }

  let body: ShareSnapshotRequest;
  try {
    body = await req.json();
  } catch {
    return jsonError('無效的請求內容', 400);
  }

  const token = body.token?.trim();
  if (!token) {
    return jsonError('請提供 token', 400);
  }

  const clientIp = resolveClientIp(req);
  const accessorHash = await hashAccessorWithSalt(clientIp, accessorSalt);

  const supabase = createClient(supabaseUrl, supabaseAnonKey);
  const { data, error } = await supabase.rpc('get_share_snapshot', {
    p_token: token,
    p_accessor_hash: accessorHash,
  });

  if (error) {
    return jsonError('無法讀取分享內容', 502);
  }

  return new Response(JSON.stringify(data), {
    headers: { ...corsHeaders, 'Content-Type': 'application/json' },
  });
});
