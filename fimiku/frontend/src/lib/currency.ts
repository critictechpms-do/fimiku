
export type CurrencyCode = "INR" | "USD" | "GBP" | "AED" | "SGD";

export interface CurrencySettings {
  country: string;
  currency: CurrencyCode;
  rate: number;
}

const CURRENCY_BY_COUNTRY: Record<string, CurrencyCode> = {
  IN: "INR",
  US: "USD",
  GB: "GBP",
  AE: "AED",
  SG: "SGD",
};

const CURRENCY_LOCALES: Record<CurrencyCode, string> = {
  INR: "en-IN",
  USD: "en-US",
  GBP: "en-GB",
  AED: "en-AE",
  SGD: "en-SG",
};

const FALLBACK_SETTINGS: CurrencySettings = {
  country: "IN",
  currency: "INR",
  rate: 1,
};

let cachedSettings: CurrencySettings | null = null;
let settingsPromise: Promise<CurrencySettings> | null = null;

export function getCurrencyForCountry(
  countryCode: string
): CurrencyCode {
  return CURRENCY_BY_COUNTRY[countryCode.toUpperCase()] ?? "INR";
}

export function formatPrice(
  inrAmount: number | string,
  settings: CurrencySettings = FALLBACK_SETTINGS
): string {
  const amount = Number(inrAmount);

  if (!Number.isFinite(amount)) {
    return "Price unavailable";
  }

  const convertedAmount = amount * settings.rate;

  return new Intl.NumberFormat(
    CURRENCY_LOCALES[settings.currency],
    {
      style: "currency",
      currency: settings.currency,
      maximumFractionDigits: 2,
    }
  ).format(convertedAmount);
}

export async function getCurrencySettings(): Promise<CurrencySettings> {
  if (cachedSettings) {
    return cachedSettings;
  }

  if (settingsPromise) {
    return settingsPromise;
  }

  settingsPromise = (async () => {
    try {
      // Detect visitor's country using their public IP.
      const locationResponse = await fetch(
        "https://ipapi.co/json/",
        { cache: "no-store" }
      );

      if (!locationResponse.ok) {
        throw new Error("Country detection failed");
      }

      const locationData = await locationResponse.json();

      const country = String(
        locationData.country_code || "IN"
      ).toUpperCase();

      const currency = getCurrencyForCountry(country);

      if (currency === "INR") {
        cachedSettings = {
          country,
          currency,
          rate: 1,
        };

        return cachedSettings;
      }

      // Fetch the latest available reference exchange rate.
      const ratesResponse = await fetch(
        `https://api.frankfurter.dev/v2/rates?base=INR&quotes=${currency}`,
        { cache: "no-store" }
      );

      if (!ratesResponse.ok) {
        throw new Error("Exchange rate request failed");
      }

      const ratesData = await ratesResponse.json();

      const matchingRate = Array.isArray(ratesData)
        ? ratesData.find(
            (item: { quote?: string; rate?: number }) =>
              item.quote === currency
          )
        : null;

      const rate = Number(matchingRate?.rate);

      if (!Number.isFinite(rate) || rate <= 0) {
        throw new Error("Invalid exchange rate");
      }

      cachedSettings = {
        country,
        currency,
        rate,
      };

      return cachedSettings;
    } catch (error) {
      console.error("Currency setup failed:", error);

      cachedSettings = FALLBACK_SETTINGS;
      return FALLBACK_SETTINGS;
    } finally {
      settingsPromise = null;
    }
  })();

  return settingsPromise;
}

// Useful when the visitor wants to retry country detection.
export function resetCurrencySettings(): void {
  cachedSettings = null;
  settingsPromise = null;
}
