import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogDescription } from "@/components/ui/dialog";
import { useNavigate } from "react-router-dom";
import { toast } from "sonner";
import { Navbar } from "@/components/Navbar";
import { Card } from "@/components/ui/card";
import { ArrowUpRight, ArrowDownLeft, Plus, TrendingUp, Wallet, Users, Gift, FileText, TrendingDown } from "lucide-react";
import { Link } from "react-router-dom";
import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { BonusCountdown } from "@/components/BonusCountdown";


interface CryptoPrice {
  id: string;
  symbol: string;
  current_price: number;
  price_change_percentage_24h: number;
  sparkline_in_7d: {
    price: number[];
  };
}

const Dashboard = () => {
  const [wallets, setWallets] = useState<any[]>([]);
  const [prices, setPrices] = useState<CryptoPrice[]>([]);
  const [totalBalance, setTotalBalance] = useState(0);
  const [depositBonuses, setDepositBonuses] = useState<any[]>([]);
  const [claiming, setClaiming] = useState(false);
  const [userBonuses, setUserBonuses] = useState<any[]>([]);
  const [showDepositModal, setShowDepositModal] = useState(false);
  const [depositModalMessage, setDepositModalMessage] = useState<string | null>(null);
  const [showBuyDialog, setShowBuyDialog] = useState(false);
  const [selectedBuyWalletId, setSelectedBuyWalletId] = useState<string | null>(null);
  const [buyCurrency, setBuyCurrency] = useState<string | null>(null);
  const [depositAddresses, setDepositAddresses] = useState<any[]>([]);
  const [selectedBuyCoin, setSelectedBuyCoin] = useState<string | null>(null);
  const [selectedBuyAmount, setSelectedBuyAmount] = useState<number | null>(null);
  const [profile, setProfile] = useState<any>(null);
  const { user } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    if (user) {
      fetchWallets();
      fetchDepositAddresses();
      fetchDepositBonuses();
      fetchUserBonuses();
      fetchPrices();
      fetchProfile();
      const interval = setInterval(fetchPrices, 60000);
      return () => clearInterval(interval);
    }
  }, [user]);

  const fetchDepositBonuses = async () => {
    try {
      const { data } = await supabase
        .from('bonuses')
        .select('*')
        .eq('bonus_type', 'deposit')
        .eq('is_active', true)
        .order('created_at', { ascending: false });

      setDepositBonuses(data || []);
    } catch (e) {
      console.error('Failed to fetch deposit bonuses', e);
    }
  };

  const hasUserBonus = async (bonusId: string) => {
    const { data } = await supabase
      .from('user_bonuses')
      .select('*')
      .eq('bonus_id', bonusId)
      .eq('user_id', user!.id);

    return (data || []).length > 0;
  };

  const claimBonus = async (bonus: any) => {
    if (!user) return;
    setClaiming(true);
    try {
      const already = userBonuses.some(ub => ub.bonus_id === bonus.id);
      if (already) {
        toast.error('You have already claimed this bonus or it is pending.');
        setClaiming(false);
        return;
      }

      // Determine minimum deposit requirement (if any)
      let minDeposit: number | null = null;
      try {
        if (bonus.requirements) {
          const req = typeof bonus.requirements === 'string' ? JSON.parse(bonus.requirements) : bonus.requirements;
          minDeposit = req?.min_deposit ?? null;
        }
      } catch (e) {
        console.warn('Invalid bonus requirements', e);
      }

      // Compute user's total balance across wallets
      const userTotal = wallets.reduce((s: number, w: any) => s + (Number(w.balance) || 0), 0);

      if (minDeposit !== null) {
        if (userTotal < Number(minDeposit)) {
          setDepositModalMessage(`You need at least $${Number(minDeposit).toFixed(2)} in your wallets to claim this bonus. Please deposit to continue.`);
          setShowDepositModal(true);
          setClaiming(false);
          return;
        }
      } else if (userTotal <= 0) {
        setDepositModalMessage('You have no funds in your wallets. Please deposit to claim this bonus.');
        setShowDepositModal(true);
        setClaiming(false);
        return;
      }

      const { error } = await supabase.from('user_bonuses').insert([{
        user_id: user.id,
        bonus_id: bonus.id,
        amount: bonus.amount,
        status: 'pending'
      }]);

      if (error) {
        console.error('Failed to claim bonus', error);
        toast.error('Failed to claim bonus');
      } else {
        toast.success('Bonus claimed — it will be reviewed by admin.');
        // refresh local user bonuses list
        await fetchUserBonuses();
      }
      fetchDepositBonuses();
    } catch (e) {
      console.error(e);
    } finally {
      setClaiming(false);
    }
  };

  const fetchUserBonuses = async () => {
    if (!user) return;
    try {
      const { data } = await supabase
        .from('user_bonuses')
        .select('*')
        .eq('user_id', user.id);
      setUserBonuses(data || []);
    } catch (e) {
      console.error('Failed to fetch user bonuses', e);
    }
  };

  const fetchProfile = async () => {
    if (!user) return;
    try {
      const { data } = await supabase
        .from('profiles')
        .select('bonus_countdown_reset_at')
        .eq('id', user.id)
        .single();
      
      if (data) {
        setProfile(data);
        // Check if countdown has expired and reset if needed
        if (data.bonus_countdown_reset_at) {
          const resetTime = new Date(data.bonus_countdown_reset_at).getTime();
          const now = new Date().getTime();
          if (resetTime <= now) {
            await resetCountdown();
          }
        } else {
          // Initialize countdown if it doesn't exist
          await resetCountdown();
        }
      }
    } catch (e) {
      console.error('Failed to fetch profile', e);
    }
  };

  const resetCountdown = async () => {
    if (!user) return;
    try {
      const newResetTime = new Date();
      newResetTime.setDate(newResetTime.getDate() + 5); // 5 days from now
      
      const { error } = await supabase
        .from('profiles')
        .update({ bonus_countdown_reset_at: newResetTime.toISOString() })
        .eq('id', user.id);

      if (error) {
        console.error('Failed to reset countdown', error);
      } else {
        // Refresh profile to get updated countdown
        await fetchProfile();
        toast.success('Bonus countdown updated!');
      }
    } catch (e) {
      console.error('Failed to reset countdown', e);
    }
  };

  const fetchWallets = async () => {
    const { data } = await supabase
      .from('wallets')
      .select('*')
      .eq('user_id', user!.id);
    
    if (data) {
      setWallets(data);
      const total = data.reduce((sum: number, w: any) => sum + parseFloat(w.balance || '0'), 0);
      setTotalBalance(total * 1000);
    }
  };

  const getWalletAddress = (w: any) => {
    // Prefer admin-configured deposit_addresses for the coin first
    try {
      const coin = w?.coin_symbol;
      if (coin) {
        const addrObj = depositAddresses.find((d) => d.coin_symbol === coin && d.is_active);
        if (addrObj && addrObj.address) return addrObj.address;
      }
    } catch (e) {
      // ignore
    }
    return (
      w?.deposit_address || w?.address || w?.wallet_address || w?.receive_address || w?.public_address || ""
    );
  };

  const openBuyForWallet = (wallet?: any, currency?: string) => {
    if (wallet) setSelectedBuyWalletId(wallet.id);
    else setSelectedBuyWalletId(wallets?.[0]?.id ?? null);
    setBuyCurrency(currency ?? wallet?.coin_symbol ?? wallets?.[0]?.coin_symbol ?? 'BTC');
    setShowBuyDialog(true);
  };

  const constructMoonpayUrl = (currencyCode: string, address?: string) => {
    try {
      const base = (import.meta as any).env.VITE_MOONPAY_BASE || 'https://buy.moonpay.com/';
      const url = new URL(base);
      if (currencyCode) url.searchParams.set('currencyCode', currencyCode);
      if (address) url.searchParams.set('walletAddress', address);
      // Optional sellerId or apiKey if set in env — not required but supported if you configure it
      const sellerId = (import.meta as any).env.VITE_MOONPAY_SELLER_ID;
      if (sellerId) url.searchParams.set('sellerId', sellerId);
      return url.toString();
    } catch (e) {
      return 'https://buy.moonpay.com/';
    }
  };

  // Construct MoonPay URL with optional USD amount (baseCurrencyAmount)
  const constructMoonpayUrlWithAmount = (currencyCode: string, address?: string, amountUsd?: number) => {
    try {
      const base = (import.meta as any).env.VITE_MOONPAY_BASE || 'https://buy.moonpay.com/';
      const url = new URL(base);
      if (currencyCode) url.searchParams.set('currencyCode', currencyCode);
      if (address) url.searchParams.set('walletAddress', address);
      if (amountUsd && Number(amountUsd) > 0) {
        // MoonPay supports baseCurrency and baseCurrencyAmount to prefill USD amount
        url.searchParams.set('baseCurrency', 'USD');
        url.searchParams.set('baseCurrencyAmount', String(Number(amountUsd)));
      }
      const sellerId = (import.meta as any).env.VITE_MOONPAY_SELLER_ID;
      if (sellerId) url.searchParams.set('sellerId', sellerId);
      return url.toString();
    } catch (e) {
      return 'https://buy.moonpay.com/';
    }
  };

  const openMoonpayOrDialog = (wallet?: any, currency?: string) => {
    const w = wallet || wallets?.[0];
    const cur = (currency || w?.coin_symbol || buyCurrency || selectedBuyCoin || 'BTC').toUpperCase();
    // prefer admin deposit address for the selected coin
    // We need an amount from the user before sending to MoonPay. Open the dialog to collect amount and coin.
    setSelectedBuyWalletId(w?.id ?? null);
    setBuyCurrency(cur);
    setSelectedBuyCoin(cur ?? (depositAddresses[0]?.coin_symbol ?? null));
    setSelectedBuyAmount(null);
    setShowBuyDialog(true);
  };

  const fetchDepositAddresses = async () => {
    try {
      const { data } = await supabase.from('deposit_addresses').select('*').eq('is_active', true);
      if (data) {
        setDepositAddresses(data);
        if (!selectedBuyCoin && data.length > 0) setSelectedBuyCoin(data[0].coin_symbol);
      }
    } catch (e) {
      console.error('Failed to fetch deposit addresses', e);
    }
  };


  const fetchPrices = async () => {
    try {
      const response = await fetch(
        'https://api.coingecko.com/api/v3/coins/markets?vs_currency=usd&ids=bitcoin,ethereum,solana,binancecoin&order=market_cap_desc&per_page=5&page=1&sparkline=true'
      );
      const data = await response.json();
      setPrices(data);
    } catch (error) {
      console.error('Error fetching prices:', error);
    }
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

  const LineChartIcon = () => <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M3 3v18h18"/><path d="m19 9-5 5-4-4-3 3"/></svg>;

  return (
    <div className="min-h-screen dark bg-background">
      <Navbar />

      <div className="container mx-auto px-4 py-8">
        {/* Welcome Section */}
        <div className="mb-8">
          <h1 className="text-3xl font-bold mb-2 text-foreground">Welcome back!</h1>
          <p className="text-muted-foreground">Manage your crypto portfolio and investments</p>
        </div>

        {/* Balance Card */}
        <div className="glass rounded-3xl p-8 mb-8 relative overflow-hidden border border-border/50">
          <div className="absolute inset-0 bg-gradient-primary opacity-10"></div>
          <div className="relative z-10">
            <div className="flex items-center gap-2 text-sm text-muted-foreground mb-2">
              <Wallet className="w-4 h-4" />
              Total Balance
            </div>
            <div className="text-5xl font-bold mb-6 text-foreground">${totalBalance.toFixed(2)}</div>
            <div className="flex items-center gap-2 text-success mb-8">
              <TrendingUp className="w-5 h-5" />
              <span className="font-semibold">Portfolio value</span>
            </div>
            <div className="flex flex-wrap gap-4">
              <Link to="/wallets">
                <Button className="bg-gradient-primary hover:opacity-90 glow-primary text-white">
                  <Plus className="mr-2 w-4 h-4" />
                  Deposit
                </Button>
              </Link>
              <Button onClick={() => openMoonpayOrDialog(wallets?.[0])} className="bg-gradient-primary hover:shadow-md text-white px-4 py-2 rounded-lg flex items-center gap-2">
                <ArrowUpRight className="w-4 h-4" />
                <span className="font-semibold">Buy</span>
              </Button>
              <Link to="/withdraw">
                <Button variant="outline" className="border-border hover:bg-secondary text-foreground">
                  <ArrowUpRight className="mr-2 w-4 h-4" />
                  Withdraw
                </Button>
              </Link>
              <Link to="/wallets">
                <Button variant="outline" className="border-border hover:bg-secondary text-foreground">
                  <ArrowDownLeft className="mr-2 w-4 h-4" />
                  Receive
                </Button>
              </Link>
            </div>
          </div>
        </div>


        {/* Live Market Prices */}
        <div className="mb-8">
          <Card className="glass border border-border/50">
            <div className="p-6">
              <h2 className="text-2xl font-bold mb-6 text-foreground">Live Market Prices</h2>
              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-3 md:gap-4">
                {prices.map((coin) => {
                  return (
                    <div key={coin.id} className="p-4 rounded-xl border border-border/50 hover:border-primary/50 transition-all bg-card/30">
                      <div className="flex items-center gap-2 mb-3">
                        {getCoinIcon(coin.symbol) && <img src={getCoinIcon(coin.symbol)} alt={coin.symbol} className="w-5 h-5" />}
                        <div className="font-bold text-foreground">{coin.symbol.toUpperCase()}</div>
                        <div className={`flex items-center gap-1 text-xs ${coin.price_change_percentage_24h >= 0 ? 'text-success' : 'text-destructive'}`}>
                          {coin.price_change_percentage_24h >= 0 ? <TrendingUp className="w-3 h-3" /> : <TrendingDown className="w-3 h-3" />}
                          {Math.abs(coin.price_change_percentage_24h).toFixed(2)}%
                        </div>
                      </div>
                      <div className="text-xl font-bold mb-3 text-foreground">
                        ${coin.current_price.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 6 })}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </Card>
        </div>

        {/* Bonus Countdown */}
        {profile?.bonus_countdown_reset_at && (
          <div className="mb-8">
            <BonusCountdown 
              resetAt={profile.bonus_countdown_reset_at} 
              onReset={resetCountdown}
            />
          </div>
        )}

        {/* Deposit Bonus */}
        {depositBonuses.length > 0 && (
          <div className="mb-8">
            <Card className="glass border border-border/50 p-6">
              <h2 className="text-2xl font-bold mb-4 text-foreground">Deposit Bonus</h2>
              {depositBonuses.map((b) => {
                // requirements may be JSON with min_deposit
                let minDeposit = null;
                try {
                  if (b.requirements) {
                    const req = typeof b.requirements === 'string' ? JSON.parse(b.requirements) : b.requirements;
                    minDeposit = req?.min_deposit ?? null;
                  }
                } catch (e) {
                  console.warn('Invalid bonus requirements', e);
                }

                return (
                  <div key={b.id} className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 py-4 border-b last:border-b-0">
                    <div>
                      <div className="text-lg font-semibold text-foreground mb-1">{b.name}</div>
                      <div className="text-sm text-muted-foreground mb-2">{b.description}</div>
                      <div className="text-sm">Deposit <span className="font-bold text-accent">${minDeposit ?? '—'}</span> and get <span className="font-bold text-success">${parseFloat(b.amount).toFixed(2)}</span> on top.</div>
                    </div>
                    <div className="flex items-center gap-3">
                      <Button onClick={() => claimBonus(b)} disabled={claiming} className="bg-gradient-primary hover:opacity-90">{claiming ? 'Claiming...' : 'Claim Bonus'}</Button>
                    </div>
                  </div>
                );
              })}
            </Card>
          </div>
        )}

        {/* Deposit modal when user needs to fund wallets */}
        <Dialog open={showDepositModal} onOpenChange={setShowDepositModal}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Deposit Required</DialogTitle>
            </DialogHeader>
            <div className="pt-2">
              <DialogDescription>{depositModalMessage}</DialogDescription>
            </div>
            <DialogFooter className="mt-4">
              <div className="flex gap-2">
                <Button onClick={() => { setShowDepositModal(false); navigate('/wallets'); }} className="bg-gradient-primary">Go to Deposit</Button>
                <Button variant="outline" onClick={() => setShowDepositModal(false)}>Close</Button>
              </div>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* Buy dialog: copy address + open MoonPay */}
        <Dialog open={showBuyDialog} onOpenChange={setShowBuyDialog}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Buy Crypto via MoonPay</DialogTitle>
            </DialogHeader>

            <div className="pt-2 space-y-4">
              <DialogDescription>
                Purchase crypto with a credit/debit card using MoonPay. Select which wallet to receive your funds, copy the deposit address, then open MoonPay to complete the purchase.
              </DialogDescription>

              <div>
                <label className="text-sm text-muted-foreground">Select cryptocurrency</label>
                <div className="mt-2">
                  <select
                    className="w-full p-2 rounded-md bg-transparent border border-border/40 text-card-foreground"
                    value={selectedBuyCoin ?? (depositAddresses[0]?.coin_symbol ?? '')}
                    onChange={(e) => setSelectedBuyCoin(e.target.value)}
                  >
                    {depositAddresses.map(d => (
                      <option key={d.id} value={d.coin_symbol}>{d.coin_symbol} — {d.address ? 'Address available' : 'No address'}</option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="text-sm text-muted-foreground">Amount (USD)</label>
                <div className="mt-2 flex gap-2 items-center">
                  <input
                    type="number"
                    min={200}
                    step={1}
                    value={selectedBuyAmount ?? ''}
                    onChange={(e) => setSelectedBuyAmount(e.target.value ? Number(e.target.value) : null)}
                    placeholder="Enter amount in USD (minimum 200)"
                    className="flex-1 p-3 rounded-md bg-transparent border border-border/40 text-card-foreground text-sm"
                  />
                </div>
                <p className="text-xs text-muted-foreground mt-2">Minimum purchase amount is $200. Enter the USD amount you want to spend; we'll open MoonPay prefilled with this value.</p>
              </div>

              <div>
                <label className="text-sm text-muted-foreground">Deposit address</label>
                <div className="mt-2 flex gap-2 items-center">
                  <input
                    readOnly
                    value={(() => {
                      const addrObj = depositAddresses.find(a => a.coin_symbol === (selectedBuyCoin || buyCurrency)) || {} as any;
                      if (addrObj && addrObj.address) return addrObj.address;
                      // fallback to user's wallet address
                      const w = wallets.find(x => x.id === selectedBuyWalletId) || wallets[0] || {};
                      return getWalletAddress(w) || '';
                    })()}
                    className="flex-1 p-2 rounded-md bg-transparent border border-border/40 text-card-foreground text-sm"
                  />
                  <Button onClick={async () => {
                    const addrObj = depositAddresses.find(a => a.coin_symbol === (selectedBuyCoin || buyCurrency)) || {} as any;
                    const addr = addrObj?.address || getWalletAddress(wallets.find(x => x.id === selectedBuyWalletId) || wallets[0] || {});
                    if (!addr) { toast.error('No deposit address available for this coin'); return; }
                    try {
                      await navigator.clipboard.writeText(addr);
                      toast.success('Address copied to clipboard');
                    } catch (e) {
                      toast.error('Failed to copy address');
                    }
                  }} className="px-3">Copy</Button>
                </div>
              </div>

              <div className="flex flex-col sm:flex-row items-start gap-4">
                <div className="w-full sm:w-36 h-auto sm:h-36 bg-transparent rounded-md flex items-center justify-center">
                  {/* QR code preview via public QR API */}
                  {(() => {
                    const addrObj = depositAddresses.find(a => a.coin_symbol === (selectedBuyCoin || buyCurrency)) || {} as any;
                    const w = wallets.find(x => x.id === selectedBuyWalletId) || wallets[0] || {};
                    const rawAddr = addrObj?.address || getWalletAddress(w) || '';
                    const addr = encodeURIComponent(rawAddr);
                    if (!addr) return <div className="text-xs text-muted-foreground p-2">No address</div>;
                    const qr = `https://api.qrserver.com/v1/create-qr-code/?size=200x200&data=${addr}`;
                    return <img src={qr} alt="QR" className="w-32 h-32 sm:w-32 sm:h-32 object-cover rounded-md" />;
                  })()}
                </div>
                <div className="flex-1">
                  <div className="text-sm text-muted-foreground mb-2">MoonPay purchase</div>
                  <p className="text-sm mb-3">When you click "Open MoonPay" we'll open MoonPay in a new tab and prefill the wallet address if supported. Complete the checkout there with a card. Estimated fees and limits are set by MoonPay.</p>
                  <div className="flex gap-2">
                    <Button onClick={() => {
                      // validate amount
                      if (!selectedBuyAmount || Number(selectedBuyAmount) < 200) {
                        toast.error('Please enter an amount of at least $200.');
                        return;
                      }
                      const addrObj = depositAddresses.find(a => a.coin_symbol === (selectedBuyCoin || buyCurrency)) || {} as any;
                      const w = wallets.find(x => x.id === selectedBuyWalletId) || wallets[0] || {};
                      const addr = addrObj?.address || getWalletAddress(w);
                      const currency = ((selectedBuyCoin || buyCurrency || w?.coin_symbol) || 'BTC').toUpperCase();
                      const url = constructMoonpayUrlWithAmount(currency, addr || undefined, Number(selectedBuyAmount));
                      window.open(url, '_blank');
                    }} className="bg-gradient-primary">Open MoonPay</Button>
                    <Button variant="outline" onClick={() => setShowBuyDialog(false)} className="sm:w-auto w-full">Close</Button>
                  </div>
                </div>
              </div>

              <div className="text-sm text-muted-foreground">
                <strong>Quick instructions</strong>
                <ol className="list-decimal list-inside mt-2">
                  <li>Select the wallet you want to receive the funds into.</li>
                  <li>Copy the deposit address or scan the QR code into MoonPay's receive/address field.</li>
                  <li>Complete the MoonPay checkout in the new tab. After settlement, funds will arrive in your selected wallet.</li>
                </ol>
                <p className="mt-2">Tip: Double-check the address matches the selected coin. If you don't have a saved deposit address, use the Wallets page to generate one or contact support.</p>
              </div>
            </div>
          </DialogContent>
        </Dialog>

        {/* Assets Grid */}
        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6 mb-8">
          {wallets.map((wallet) => (
            <Card key={wallet.id} className="glass rounded-2xl p-6 hover:shadow-lg transition-all duration-300 border border-border/50">
              <div className="flex items-center justify-between mb-4">
                <div>
                  <div className="text-sm text-muted-foreground">{wallet.coin_symbol}</div>
                  <div className="text-2xl font-bold bg-gradient-to-r from-primary to-accent bg-clip-text text-transparent">{wallet.coin_symbol}</div>
                </div>
                <div className="w-12 h-12 rounded-full bg-gradient-primary opacity-20"></div>
              </div>
              <div className="text-2xl font-bold mb-1 text-foreground">{parseFloat(wallet.balance).toFixed(8)}</div>
              <div className="text-muted-foreground text-sm">≈ ${(parseFloat(wallet.balance) * 30000).toFixed(2)}</div>
            </Card>
          ))}
        </div>

        {/* Quick Actions */}
        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
          {[
            { title: "Arbitrage Selling", desc: "Buy & Sell Direct", icon: <Users />, link: "/p2p" },
            { title: "Investments", desc: "Earn Passive Income", icon: <LineChartIcon />, link: "/investments" },
            { title: "Gift Cards", desc: "Sell for USDT", icon: <Gift />, link: "/gift-cards" },
            { title: "KYC Verification", desc: "Verify Identity", icon: <FileText />, link: "/kyc" },
            { title: "Withdraw", desc: "Withdraw Funds", icon: <ArrowUpRight />, link: "/withdraw" },
            { title: "Wallets", desc: "Manage Assets", icon: <Wallet />, link: "/wallets" }
          ].map((action, i) => (
            <Link key={i} to={action.link}>
              <Card className="glass rounded-2xl p-6 hover:shadow-lg transition-all duration-300 cursor-pointer group border border-border/50">
                <div className="w-12 h-12 rounded-xl bg-gradient-primary flex items-center justify-center mb-4 group-hover:scale-110 transition-transform text-primary-foreground">
                  {action.icon}
                </div>
                <h3 className="font-bold text-lg mb-1 text-foreground">{action.title}</h3>
                <p className="text-sm text-muted-foreground">{action.desc}</p>
              </Card>
            </Link>
          ))}
          {/* Buy quick action: open buy dialog */}
          <div onClick={() => openMoonpayOrDialog(wallets?.[0])} className="cursor-pointer">
            <Card className="glass rounded-2xl p-6 hover:shadow-lg transition-all duration-300 group border border-border/50">
              <div className="w-12 h-12 rounded-xl bg-gradient-primary flex items-center justify-center mb-4 group-hover:scale-110 transition-transform text-primary-foreground">
                <ArrowUpRight />
              </div>
              <h3 className="font-bold text-lg mb-1 text-foreground">Buy Crypto</h3>
              <p className="text-sm text-muted-foreground">Purchase with card via MoonPay</p>
            </Card>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Dashboard;
