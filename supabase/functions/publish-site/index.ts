import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

// Lets the signed-in studio admin publish site content to GitHub without the GitHub token ever
// reaching the browser. The token lives only in this function's secrets.
//
// Secrets: GITHUB_TOKEN (fine-grained, this repo only, Contents read/write), GITHUB_REPO ("owner/repo"),
//          GITHUB_BRANCH (default "main"), SITE_URL (the live site origin).

const siteOrigin = (Deno.env.get("SITE_URL") || "").replace(/\/+$/, "");
const corsHeaders = {
  "Access-Control-Allow-Origin": siteOrigin || "null",
  "Vary": "Origin",
  "Access-Control-Allow-Headers": "authorization, apikey, x-client-info, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};
// Only the content file and uploaded assets may be touched. Nothing else in the repo.
const ALLOWED_PATH = /^(site-content\.json|assets\/[A-Za-z0-9._-]+)$/;
const MAX_CONTENT_CHARS = 14_000_000; // ~10 MB of file data once base64-encoded

function reply(body: unknown, status = 200) {
  return Response.json(body, { status, headers: corsHeaders });
}

Deno.serve(async (request: Request) => {
  if (request.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  if (request.method !== "POST") return reply({ message: "Method not allowed." }, 405);

  try {
    const supabaseUrl = Deno.env.get("SUPABASE_URL");
    const anonKey = Deno.env.get("SUPABASE_ANON_KEY");
    const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
    const githubToken = Deno.env.get("GITHUB_TOKEN");
    const repo = Deno.env.get("GITHUB_REPO") || "";
    const branch = Deno.env.get("GITHUB_BRANCH") || "main";
    if (!supabaseUrl || !anonKey || !serviceKey || !githubToken || !/^[\w.-]+\/[\w.-]+$/.test(repo)) {
      return reply({ message: "Publishing is not configured on the server yet." }, 500);
    }

    const authorization = request.headers.get("Authorization");
    if (!authorization) return reply({ message: "Sign in to the admin account first." }, 401);
    const userClient = createClient(supabaseUrl, anonKey, { global: { headers: { Authorization: authorization } } });
    const { data: userResult, error: userError } = await userClient.auth.getUser();
    const user = userResult?.user;
    if (userError || !user || user.is_anonymous) return reply({ message: "Sign in to the admin account first." }, 401);

    const admin = createClient(supabaseUrl, serviceKey);
    const { data: adminRow, error: adminError } = await admin.from("admin_users").select("user_id").eq("user_id", user.id).maybeSingle();
    if (adminError) throw adminError;
    if (!adminRow) return reply({ message: "This account is not an administrator." }, 403);

    const body = await request.json();
    const method = String(body.method || "").toUpperCase();
    const path = String(body.path || "");
    if (!["GET", "PUT"].includes(method)) return reply({ message: "Unsupported request." }, 400);
    if (!ALLOWED_PATH.test(path)) return reply({ message: "That file cannot be published from the dashboard." }, 400);

    const url = `https://api.github.com/repos/${repo}/contents/${path.split("/").map(encodeURIComponent).join("/")}`;
    const headers: Record<string, string> = {
      Accept: "application/vnd.github+json",
      Authorization: `Bearer ${githubToken}`,
      "X-GitHub-Api-Version": "2022-11-28",
      "User-Agent": "bukola-crystal-publisher",
    };
    let upstream: Response;
    if (method === "GET") {
      upstream = await fetch(`${url}?ref=${encodeURIComponent(branch)}`, { headers, cache: "no-store" });
    } else {
      const content = String(body.content || "");
      if (!content || content.length > MAX_CONTENT_CHARS || !/^[A-Za-z0-9+/=\s]+$/.test(content)) {
        return reply({ message: "The file to publish is missing, invalid or too large." }, 400);
      }
      const payload: Record<string, string> = {
        message: String(body.message || "Publish studio content changes").slice(0, 200),
        content,
        branch,
      };
      if (body.sha) {
        if (!/^[0-9a-f]{40}$/.test(String(body.sha))) return reply({ message: "Invalid file version." }, 400);
        payload.sha = String(body.sha);
      }
      upstream = await fetch(url, {
        method: "PUT",
        headers: { ...headers, "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
    }
    const text = await upstream.text();
    return new Response(text || "{}", {
      status: upstream.status,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (error) {
    console.error("publish-site failed:", error instanceof Error ? error.message : error);
    return reply({ message: "Publishing failed on the server. Please try again." }, 500);
  }
});
