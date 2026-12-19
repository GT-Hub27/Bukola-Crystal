import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

// Sends the emails queued in notification_outbox (order, payment, consultation, cancellation, tracking).
// Trigger it from a Supabase Database Webhook on INSERT into notification_outbox (recommended), and/or on
// a schedule, sending the header  x-notify-secret: <NOTIFY_SECRET>.
//
// Secrets: RESEND_API_KEY, EMAIL_FROM (e.g. "Bukola Crystals <orders@yourdomain.com>"), NOTIFY_SECRET.

const encoder = new TextEncoder();
function safeEqual(a: string, b: string) {
  const left = encoder.encode(a), right = encoder.encode(b);
  if (left.length !== right.length) return false;
  let diff = 0;
  for (let i = 0; i < left.length; i += 1) diff |= left[i] ^ right[i];
  return diff === 0;
}
function esc(value: unknown) {
  return String(value ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]!));
}
function label(key: string) {
  return key.replace(/_ngn$/, " (NGN)").replace(/_/g, " ").replace(/^./, (c) => c.toUpperCase());
}
function render(subject: string, payload: Record<string, unknown>) {
  const rows: string[] = [];
  const lines: string[] = [];
  let itemsHtml = "";
  // Optional friendly intro paragraph and a button/link, used by customer-facing and reminder emails.
  const message = typeof payload?.message === "string" ? payload.message : "";
  const actionUrl = typeof payload?.action_url === "string" && /^https:\/\//.test(payload.action_url) ? payload.action_url : "";
  const actionLabel = typeof payload?.action_label === "string" && payload.action_label ? payload.action_label : "Open";
  const introHtml = (message ? `<p style="font-size:15px;line-height:1.5">${esc(message)}</p>` : "") +
    (actionUrl ? `<p><a href="${esc(actionUrl)}" style="display:inline-block;padding:12px 22px;background:#7a1f3d;color:#fff;text-decoration:none;border-radius:999px">${esc(actionLabel)}</a></p>` : "");
  if (message) lines.push(message, "");
  if (actionUrl) lines.push(`${actionLabel}: ${actionUrl}`, "");
  for (const [key, value] of Object.entries(payload || {})) {
    if (key === "message" || key === "action_url" || key === "action_label") continue;
    if (value === null || value === undefined || value === "") continue;
    if (key === "items" && Array.isArray(value)) {
      itemsHtml = "<ul>" + value.map((item: Record<string, unknown>) =>
        `<li>${esc(item.name)} × ${esc(item.quantity)}${item.line_total_ngn !== undefined ? ` — ₦${Number(item.line_total_ngn).toLocaleString("en-NG")}` : ""}</li>`
      ).join("") + "</ul>";
      lines.push("Items: " + value.map((item: Record<string, unknown>) => `${item.name} x ${item.quantity}`).join(", "));
      continue;
    }
    if (typeof value === "object") continue;
    rows.push(`<tr><td style="padding:4px 12px 4px 0;color:#777">${esc(label(key))}</td><td style="padding:4px 0">${esc(value)}</td></tr>`);
    lines.push(`${label(key)}: ${value}`);
  }
  const html = `<div style="font-family:Arial,sans-serif;max-width:560px;margin:auto;color:#222"><h2 style="font-weight:600">${esc(subject)}</h2>${introHtml}${itemsHtml}<table style="border-collapse:collapse;font-size:14px">${rows.join("")}</table><p style="color:#777;font-size:12px;margin-top:24px">Bukola Crystals Atelier</p></div>`;
  return { html, text: `${subject}\n\n${lines.join("\n")}` };
}

Deno.serve(async (request: Request) => {
  if (request.method !== "POST") return Response.json({ error: "Method not allowed." }, { status: 405 });
  try {
    const secret = Deno.env.get("NOTIFY_SECRET");
    const resendKey = Deno.env.get("RESEND_API_KEY");
    const from = Deno.env.get("EMAIL_FROM");
    const supabaseUrl = Deno.env.get("SUPABASE_URL");
    const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
    if (!secret || !resendKey || !from || !supabaseUrl || !serviceKey) {
      return Response.json({ error: "Email sending is not configured." }, { status: 500 });
    }
    if (!safeEqual(request.headers.get("x-notify-secret") || "", secret)) {
      return Response.json({ error: "Not allowed." }, { status: 401 });
    }

    const admin = createClient(supabaseUrl, serviceKey);
    const { data: pending, error } = await admin.from("notification_outbox")
      .select("id, recipient, subject, payload")
      .eq("status", "pending")
      .order("created_at", { ascending: true })
      .limit(25);
    if (error) throw error;

    let sent = 0, failed = 0;
    for (const row of pending || []) {
      // Claim the row first so two overlapping runs cannot send the same email twice.
      const { data: claimed } = await admin.from("notification_outbox")
        .update({ status: "sent", sent_at: new Date().toISOString() })
        .eq("id", row.id).eq("status", "pending").select("id");
      if (!claimed || !claimed.length) continue;

      const valid = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(row.recipient || "");
      let ok = false;
      if (valid) {
        const { html, text } = render(row.subject, row.payload as Record<string, unknown>);
        const response = await fetch("https://api.resend.com/emails", {
          method: "POST",
          headers: { Authorization: `Bearer ${resendKey}`, "Content-Type": "application/json" },
          body: JSON.stringify({ from, to: [row.recipient], subject: row.subject, html, text }),
        });
        ok = response.ok;
        if (!ok) console.error("Resend rejected an email:", response.status, (await response.text()).slice(0, 200));
      }
      if (ok) sent += 1;
      else {
        failed += 1;
        await admin.from("notification_outbox").update({ status: "failed", sent_at: null }).eq("id", row.id);
      }
    }
    return Response.json({ sent, failed });
  } catch (error) {
    console.error("send-notifications failed:", error instanceof Error ? error.message : error);
    return Response.json({ error: "Could not send notifications." }, { status: 500 });
  }
});
