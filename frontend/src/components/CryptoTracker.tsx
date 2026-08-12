import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';

interface CryptoPrice {
  symbol: string;
  name: string;
  price: number;
  change24h: number;
  icon: string;
}

export default function CryptoTracker() {
  const [prices, setPrices] = useState<CryptoPrice[]>([]);
  const [loading, setLoading] = useState(true);
  const [lastUpdated, setLastUpdated] = useState<Date | null>(null);

  const cryptos = [
    { symbol: 'bitcoin', name: 'Bitcoin', icon: '₿', display: 'BTC' },
    { symbol: 'ethereum', name: 'Ethereum', icon: 'Ξ', display: 'ETH' },
    { symbol: 'binancecoin', name: 'BNB', icon: '🔶', display: 'BNB' },
    { symbol: 'solana', name: 'Solana', icon: '◎', display: 'SOL' },
    { symbol: 'ripple', name: 'XRP', icon: '✕', display: 'XRP' },
    { symbol: 'cardano', name: 'Cardano', icon: '₳', display: 'ADA' },
  ];

  const fetchPrices = async () => {
    try {
      const ids = cryptos.map(c => c.symbol).join(',');
      const res = await fetch(
        `https://api.coingecko.com/api/v3/simple/price?ids=${ids}&vs_currencies=usd&include_24hr_change=true`
      );
      const data = await res.json();

      const updated = cryptos.map(c => ({
        symbol: c.display,
        name: c.name,
        icon: c.icon,
        price: data[c.symbol]?.usd || 0,
        change24h: data[c.symbol]?.usd_24h_change || 0,
      }));

      setPrices(updated);
      setLastUpdated(new Date());
    } catch (err) {
      console.error('Crypto fetch error:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchPrices();
    const interval = setInterval(fetchPrices, 60000); // Update every minute
    return () => clearInterval(interval);
  }, []);

  return (
    <div className="mt-6 p-6 bg-gray-900/40 border border-yellow-500/20 rounded-2xl backdrop-blur">
      <div className="flex justify-between items-center mb-4">
        <div>
          <h3 className="text-yellow-400 font-mono font-bold tracking-wider">💰 CRYPTO TRACKER</h3>
          <p className="text-xs text-gray-600 font-mono mt-1">
            {lastUpdated ? `Updated: ${lastUpdated.toLocaleTimeString()}` : 'Loading...'}
          </p>
        </div>
        <motion.button
          onClick={fetchPrices}
          whileHover={{ scale: 1.05 }}
          whileTap={{ scale: 0.95 }}
          className="px-3 py-1.5 bg-yellow-500/10 border border-yellow-500/20 text-yellow-400 rounded-lg font-mono text-xs hover:bg-yellow-500/20 transition-all"
        >
          ↻ REFRESH
        </motion.button>
      </div>

      {loading ? (
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3">
          {[...Array(6)].map((_, i) => (
            <div key={i} className="p-3 bg-gray-800/50 rounded-xl animate-pulse">
              <div className="h-4 bg-gray-700 rounded mb-2" />
              <div className="h-6 bg-gray-700 rounded mb-1" />
              <div className="h-3 bg-gray-700 rounded w-2/3" />
            </div>
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3">
          {prices.map((crypto, i) => (
            <motion.div
              key={crypto.symbol}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.05 }}
              whileHover={{ scale: 1.03 }}
              className="p-3 bg-gray-900/60 border border-gray-800 rounded-xl hover:border-yellow-500/20 transition-all cursor-default"
            >
              <div className="flex items-center justify-between mb-2">
                <span className="text-lg">{crypto.icon}</span>
                <span className={`text-xs font-mono font-bold ${crypto.change24h >= 0 ? 'text-green-400' : 'text-red-400'}`}>
                  {crypto.change24h >= 0 ? '▲' : '▼'} {Math.abs(crypto.change24h).toFixed(2)}%
                </span>
              </div>
              <p className="text-xs text-gray-500 font-mono">{crypto.symbol}</p>
              <p className="text-sm font-bold text-white font-mono">
                ${crypto.price >= 1000
                  ? crypto.price.toLocaleString('en-US', { maximumFractionDigits: 0 })
                  : crypto.price.toFixed(4)
                }
              </p>
            </motion.div>
          ))}
        </div>
      )}
    </div>
  );
}