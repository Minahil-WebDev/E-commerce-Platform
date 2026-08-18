import { createContext, useContext, useState, type ReactNode } from 'react';
import type { Currency } from '@/types';
import { CURRENCIES } from '@/types';

interface CurrencyContextValue {
  currency: Currency;
  setCurrencyByCode: (code: string) => void;
  format: (usd: number) => string;
}

const CurrencyContext = createContext<CurrencyContextValue | undefined>(undefined);

export function CurrencyProvider({ children }: { children: ReactNode }) {
  const [currency, setCurrency] = useState<Currency>(CURRENCIES[0]);

  function setCurrencyByCode(code: string) {
    const next = CURRENCIES.find((c) => c.code === code);
    if (next) setCurrency(next);
  }

  function format(usd: number) {
    const converted = usd * currency.rate;
    const symbol = currency.symbol;
    const formatted = converted.toLocaleString(undefined, {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    });
    return `${symbol}${formatted}`;
  }

  return (
    <CurrencyContext.Provider value={{ currency, setCurrencyByCode, format }}>
      {children}
    </CurrencyContext.Provider>
  );
}

// eslint-disable-next-line react-refresh/only-export-components
export function useCurrency() {
  const ctx = useContext(CurrencyContext);
  if (!ctx) throw new Error('useCurrency must be used within CurrencyProvider');
  return ctx;
}
