import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = { "Content-Type": "application/json" };

Deno.serve(async (request: Request) => {
  if (request.method !== "POST") {
    return Response.json({ error: "Method not allowed." }, { status: 405, headers: corsHeaders });
  }

  try {
    const expectedHash = Deno.env.get("FLUTTERWAVE_WEBHOOK_SECRET_HASH");
    const secretKey = Deno.env.get("FLUTTERWAVE_SECRET_KEY");
    const supabaseUrl = Deno.env.get("SUPABASE_URL");
    const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
    if (!expectedHash || !secretKey || !supabaseUrl || !serviceKey) {
      throw new Error("Webhook configuration is incomplete.");
    }
    if (request.headers.get("verif-hash") !== expectedHash) {
      return Response.json({ error: "Invalid webhook signature." }, { status: 401, headers: corsHeaders });
    }

    const event = await request.json();
    if (event.event !== "charge.completed" || !event.data?.id) {
      return Response.json({ received: true }, { headers: corsHeaders });
    }

    const verification = await fetch(`https://api.flutterwave.com/v3/transactions/${event.data.id}/verify`, {
      headers: { Authorization: `Bearer ${secretKey}`, Accept: "application/json" },
    });
    const verified = await verification.json();
    const transaction = verified.data;
    if (!verification.ok || verified.status !== "success" || transaction?.status !== "successful") {
      return Response.json({ error: "Payment verification failed." }, { status: 400, headers: corsHeaders });
    }

    const admin = createClient(supabaseUrl, serviceKey);
    const { data: attempt, error: attemptError } = await admin.from("payment_attempts")
      .select("tx_ref, amount, currency, provider")
      .eq("tx_ref", transaction.tx_ref)
      .single();
    if (attemptError) throw attemptError;

    const amountMatches = Math.abs(Number(transaction.amount) - Number(attempt.amount)) < 0.01;
    if (
      attempt.provider !== "flutterwave"
      || transaction.tx_ref !== attempt.tx_ref
      || transaction.currency !== attempt.currency
      || String(transaction.id) !== String(event.data.id)
      || !amountMatches
    ) {
      return Response.json({ error: "Payment details do not match the pending checkout." }, { status: 400, headers: corsHeaders });
    }

    const { error: confirmationError } = await admin.rpc("confirm_payment", {
      p_tx_ref: attempt.tx_ref,
      p_provider_transaction_id: String(transaction.id),
    });
    if (confirmationError) throw confirmationError;

    return Response.json({ received: true }, { headers: corsHeaders });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Webhook processing failed.";
    console.error("Flutterwave webhook failed:", message);
    return Response.json({ error: message }, { status: 500, headers: corsHeaders });
  }
});
