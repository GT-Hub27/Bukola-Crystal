const CBN_RATES_URL = "https://www.cbn.gov.ng/api/GetAllExchangeRates";

const CBN_CURRENCIES: Record<string, string> = {
  "US DOLLAR": "USD",
  EURO: "EUR",
  "POUNDS STERLING": "GBP",
};

export type ExchangeRates = {
  base: "NGN";
  rates: Record<string, number>;
  rateDate: string;
};

export async function fetchCbnRates(): Promise<ExchangeRates> {
  const response = await fetch(CBN_RATES_URL, {
    headers: { Accept: "application/json" },
  });
  if (!response.ok) {
    throw new Error(`CBN rate request failed (${response.status}).`);
  }

  const rows: unknown = await response.json();
  if (!Array.isArray(rows)) {
    throw new Error("CBN returned an invalid exchange-rate response.");
  }

  const latest = new Map<string, { date: string; rate: number }>();
  for (const row of rows) {
    if (!row || typeof row !== "object") continue;
    const record = row as Record<string, unknown>;
    const code = CBN_CURRENCIES[String(record.currency || "").toUpperCase()];
    const rate = Number(record.centralrate);
    const date = String(record.ratedate || "");
    if (!code || !date || !Number.isFinite(rate) || rate <= 0) continue;
    const previous = latest.get(code);
    if (!previous || date > previous.date) latest.set(code, { date, rate });
  }

  if (latest.size !== 3) {
    throw new Error("CBN has not published rates for all requested currencies.");
  }

  const dates = Array.from(latest.values()).map((entry) => entry.date);
  return {
    base: "NGN",
    rates: {
      NGN: 1,
      USD: latest.get("USD")!.rate,
      EUR: latest.get("EUR")!.rate,
      GBP: latest.get("GBP")!.rate,
    },
    rateDate: dates.sort().at(-1)!,
  };
}
