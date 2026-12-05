export type ExchangeRates = {
  base: "NGN";
  rates: Record<string, number>;
  rateDate: string | null;
  missing: string[];
};

const RATE_KEYS: Record<string, string> = {
  USD: "exchange_rate_usd",
  EUR: "exchange_rate_eur",
  GBP: "exchange_rate_gbp",
};

function lagosDate(value: string | Date): string {
  const date = new Date(value);
  if (!Number.isFinite(date.getTime())) return "";
  const parts = new Intl.DateTimeFormat("en", {
    timeZone: "Africa/Lagos",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(date);
  const part = (type: string) => parts.find((entry) => entry.type === type)?.value || "";
  return `${part("year")}-${part("month")}-${part("day")}`;
}

export async function fetchManualExchangeRates(
  supabaseUrl: string,
  serviceKey: string,
): Promise<ExchangeRates> {
  const settingsUrl = new URL("/rest/v1/site_settings", supabaseUrl);
  settingsUrl.searchParams.set("select", "key,value,updated_at");
  settingsUrl.searchParams.set("key", "in.(" + Object.values(RATE_KEYS).join(",") + ")");

  const response = await fetch(settingsUrl, {
    headers: {
      apikey: serviceKey,
      Authorization: `Bearer ${serviceKey}`,
      Accept: "application/json",
    },
  });
  if (!response.ok) {
    throw new Error(`Could not load studio exchange rates (${response.status}).`);
  }

  const rows: unknown = await response.json();
  if (!Array.isArray(rows)) {
    throw new Error("The studio exchange-rate response is invalid.");
  }

  const today = lagosDate(new Date());
  const rates: Record<string, number> = { NGN: 1 };
  const missing: string[] = [];
  for (const [currency, key] of Object.entries(RATE_KEYS)) {
    const row = rows.find((entry) => entry && typeof entry === "object" && (entry as Record<string, unknown>).key === key) as Record<string, unknown> | undefined;
    const rate = Number(row?.value);
    if (
      !row
      || !Number.isFinite(rate)
      || rate <= 0
      || lagosDate(String(row.updated_at || "")) !== today
    ) {
      missing.push(currency);
      continue;
    }
    rates[currency] = rate;
  }

  return {
    base: "NGN",
    rates,
    rateDate: missing.length === 0 ? today : null,
    missing,
  };
}
