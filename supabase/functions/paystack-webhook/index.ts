import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const responseHeaders = { "Content-Type": "application/json" };
const encoder = new TextEncoder();

function response(body: Record<string, unknown>, status = 200) {
  return Response.json(body, { status, headers: responseHeaders });
}

function toHex(bytes: Uint8Array) {
  return Array.from(bytes).map((byte) => byte.toString(16).padStart(2, "0")).join("");
}

function constantTimeEqual(left: string, right: string) {
  if (left.length !== right.length) return false;
  let difference = 0;
  for (let index = 0; index < left.length; index += 1) {
    difference |= left.charCodeAt(index) ^ right.charCodeAt(index);
  }
  return difference === 0;
}

async function sign(secret: string, bytes: Uint8Array) {
  const key = await crypto.subtle.importKey(
    "raw",
    encoder.encode(secret),
    { name: "HMAC", hash: "SHA-512" },
    false,
    ["sign"],
  );
  return toHex(new Uint8Array(await crypto.subtle.sign("HMAC", key, bytes)));
}

async function verifySignature(request: Request, rawBody: Uint8Array) {
  const signingSecret = Deno.env.get("PAYSTACK_WEBHOOK_SECRET");
  const modernSignature = request.headers.get("paystack-signature");
  if (modernSignature && signingSecret) {
    let timestamp = "";
    const signatures: string[] = [];
    for (const part of modernSignature.split(",")) {
      const separator = part.indexOf("=");
      if (separator < 0) continue;
      const key = part.slice(0, separator).trim();
      const value = part.slice(separator + 1).trim();
      if (key === "t") {
        if (timestamp || !/^\d+$/.test(value)) return false;
        timestamp = value;
      } else if (key === "v1") {
        const colon = value.indexOf(":");
        if (colon >= 0) signatures.push(value.slice(colon + 1).toLowerCase());
      }
    }
    const eventTime = Number(timestamp);
    if (!timestamp || !Number.isSafeInteger(eventTime) || Math.abs(Date.now() / 1000 - eventTime) > 300) {
      return false;
    }
    const prefix = encoder.encode(timestamp + ".");
    const signedBody = new Uint8Array(prefix.length + rawBody.length);
    signedBody.set(prefix);
    signedBody.set(rawBody, prefix.length);
    const expected = await sign(signingSecret, signedBody);
    return signatures.some((signature) => /^[0-9a-f]{128}$/.test(signature) && constantTimeEqual(signature, expected));
  }

  const legacySignature = request.headers.get("x-paystack-signature");
  const secretKey = Deno.env.get("PAYSTACK_SECRET_KEY");
  if (!legacySignature || !secretKey || !/^[0-9a-f]{128}$/i.test(legacySignature)) return false;
  return constantTimeEqual(legacySignature.toLowerCase(), await sign(secretKey, rawBody));
}

Deno.serve(async (request: Request) => {
  if (request.method !== "POST") return response({ error: "Method not allowed." }, 405);

  try {
    const secretKey = Deno.env.get("PAYSTACK_SECRET_KEY");
    const supabaseUrl = Deno.env.get("SUPABASE_URL");
    const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
    if (!secretKey || !supabaseUrl || !serviceKey) {
      throw new Error("Paystack webhook configuration is incomplete.");
    }

    const rawBody = new Uint8Array(await request.arrayBuffer());
    if (!await verifySignature(request, rawBody)) {
      return response({ error: "Invalid Paystack signature." }, 401);
    }

    const event = JSON.parse(new TextDecoder().decode(rawBody));
    if (event.event !== "charge.success" || !event.data?.reference) {
      return response({ received: true });
    }

    const reference = String(event.data.reference);
    const verification = await fetch(
      `https://api.paystack.co/transaction/verify/${encodeURIComponent(reference)}`,
      { headers: { Authorization: `Bearer ${secretKey}`, Accept: "application/json" } },
    );
    const verified = await verification.json();
    const transaction = verified.data;
    if (!verification.ok || verified.status !== true || transaction?.status !== "success") {
      return response({ error: "Paystack payment verification failed." }, 400);
    }

    const admin = createClient(supabaseUrl, serviceKey);
    const { data: attempt, error: attemptError } = await admin.from("payment_attempts")
      .select("tx_ref, amount, currency, provider")
      .eq("tx_ref", reference)
      .single();
    if (attemptError) throw attemptError;

    const expectedAmountMinor = Math.round(Number(attempt.amount) * 100);
    if (
      attempt.provider !== "paystack"
      || transaction.reference !== attempt.tx_ref
      || transaction.currency !== attempt.currency
      || String(transaction.id) !== String(event.data.id)
      || Number(transaction.amount) !== expectedAmountMinor
    ) {
      return response({ error: "Paystack payment details do not match the pending checkout." }, 400);
    }

    const { error: confirmationError } = await admin.rpc("confirm_payment", {
      p_tx_ref: attempt.tx_ref,
      p_provider_transaction_id: String(transaction.id),
    });
    if (confirmationError) throw confirmationError;

    return response({ received: true });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Paystack webhook processing failed.";
    console.error("Paystack webhook failed:", message);
    return response({ error: message }, 500);
  }
});
