import { fetchCbnRates } from "../_shared/currency.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, apikey, x-client-info, content-type",
  "Access-Control-Allow-Methods": "GET, OPTIONS",
};

Deno.serve(async (request: Request) => {
  if (request.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }
  if (request.method !== "GET") {
    return Response.json({ error: "Method not allowed." }, {
      status: 405,
      headers: corsHeaders,
    });
  }

  try {
    const rates = await fetchCbnRates();
    return Response.json(rates, {
      headers: { ...corsHeaders, "Cache-Control": "public, max-age=3600" },
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Could not load CBN exchange rates.";
    console.error("Exchange rate request failed:", message);
    return Response.json({ error: message }, { status: 502, headers: corsHeaders });
  }
});
