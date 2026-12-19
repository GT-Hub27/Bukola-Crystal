import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import { fetchManualExchangeRates } from "../_shared/currency.ts";

const siteOrigin = (Deno.env.get("SITE_URL") || "").replace(/\/+$/, "");
const corsHeaders = {
  // Only the published site may call this from a browser. Set SITE_URL to the live origin.
  "Access-Control-Allow-Origin": siteOrigin || "null",
  "Vary": "Origin",
  "Access-Control-Allow-Headers": "authorization, apikey, x-client-info, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};
const CURRENCIES = new Set(["NGN", "EUR", "USD", "GBP"]);

function response(body: Record<string, unknown>, status = 200) {
  return Response.json(body, { status, headers: corsHeaders });
}

function requiredText(value: unknown, label: string, maxLength = 500): string {
  if (typeof value !== "string" || !value.trim() || value.trim().length > maxLength) {
    throw new Error(`${label} is required and must be shorter than ${maxLength} characters.`);
  }
  return value.trim();
}

Deno.serve(async (request: Request) => {
  if (request.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  if (request.method !== "POST") return response({ error: "Method not allowed." }, 405);

  try {
    const supabaseUrl = Deno.env.get("SUPABASE_URL");
    const anonKey = Deno.env.get("SUPABASE_ANON_KEY");
    const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
    const flutterwaveKey = Deno.env.get("FLUTTERWAVE_SECRET_KEY");
    const paystackKey = Deno.env.get("PAYSTACK_SECRET_KEY");
    const siteUrl = Deno.env.get("SITE_URL");
    if (!supabaseUrl || !anonKey || !serviceKey || !siteUrl) {
      throw new Error("Payment service configuration is incomplete.");
    }

    const authorization = request.headers.get("Authorization");
    if (!authorization) return response({ error: "Sign in before paying." }, 401);
    const userClient = createClient(supabaseUrl, anonKey, {
      global: { headers: { Authorization: authorization } },
    });
    const { data: userResult, error: userError } = await userClient.auth.getUser();
    const user = userResult.user;
    const guest = user?.is_anonymous === true;
    if (userError || !user || (!guest && (!user.email || !user.email_confirmed_at))) {
      return response({ error: "Sign in with a confirmed email address before paying." }, 401);
    }

    const body = await request.json();
    const email = guest ? String(body.email || "").trim().toLowerCase() : String(user.email);
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 254) {
      return response({ error: "Enter a valid email address." }, 400);
    }
    const cardOnly = body.method === "card";
    const googlePay = body.method === "googlepay";
    const provider = String(body.provider || "flutterwave").toLowerCase();
    if (provider === "wise") {
      return response({ error: "Wise payments are unavailable until Wise Platform access is configured." }, 400);
    }
    // Paystack is the only live provider for now. Flutterwave is "coming soon".
    if (provider !== "paystack") {
      return response({ error: "Only Paystack payments are available right now." }, 400);
    }
    if (provider === "flutterwave" && !flutterwaveKey) {
      throw new Error("Flutterwave is not configured.");
    }
    if (provider === "paystack" && !paystackKey) {
      throw new Error("Paystack is not configured.");
    }
    const currency = String(body.currency || "NGN").toUpperCase();
    if (!CURRENCIES.has(currency)) return response({ error: "Choose NGN, EUR, USD, or GBP." }, 400);
    if (provider === "paystack" && currency !== "NGN") {
      return response({ error: "Paystack checkout is currently available in NGN only." }, 400);
    }

    let discountCode: string | null = null;
    let discountPercent: number | null = null;
    let ngnPerCurrency = 1;
    let rateDate: string | null = null;
    if (currency !== "NGN") {
      const rates = await fetchManualExchangeRates(supabaseUrl, serviceKey);
      ngnPerCurrency = rates.rates[currency];
      rateDate = rates.rateDate;
      if (!Number.isFinite(ngnPerCurrency) || ngnPerCurrency <= 0) {
        return response({ error: `The studio has not entered today's ${currency} rate. Select NGN or try again later.` }, 503);
      }
    }

    const admin = createClient(supabaseUrl, serviceKey);
    const kind = body.kind;
    let orderId: string | null = null;
    let consultationId: string | null = null;
    let amountNgn: number;
    let customerName: string;
    let customerPhone: string;
    let paymentDescription: string;

    if (kind === "consultation") {
      const requestData = body.request;
      if (!requestData || typeof requestData !== "object") {
        return response({ error: "Consultation details are required." }, 400);
      }
      const requestType = requestData.request_type;
      const mode = requestData.consultation_mode;
      if (!["fitting", "custom_design"].includes(requestType)) {
        return response({ error: "Choose a fitting or custom-design consultation." }, 400);
      }
      if (!["in_person", "video_call"].includes(mode)) {
        return response({ error: "Choose an in-person or video consultation." }, 400);
      }
      const detailsText = JSON.stringify(requestData.details ?? {});
      if (detailsText.length > 8000) {
        return response({ error: "The consultation details are too long." }, 400);
      }
      if (requestData.preferred_date && !/^\d{4}-\d{2}-\d{2}$/.test(String(requestData.preferred_date))) {
        return response({ error: "Choose a valid preferred date." }, 400);
      }
      customerName = requiredText(requestData.name, "Name", 120);
      customerPhone = requiredText(requestData.phone, "Phone", 40);
      const { data: feeSetting, error: feeError } = await admin.from("site_settings")
        .select("value")
        .eq("key", "consultation_fee_ngn")
        .single();
      if (feeError) throw feeError;
      amountNgn = Number(feeSetting.value);
      if (!Number.isFinite(amountNgn) || amountNgn <= 0) {
        throw new Error("Consultation fee configuration is invalid.");
      }

      const { data, error } = await admin.from("consultation_requests").insert({
        user_id: user.id,
        request_type: requestType,
        consultation_mode: mode,
        customer_name: customerName,
        customer_email: email,
        phone: customerPhone,
        preferred_date: requestData.preferred_date || null,
        preferred_time: requestData.preferred_time ? String(requestData.preferred_time).slice(0, 40) : null,
        details: requestData.details && typeof requestData.details === "object" ? requestData.details : {},
        fee_ngn: amountNgn,
        payment_currency: currency,
        payment_amount: Number((amountNgn / ngnPerCurrency).toFixed(2)),
        exchange_rate: ngnPerCurrency,
      }).select("id").single();
      if (error) throw error;
      consultationId = data.id;
      paymentDescription = requestType === "fitting" ? "Atelier fitting consultation" : "Custom design consultation";
    } else if (kind === "order") {
      orderId = requiredText(body.order_id, "Order", 64);
      const { data, error } = await admin.from("orders")
        .select("id, user_id, customer_name, customer_email, phone, subtotal, payment_status")
        .eq("id", orderId)
        .eq("user_id", user.id)
        .single();
      if (error) throw error;
      if (data.payment_status === "paid") return response({ error: "This order has already been paid." }, 409);
      if (guest) {
        const { error: emailError } = await admin.from("orders").update({ customer_email: email }).eq("id", orderId).eq("user_id", user.id);
        if (emailError) throw emailError;
      }
      amountNgn = Number(data.subtotal);
      const code = String(body.discount_code || "").trim().toUpperCase();
      if (code) {
        // Set as a function secret, e.g. DISCOUNT_CODES="WELCOME10:10,FRIEND15:15" (percent off).
        const match = String(Deno.env.get("DISCOUNT_CODES") || "").split(",")
          .map((entry) => entry.trim().split(":"))
          .find(([name]) => name?.toUpperCase() === code);
        const percent = Number(match?.[1]);
        if (!(percent > 0 && percent <= 90)) {
          return response({ error: "That discount code isn’t valid. Remove it or try another." }, 400);
        }
        amountNgn = Number((amountNgn * (1 - percent / 100)).toFixed(2));
        discountCode = code;
        discountPercent = percent;
      }
      customerName = data.customer_name;
      customerPhone = data.phone;
      paymentDescription = "Bukola Crystal Atelier order";
      if (!Number.isFinite(amountNgn) || amountNgn <= 0) {
        return response({ error: "Order total is invalid." }, 400);
      }
    } else {
      return response({ error: "Unsupported payment type." }, 400);
    }

    const amount = Number((amountNgn / ngnPerCurrency).toFixed(2));
    const txRef = `bc-${crypto.randomUUID()}`;
    const linkedRecord = orderId ? { order_id: orderId } : { consultation_id: consultationId };
    const { error: attemptError } = await admin.from("payment_attempts").insert({
      user_id: user.id,
      provider,
      ...linkedRecord,
      tx_ref: txRef,
      amount,
      currency,
      exchange_rate: ngnPerCurrency,
    });
    if (attemptError) throw attemptError;

    if (orderId) {
      const { error } = await admin.from("orders").update({
        payment_provider: provider,
        payment_currency: currency,
        payment_amount: amount,
        exchange_rate: ngnPerCurrency,
        discount_code: discountCode,
        discount_percent: discountPercent,
      }).eq("id", orderId).eq("user_id", user.id);
      if (error) throw error;
    } else if (consultationId) {
      const { error } = await admin.from("consultation_requests").update({
        payment_provider: provider,
      }).eq("id", consultationId).eq("user_id", user.id);
      if (error) throw error;
    }

    let checkoutUrl = "";
    let checkoutError: string | null = null;
    if (provider === "paystack") {
      const checkout = await fetch("https://api.paystack.co/transaction/initialize", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${paystackKey}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          email,
          ...(cardOnly ? { channels: ["card"] } : {}),
          amount: String(Math.round(amount * 100)),
          currency,
          reference: txRef,
          callback_url: `${siteUrl.replace(/\/+$/, "")}/account.html?payment=returned`,
          metadata: { type: kind, order_id: orderId, consultation_id: consultationId },
        }),
      });
      const checkoutResult = await checkout.json();
      if (!checkout.ok || checkoutResult.status !== true || !checkoutResult.data?.authorization_url) {
        console.error("Paystack initialize failed:", checkoutResult.message);
        checkoutError = "Paystack could not start checkout. Please try again or choose another payment method.";
      } else {
        checkoutUrl = checkoutResult.data.authorization_url;
      }
    } else {
      const checkout = await fetch("https://api.flutterwave.com/v3/payments", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${flutterwaveKey}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          tx_ref: txRef,
          amount,
          currency,
          redirect_url: `${siteUrl.replace(/\/+$/, "")}/account.html?payment=returned`,
          payment_options: googlePay ? "googlepay,card" : currency === "NGN" && !cardOnly ? "card,banktransfer,ussd" : "card",
          customer: { email, name: customerName, phonenumber: customerPhone },
          customizations: { title: "Bukola Crystal Atelier", description: paymentDescription },
          meta: { type: kind, order_id: orderId, consultation_id: consultationId },
        }),
      });
      const checkoutResult = await checkout.json();
      if (!checkout.ok || checkoutResult.status !== "success" || !checkoutResult.data?.link) {
        console.error("Flutterwave initialize failed:", checkoutResult.message);
        checkoutError = "Flutterwave could not start checkout. Please try again or choose another payment method.";
      } else {
        checkoutUrl = checkoutResult.data.link;
      }
    }
    if (checkoutError) {
      const { error: failedAttemptError } = await admin.from("payment_attempts")
        .update({ status: "failed" }).eq("tx_ref", txRef);
      if (failedAttemptError) throw failedAttemptError;
      throw new Error(checkoutError);
    }
    if (!checkoutUrl) throw new Error("The payment provider did not return a checkout link.");

    return response({
      checkout_url: checkoutUrl,
      provider,
      tx_ref: txRef,
      amount,
      currency,
      rate_date: rateDate,
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Could not start payment.";
    console.error("Payment initialization failed:", message);
    return response({ error: message }, 400);
  }
});
