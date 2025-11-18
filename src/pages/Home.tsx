import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { ArrowRight, Shield, TrendingUp, Users, Wallet, Gift, LineChart, TrendingDown, ArrowUp, Award } from "lucide-react";
import { Link, useNavigate } from "react-router-dom";
import { Navbar } from "@/components/Navbar";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";
import { useExchangeName } from "@/hooks/useExchangeName";

interface CryptoPrice {
  id: string;
  symbol: string;
  name: string;
  current_price: number;
  price_change_percentage_24h: number;
  sparkline_in_7d: {
    price: number[];
  };
}

const Home = () => {
  const [prices, setPrices] = useState<CryptoPrice[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedCoin, setSelectedCoin] = useState<string>('BTC');
  const [bonuses, setBonuses] = useState<any[]>([]);
  const exchangeName = useExchangeName();
  const navigate = useNavigate();
  const { user } = useAuth();

  useEffect(() => {
    fetchPrices();
    fetchBonuses();
    const interval = setInterval(fetchPrices, 60000);
    return () => clearInterval(interval);
  }, []);

  const fetchPrices = async () => {
    try {
      const response = await fetch(
        'https://api.coingecko.com/api/v3/coins/markets?vs_currency=usd&ids=bitcoin,ethereum,tether,solana,binancecoin&order=market_cap_desc&per_page=5&page=1&sparkline=true'
      );
      const data = await response.json();
      setPrices(data);
      setLoading(false);
    } catch (error) {
      console.error('Error fetching prices:', error);
      setLoading(false);
    }
  };

  const fetchBonuses = async () => {
    const { data } = await supabase
      .from('bonuses')
      .select('*')
      .eq('is_active', true)
      .order('created_at', { ascending: false })
      .limit(3);
    if (data) setBonuses(data);
  };

  const getCoinIcon = (symbol: string) => {
    const baseUrl = 'https://assets.coingecko.com/coins/images';
    const icons: { [key: string]: string } = {
      'BTC': `${baseUrl}/1/large/bitcoin.png`,
      'ETH': `${baseUrl}/279/large/ethereum.png`,
      'USDT': `${baseUrl}/325/large/tether.png`,
      'SOL': `${baseUrl}/4128/large/solana.png`,
      'BNB': `${baseUrl}/825/large/bnb-icon2_2x.png`
    };
    return icons[symbol.toUpperCase()] || '';
  };

  // TradingView Widget Component for selected coin
  const TradingViewWidget = ({ symbol }: { symbol: string }) => {
    useEffect(() => {
      const containerId = `tradingview-widget-${symbol}`;
      const container = document.getElementById(containerId);
      
      if (!container || container.querySelector('script')) return;

      const script = document.createElement('script');
      script.src = 'https://s3.tradingview.com/external-embedding/embed-widget-advanced-chart.js';
      script.type = 'text/javascript';
      script.async = true;
      
      const symbolMap: { [key: string]: string } = {
        'BTC': 'BINANCE:BTCUSDT',
        'ETH': 'BINANCE:ETHUSDT',
        'USDT': 'BINANCE:USDTUSDT',
        'SOL': 'BINANCE:SOLUSDT',
        'BNB': 'BINANCE:BNBUSDT'
      };

      script.innerHTML = JSON.stringify({
        "autosize": true,
        "symbol": symbolMap[symbol] || 'BINANCE:BTCUSDT',
        "interval": "D",
        "timezone": "Etc/UTC",
        "theme": "dark",
        "style": "1",
        "locale": "en",
        "enable_publishing": false,
        "allow_symbol_change": false,
        "calendar": false,
        "support_host": "https://www.tradingview.com",
        "hide_side_toolbar": false,
        "withdateranges": true,
        "range": "12M",
        "save_image": false,
        "hide_volume": false,
        "studies": []
      });

      container.appendChild(script);

      return () => {
        const existingScript = container.querySelector('script');
        if (existingScript) {
          existingScript.remove();
        }
      };
    }, [symbol]);

    return <div id={`tradingview-widget-${symbol}`} style={{ height: '400px' }}></div>;
  };

  return (
    <div className="min-h-screen dark bg-background text-foreground">
          <Navbar />

      {/* Live Crypto Prices Bar */}
      <section className="pt-20 pb-4 px-4 border-b border-border/50 bg-card/30">
        <div className="container mx-auto">
          {/* Continuous marquee (looping) for all screen sizes. Duplicates prices for seamless loop. */}
          <div className="price-marquee pb-2 no-scrollbar">
            {loading ? (
              <div className="text-center w-full py-4 text-muted-foreground">Loading prices...</div>
            ) : (
              <div className="marquee-track">
                {[...prices, ...prices].map((coin, idx) => {
                  const icon = getCoinIcon(coin.symbol);
                  const key = `${coin.id}-${idx}`;
                  return (
                    <div key={key} className="flex items-center gap-3 min-w-fit cursor-pointer hover:opacity-80 transition-opacity" onClick={() => setSelectedCoin(coin.symbol.toUpperCase())}>
                      {icon && <img src={icon} alt={coin.symbol} className="w-6 h-6" />}
                      <div className="font-bold text-foreground">{coin.symbol.toUpperCase()}</div>
                      <div className="text-foreground font-semibold">${coin.current_price.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 6 })}</div>
                      <div className={`flex items-center gap-1 text-sm font-semibold ${coin.price_change_percentage_24h >= 0 ? 'text-success' : 'text-destructive'}`}>
                        {coin.price_change_percentage_24h >= 0 ? <ArrowUp className="w-3 h-3" /> : <TrendingDown className="w-3 h-3" />}
                        {Math.abs(coin.price_change_percentage_24h).toFixed(2)}%
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </section>

      {/* Hero Section */}
      <section className="pt-24 pb-20 px-4">
        <div className="container mx-auto text-center">
          <div className="inline-block px-4 py-2 rounded-full glass border border-primary/30 mb-6 animate-fade-in">
            <span className="text-sm text-primary font-semibold">🚀 Secure & Trusted Crypto Exchange</span>
          </div>
          
          <h1 className="text-5xl md:text-7xl font-bold mb-6 animate-fade-in text-foreground">
            Trade Crypto with
            <br />
            <span className="bg-gradient-to-r from-primary via-accent to-primary bg-clip-text text-transparent">Confidence & Profit</span>
          </h1>
          
          <p className="text-xl text-muted-foreground mb-8 max-w-2xl mx-auto animate-fade-in">
            Buy, sell, and trade Bitcoin, Ethereum, USDT and more. Join our P2P marketplace or invest in high-yield pools.
          </p>
          
          <div className="flex flex-col sm:flex-row items-center justify-center gap-4 mb-12 animate-fade-in">
            <Link to="/signup">
              <Button size="lg" className="bg-gradient-primary hover:opacity-90 text-lg px-8 glow-primary text-white">
                Start Trading Now <ArrowRight className="ml-2" />
              </Button>
            </Link>
            <Link to="/login">
              <Button size="lg" variant="outline" className="text-lg px-8 border-border hover:bg-secondary text-foreground">
                Log In
              </Button>
            </Link>
          </div>

          {/* Live Chart */}
          {!loading && (
            <div className="mt-16 max-w-5xl mx-auto">
              <div className="glass rounded-2xl p-6 border border-border/50">
                <div className="flex items-center gap-4 mb-6">
                  <h3 className="text-2xl font-bold text-left text-foreground">Live Market Trends</h3>
                  <div className="flex items-center gap-2 flex-wrap md:flex-nowrap">
                    {['BTC', 'ETH', 'SOL'].map(coin => {
                      const icon = getCoinIcon(coin);
                      return (
                        <button
                          key={coin}
                          onClick={() => setSelectedCoin(coin)}
                          className={`flex items-center gap-2 px-3 py-1 rounded-lg transition-all ${
                            selectedCoin === coin
                              ? 'bg-primary text-white'
                              : 'bg-secondary text-muted-foreground hover:bg-secondary/80'
                          }`}
                        >
                          {icon && <img src={icon} alt={coin} className="w-4 h-4" />}
                          <span className="text-sm font-semibold">{coin}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>
                <TradingViewWidget symbol={selectedCoin} />
              </div>
            </div>
          )}

          {/* Stats */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-6 max-w-4xl mx-auto mt-16">
            {[
              { value: "$2.5B+", label: "Trading Volume" },
              { value: "150K+", label: "Active Users" },
              { value: "99.9%", label: "Uptime" },
              { value: "24/7", label: "Support" }
            ].map((stat, i) => (
              <div key={i} className="glass rounded-2xl p-6 border border-border/50 animate-fade-in" style={{ animationDelay: `${i * 0.1}s` }}>
                <div className="text-3xl font-bold bg-gradient-to-r from-primary to-accent bg-clip-text text-transparent mb-2">{stat.value}</div>
                <div className="text-sm text-muted-foreground">{stat.label}</div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Features */}
      <section className="py-20 px-4 bg-gradient-to-b from-transparent to-background/50">
        <div className="container mx-auto">
            <div className="text-center mb-16">
            <h2 className="text-4xl md:text-5xl font-bold mb-4 text-foreground">Why Choose {exchangeName}?</h2>
            <p className="text-xl text-muted-foreground">Everything you need in one powerful platform</p>
          </div>

          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-8">
            {[
              {
                icon: <TrendingUp className="w-8 h-8" />,
                title: "Crypto Trading",
                description: "Buy low, sell high. Trade cryptocurrencies with advanced tools and real-time market data."
              },
              {
                icon: <Users className="w-8 h-8" />,
                title: "Arbitrage Selling",
                description: "Trade directly with other users. Multiple payment methods, escrow protection, and instant settlements."
              },
              {
                icon: <LineChart className="w-8 h-8" />,
                title: "Investment Pools",
                description: "Earn passive income with our high-yield USDT investment plans. Transparent ROI and flexible terms."
              },
              {
                icon: <Gift className="w-8 h-8" />,
                title: "Gift Card Exchange",
                description: "Convert your unused gift cards (Amazon, Steam, iTunes) to USDT instantly with competitive rates."
              },
              {
                icon: <Wallet className="w-8 h-8" />,
                title: "Multi-Coin Wallets",
                description: "Secure wallets for BTC, ETH, USDT and more. Easy deposits and withdrawals with real-time tracking."
              },
              {
                icon: <Shield className="w-8 h-8" />,
                title: "Bank-Level Security",
                description: "2FA authentication, encrypted storage, cold wallets, and 24/7 fraud monitoring keep your assets safe."
              }
            ].map((feature, i) => (
              <div 
                key={i} 
                className="glass rounded-2xl p-8 border border-border/50 hover:border-primary/50 transition-all duration-300 animate-fade-in hover:shadow-lg"
                style={{ animationDelay: `${i * 0.1}s` }}
              >
                <div className="w-16 h-16 rounded-xl bg-gradient-primary flex items-center justify-center mb-6 text-primary-foreground">
                  {feature.icon}
                </div>
                <h3 className="text-2xl font-bold mb-3 text-foreground">{feature.title}</h3>
                <p className="text-muted-foreground">{feature.description}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Bonuses Section */}
      {bonuses.length > 0 && (
        <section className="py-20 px-4 bg-gradient-to-b from-transparent to-background/50">
          <div className="container mx-auto">
            <div className="text-center mb-16">
              <h2 className="text-4xl md:text-5xl font-bold mb-4 text-foreground">Exclusive Bonuses</h2>
              <p className="text-xl text-muted-foreground">Claim your rewards today</p>
            </div>

            <div className="grid md:grid-cols-3 gap-8 max-w-5xl mx-auto">
              {bonuses.map((bonus) => (
                <div 
                  key={bonus.id}
                  className="glass rounded-2xl p-8 border border-border/50 hover:border-primary/50 transition-all duration-300 hover:shadow-lg"
                >
                  <div className="w-16 h-16 rounded-xl bg-gradient-primary flex items-center justify-center mb-6 text-primary-foreground mx-auto">
                    <Award className="w-8 h-8" />
                  </div>
                  <h3 className="text-2xl font-bold mb-3 text-foreground text-center">{bonus.name}</h3>
                  <p className="text-muted-foreground mb-4 text-center">{bonus.description}</p>
                  <div className="text-center">
                    <div className="text-4xl font-bold bg-gradient-to-r from-primary to-accent bg-clip-text text-transparent mb-2">
                      ${parseFloat(bonus.amount).toFixed(0)}
                    </div>
                    <div className="text-sm text-muted-foreground capitalize mb-6">{bonus.bonus_type} Bonus</div>
                    <Link to="/signup">
                      <Button className="bg-gradient-primary hover:opacity-90 text-white w-full">
                        Claim Now <ArrowRight className="ml-2 w-4 h-4" />
                      </Button>
                    </Link>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* How It Works */}
      <section className="py-20 px-4">
        <div className="container mx-auto">
          <div className="text-center mb-16">
            <h2 className="text-4xl md:text-5xl font-bold mb-4 text-foreground">Start Trading in 3 Steps</h2>
            <p className="text-xl text-muted-foreground">Simple, fast, and secure onboarding</p>
          </div>

          <div className="grid md:grid-cols-3 gap-8 max-w-5xl mx-auto">
            {[
              { step: "01", title: "Create Account", desc: "Sign up in seconds with just your email" },
              { step: "02", title: "Verify Identity", desc: "Complete our simple KYC process for security" },
              { step: "03", title: "Start Trading", desc: "Deposit, trade, and withdraw your crypto anytime" }
            ].map((item, i) => (
              <div key={i} className="text-center relative">
                <div className="w-20 h-20 rounded-full bg-gradient-primary flex items-center justify-center mx-auto mb-6 text-3xl font-bold text-primary-foreground animate-pulse-glow">
                  {item.step}
                </div>
                <h3 className="text-2xl font-bold mb-3 text-foreground">{item.title}</h3>
                <p className="text-muted-foreground">{item.desc}</p>
                {i < 2 && (
                  <div className="hidden md:block absolute top-10 left-[60%] w-[80%] h-0.5 bg-gradient-to-r from-primary to-transparent"></div>
                )}
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="py-20 px-4">
        <div className="container mx-auto">
          <div className="glass rounded-3xl p-12 text-center relative overflow-hidden border border-primary/30">
            <div className="absolute inset-0 bg-gradient-primary opacity-10"></div>
            <div className="relative z-10">
              <h2 className="text-4xl md:text-5xl font-bold mb-6 text-foreground">Ready to Start Trading?</h2>
              <p className="text-xl text-muted-foreground mb-8 max-w-2xl mx-auto">
                Join thousands of traders already profiting on {exchangeName}
              </p>
              <Link to="/signup">
                <Button size="lg" className="bg-gradient-primary hover:opacity-90 text-lg px-6 md:px-12 glow-primary text-white w-full sm:w-auto">
                  Create Free Account <ArrowRight className="ml-2" />
                </Button>
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="py-12 px-4 border-t border-border/50">
        <div className="container mx-auto">
          <div className="flex flex-col md:flex-row justify-between items-center gap-6">
            <div className="flex items-center gap-2">
              <div className="w-10 h-10 rounded-lg bg-gradient-primary flex items-center justify-center">
                <span className="text-2xl font-bold text-primary-foreground">{exchangeName.charAt(0).toUpperCase()}</span>
              </div>
              <span className="text-xl font-bold text-foreground">{exchangeName}</span>
            </div>
            <div className="text-sm text-muted-foreground">
              © 2025 {exchangeName}. All rights reserved.
            </div>
            <div className="flex gap-6 text-sm text-muted-foreground">
              <a href="#" className="hover:text-foreground transition-colors">Terms</a>
              <a href="#" className="hover:text-foreground transition-colors">Privacy</a>
              <a href="#" className="hover:text-foreground transition-colors">Support</a>
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
};

export default Home;
