import { useEffect } from "react";
import { useExchangeName } from "@/hooks/useExchangeName";

const setMetaContent = (el: HTMLMetaElement | null, value: string, attr: 'content' | 'text' = 'content') => {
  if (!el) return;
  if (attr === 'content') el.content = value;
  else el.textContent = value;
};

const ensureMetaByName = (name: string) => {
  try {
    let el = document.querySelector(`meta[name="${name}"]`) as HTMLMetaElement | null;
    if (!el) {
      el = document.createElement('meta');
      el.setAttribute('name', name);
      document.head.appendChild(el);
    }
    return el;
  } catch (e) {
    return null;
  }
};

const ensureMetaByProperty = (prop: string) => {
  try {
    let el = document.querySelector(`meta[property="${prop}"]`) as HTMLMetaElement | null;
    if (!el) {
      el = document.createElement('meta');
      el.setAttribute('property', prop);
      document.head.appendChild(el);
    }
    return el;
  } catch (e) {
    return null;
  }
};

export const ExchangeNameUpdater = () => {
  const exchangeName = useExchangeName();

  useEffect(() => {
    if (!exchangeName) return;

    const suffix = ' - Secure Crypto Trading & P2P Platform';
    try {
      document.title = `${exchangeName}${suffix}`;

      const description = `Trade, invest, and exchange cryptocurrencies securely on ${exchangeName}. Buy & sell BTC, ETH, USDT through P2P marketplace, investment pools, and gift card exchange.`;

      // Ensure and update meta tags (create them if missing)
      setMetaContent(ensureMetaByName('description'), description);
      setMetaContent(ensureMetaByName('author'), exchangeName);
      setMetaContent(ensureMetaByProperty('og:title'), `${exchangeName}${suffix}`);
      setMetaContent(ensureMetaByName('twitter:title'), `${exchangeName}${suffix}`);
      setMetaContent(ensureMetaByProperty('og:description'), `Trade, invest, and exchange cryptocurrencies securely on ${exchangeName}.`);
      setMetaContent(ensureMetaByName('twitter:description'), `Trade, invest, and exchange cryptocurrencies securely on ${exchangeName}.`);
    } catch (e) {
      // ignore DOM access errors in SSR or tests
    }
  }, [exchangeName]);

  return null;
};

export default ExchangeNameUpdater;
