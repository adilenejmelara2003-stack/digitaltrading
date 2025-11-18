import { useState, useEffect } from "react";
import { Navbar } from "@/components/Navbar";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { supabase } from "@/integrations/supabase/client";
import { TrendingUp, Copy, QrCode, ArrowRight, CheckCircle, Clock, XCircle, Wallet, DollarSign } from "lucide-react";
import { useAuth } from "@/contexts/AuthContext";
import { toast } from "sonner";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useNavigate } from "react-router-dom";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

const P2P = () => {
  const [offers, setOffers] = useState<any[]>([]);
  const [depositAddresses, setDepositAddresses] = useState<any[]>([]);
  const [userTrades, setUserTrades] = useState<any[]>([]);
  const [selectedOffer, setSelectedOffer] = useState<any>(null);
  const [tradeAmount, setTradeAmount] = useState('');
  const [openTradeDialog, setOpenTradeDialog] = useState(false);
  const [payDialogOpen, setPayDialogOpen] = useState(false);
  const [selectedTradeForPayment, setSelectedTradeForPayment] = useState<any>(null);
  const [isCreatingTrade, setIsCreatingTrade] = useState(false);
  const [useBalance, setUseBalance] = useState(false);
  const [userWallets, setUserWallets] = useState<any[]>([]);
  const getWalletBalance = (symbol?: string) => {
    if (!symbol) return 0;
    const w = userWallets.find(w => String(w.coin_symbol).toUpperCase() === String(symbol).toUpperCase());
    return w ? parseFloat(w.balance) : 0;
  };
  const { isAdmin, user } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    fetchOffers();
    fetchDepositAddresses();
    if (user) {
      fetchUserTrades();
      fetchUserWallets();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user]);

  const fetchUserWallets = async () => {
    if (!user) return;
    const { data } = await supabase.from('wallets').select('*').eq('user_id', user.id);
    if (data) setUserWallets(data);
  };

  const fetchOffers = async () => {
    try {
      const { data, error } = await supabase
        .from('p2p_offers')
        .select('*, payment_methods:payment_method_id(*)')
        .eq('status', 'active')
        .eq('offer_type', 'buy')
        .order('created_at', { ascending: false });

      if (error) {
        console.error('Error fetching offers:', error);
        toast.error(`Failed to fetch offers: ${error.message}`);
        setOffers([]);
      } else {
        if (data && data.length > 0) {
          // fetch profiles for created_by
          const userIds = [...new Set(data.map((o: any) => o.created_by))];
          const { data: profilesData } = await supabase.from('profiles').select('id, full_name').in('id', userIds);
          const profilesMap = new Map((profilesData || []).map((p: any) => [p.id, p]));
          const offersWithProfiles = data.map((offer: any) => ({ ...offer, profiles: profilesMap.get(offer.created_by) || { full_name: 'Admin' } }));
          setOffers(offersWithProfiles);
        } else {
          setOffers([]);
        }
      }
    } catch (err: any) {
      console.error('Unexpected error:', err);
      toast.error(`Unexpected error: ${err.message}`);
      setOffers([]);
    }
  };

  const fetchDepositAddresses = async () => {
    const { data } = await supabase.from('deposit_addresses').select('*').eq('is_active', true);
    if (data) setDepositAddresses(data);
  };

  const copyAddress = (address: string) => {
    try {
      navigator.clipboard.writeText(address);
      toast.success('Address copied to clipboard!');
    } catch (e) {
      console.warn('Clipboard write failed', e);
    }
  };

  const openTrade = (offer: any) => {
    if (!user) {
      toast.error('Please login to create a trade');
      navigate('/login');
      return;
    }
    setSelectedOffer(offer);
    setTradeAmount('');
    setOpenTradeDialog(true);
  };

  const fetchUserTrades = async () => {
    if (!user) return;
    try {
      const cutoff = new Date(Date.now() - 30 * 60 * 1000).toISOString();
      await supabase.from('p2p_trades').update({ status: 'cancelled' }).lt('created_at', cutoff).eq('seller_id', user.id).eq('status', 'pending');
    } catch (e) {
      console.warn('Failed to expire old trades:', e);
    }

    const { data, error } = await supabase
      .from('p2p_trades')
      .select(`
        *,
        offer:p2p_offers!p2p_trades_offer_id_fkey (
          coin_symbol,
          price_per_coin,
          payment_methods:payment_method_id(name, code)
        )
      `)
      .eq('seller_id', user.id)
      .order('created_at', { ascending: false });

    if (error) {
      console.error('Error fetching trades:', error);
      setUserTrades([]);
    } else {
      const now = new Date();
      const validTrades = (data || []).filter((trade: any) => {
        if (['paid', 'completed', 'cancelled'].includes(trade.status)) return true;
        const tradeDate = new Date(trade.created_at);
        const minutesDiff = (now.getTime() - tradeDate.getTime()) / (1000 * 60);
        return minutesDiff < 30;
      });
      setUserTrades(validTrades);
    }
  };

  const cancelTrade = async (tradeId: string) => {
    if (!tradeId) return;
    try {
      toast('Cancelling trade...');
      const payload = { status: 'cancelled', cancelled_at: new Date().toISOString() };
      const { data, error } = await supabase.from('p2p_trades').update(payload).eq('id', tradeId).select().single();
      if (error) {
        console.error('Failed to cancel trade:', error);
        // Retry without cancelled_at if column not present in schema
        if (/cancelled_at/i.test(String(error.message || error.details || ''))) {
          try {
            const { data: d2, error: e2 } = await supabase.from('p2p_trades').update({ status: 'cancelled' }).eq('id', tradeId).select().single();
            if (e2) {
              console.error('Retry without cancelled_at failed:', e2);
              toast.error(`Failed to cancel trade: ${e2.message}`);
              return { success: false, error: e2 };
            }
            toast.success('Trade cancelled');
            await fetchUserTrades();
            return { success: true, data: d2 };
          } catch (retryErr: any) {
            console.error('Unexpected retry error cancelling trade:', retryErr);
            toast.error(`Failed to cancel trade: ${retryErr?.message || String(retryErr)}`);
            return { success: false, error: retryErr };
          }
        }
        toast.error(`Failed to cancel trade: ${error.message}`);
        return { success: false, error };
      }
      toast.success('Trade cancelled');
      await fetchUserTrades();
      return { success: true, data };
    } catch (err: any) {
      console.error('Unexpected error cancelling trade:', err);
      toast.error(`Failed to cancel trade: ${err?.message || String(err)}`);
      return { success: false, error: err };
    }
  };

  const markTradeAsPaid = async (tradeId: string, paymentAddress?: string) => {
    const updatePayload: any = { status: 'paid', payment_confirmed_at: new Date().toISOString() };
    if (paymentAddress) updatePayload.payment_address = paymentAddress;
    try {
      const { data, error } = await supabase.from('p2p_trades').update(updatePayload).eq('id', tradeId).select().single();
      if (error) {
        console.error('Error marking trade as paid:', error);
        // If PostgREST complains about unknown column (schema mismatch), retry without payment_address
        if (paymentAddress && /payment_address/i.test(String(error.message || error.details || ''))) {
          try {
            const { data: d2, error: e2 } = await supabase.from('p2p_trades').update({ status: 'paid', payment_confirmed_at: new Date().toISOString() }).eq('id', tradeId).select().single();
            if (e2) {
              console.error('Retry without payment_address failed:', e2);
              toast.error(`Failed to mark trade as paid: ${e2.message}`);
              return { success: false, error: e2 };
            }
            toast.success('Trade marked as paid! (without recording payment address)');
            await fetchUserTrades();
            return { success: true, data: d2 };
          } catch (retryErr: any) {
            console.error('Unexpected retry error marking trade as paid:', retryErr);
            toast.error(`Failed to mark trade as paid: ${retryErr?.message || String(retryErr)}`);
            return { success: false, error: retryErr };
          }
        }
        toast.error(`Failed to mark trade as paid: ${error.message}`);
        return { success: false, error };
      }
      toast.success('Trade marked as paid! Waiting for admin approval.');
      await fetchUserTrades();
      return { success: true, data };
    } catch (err: any) {
      console.error('Unexpected error marking trade as paid:', err);
      toast.error(`Failed to mark trade as paid: ${err?.message || String(err)}`);
      return { success: false, error: err };
    }
  };

  const createTrade = async () => {
    if (!user || !selectedOffer || isCreatingTrade) return;
    const amount = parseFloat(tradeAmount);
    if (!amount || amount < parseFloat(selectedOffer.min_amount) || amount > parseFloat(selectedOffer.max_amount)) {
      toast.error(`Amount must be between ${selectedOffer.min_amount} and ${selectedOffer.max_amount} ${selectedOffer.coin_symbol}`);
      return;
    }

    setIsCreatingTrade(true);
    const totalPrice = amount * parseFloat(selectedOffer.price_per_coin);

    const { data, error } = await supabase.from('p2p_trades').insert([{ offer_id: selectedOffer.id, buyer_id: selectedOffer.created_by, seller_id: user.id, amount, total_price: totalPrice, status: 'pending' }]).select().single();

    setIsCreatingTrade(false);

    if (error) {
      console.error('Error creating trade:', error);
      toast.error(`Failed to create trade: ${error.message}`);
      return;
    }

    if (data && useBalance) {
      const coin = selectedOffer?.coin_symbol || 'USDT';
      // For USD-pegged coins like USDT, compare to totalPrice (USD). For native coins (BTC/ETH), compare coin amount.
      const balance = getWalletBalance(coin);
      const required = coin === 'USDT' ? totalPrice : amount;
      if (balance < required) {
        toast.error(`Insufficient ${coin} balance to pay from your account.`);
      } else {
        await markTradeAsPaid(data.id, `${coin}_BALANCE`);
        toast.success(`Trade created and marked as paid using your ${coin} balance.`);
      }
      setUseBalance(false);
      setOpenTradeDialog(false);
    } else if (data) {
      // ensure deposit addresses up-to-date before opening
      try {
        await fetchDepositAddresses();
      } catch (err) {
        console.warn('Failed to refresh deposit addresses before opening Pay dialog', err);
      }
      setSelectedTradeForPayment({ ...data, offer: selectedOffer });
      setPayDialogOpen(true);
      setOpenTradeDialog(false);
      toast.success('Trade created. Please send crypto to the deposit address shown and then confirm payment.');
    }

    setTradeAmount('');
    fetchUserTrades();
  };

  const getDepositAddress = (coinSymbol: string) => {
    if (!coinSymbol) return undefined;
    const norm = (s: string) => String(s).trim().toUpperCase();
    const requested = norm(coinSymbol);
    // 1) exact match
    let found = depositAddresses.find(addr => addr.coin_symbol && norm(addr.coin_symbol) === requested);
    if (found) return found;
    // 2) match when deposit entry contains network suffix, e.g. USDT-TRC20 or USDT/ERC20
    found = depositAddresses.find(addr => addr.coin_symbol && norm(addr.coin_symbol).startsWith(requested));
    if (found) return found;
    // 3) reverse: requested may contain suffix, try startsWith
    found = depositAddresses.find(addr => addr.coin_symbol && requested.startsWith(norm(addr.coin_symbol)));
    if (found) return found;
    // 4) fallback: includes
    found = depositAddresses.find(addr => addr.coin_symbol && norm(addr.coin_symbol).includes(requested));
    return found;
  };

  const buyOffers = offers.filter(o => o.offer_type === 'buy');

  return (
    <div className="min-h-screen dark bg-background">
      <Navbar />
      <div className="container mx-auto px-4 pt-24 pb-12">
        <div className="flex items-center justify-between mb-8">
          <div>
            <h1 className="text-4xl font-bold text-foreground">Arbitrage Marketplace</h1>
            <p className="text-muted-foreground">Buy crypto from other exchanges and sell here at competitive rates!</p>
          </div>
          {isAdmin && (
            <Button className="bg-gradient-primary hover:opacity-90" onClick={() => (window.location.href = '/admin/p2p')}>Manage Offers</Button>
          )}
        </div>

        <Card className="glass p-6 mb-8 border border-primary/30 bg-gradient-to-r from-primary/10 to-transparent">
          <div className="flex items-start gap-4">
            <div className="w-12 h-12 rounded-full bg-gradient-primary flex items-center justify-center flex-shrink-0">
              <TrendingUp className="w-6 h-6 text-primary-foreground" />
            </div>
            <div className="flex-1">
              <h3 className="text-lg font-bold text-foreground mb-2">Premium Arbitrage Opportunity</h3>
              <p className="text-muted-foreground">Purchase BTC, ETH, or Solana from any exchange and sell here instantly at competitive rates. Complete the transaction by sending crypto to our secure deposit address.</p>
            </div>
          </div>
        </Card>

        <Tabs defaultValue="offers" className="mb-8">
          <TabsList className="glass border border-border/50">
            <TabsTrigger value="offers">Available Offers</TabsTrigger>
            <TabsTrigger value="my-trades">My Trades ({userTrades.length})</TabsTrigger>
          </TabsList>

          <TabsContent value="offers" className="mt-6">
            {buyOffers.length === 0 ? (
              <Card className="glass p-12 border border-border/50">
                <div className="text-center text-muted-foreground">
                  <TrendingUp className="w-12 h-12 mx-auto mb-4 opacity-50" />
                  <p className="text-lg">No arbitrage opportunities available at the moment</p>
                  <p className="text-sm mt-2">Check back later for new trading opportunities</p>
                </div>
              </Card>
            ) : (
              <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
                {buyOffers.map((offer) => {
                  const depositAddr = getDepositAddress(offer.coin_symbol);
                  const rate = Number(offer.price_per_coin || 0);
                  return (
                    <Card key={offer.id} className="glass p-6 hover:shadow-lg transition-all border border-border/50 group overflow-hidden relative">
                      <div className="absolute top-0 right-0 w-32 h-32 bg-gradient-primary opacity-5 rounded-full blur-3xl"></div>
                      <div className="relative z-10">
                        <div className="flex items-center justify-between mb-6">
                          <div className="flex items-center gap-3">
                            <div className="w-16 h-16 rounded-2xl bg-gradient-primary flex items-center justify-center text-3xl font-bold text-primary-foreground shadow-lg">{offer.coin_symbol?.charAt(0)}</div>
                            <div>
                              <h3 className="text-2xl font-bold text-foreground">{offer.coin_symbol}</h3>
                              <Badge variant="outline" className="border-primary text-primary mt-1"><ArrowRight className="mr-1 w-3 h-3" /> Instant Trade</Badge>
                            </div>
                          </div>
                        </div>

                        <Card className="p-4 mb-4 bg-gradient-to-br from-primary/10 to-transparent border border-primary/20">
                          <div className="flex items-center justify-between">
                            <div>
                              <div className="text-xs text-muted-foreground mb-1">Current Rate</div>
                              <div className="text-2xl font-bold text-foreground">{'$' + rate.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</div>
                            </div>
                            <div className="text-right">
                              <div className="text-xs text-muted-foreground mb-1">Per {offer.coin_symbol}</div>
                              <div className="text-lg font-semibold text-success">Best Rate</div>
                            </div>
                          </div>
                        </Card>

                        <div className="space-y-3 mb-6">
                          <div className="flex justify-between items-center p-3 bg-secondary/30 rounded-lg">
                            <span className="text-muted-foreground">Minimum</span>
                            <span className="font-semibold text-foreground">{Number(offer.min_amount).toFixed(4)} {offer.coin_symbol}</span>
                          </div>
                          <div className="flex justify-between items-center p-3 bg-secondary/30 rounded-lg">
                            <span className="text-muted-foreground">Maximum</span>
                            <span className="font-semibold text-foreground">{Number(offer.max_amount).toFixed(4)} {offer.coin_symbol}</span>
                          </div>
                          <div className="flex justify-between items-center p-3 bg-secondary/30 rounded-lg">
                            <span className="text-muted-foreground">Payment Method</span>
                            <span className="font-semibold text-foreground">{offer.payment_methods?.name || 'On-chain'}</span>
                          </div>
                        </div>

                        <Card className="p-4 mb-4 bg-success/10 border border-success/20">
                          <div className="flex items-center gap-2 mb-2"><DollarSign className="w-4 h-4 text-success" /><span className="text-sm font-semibold text-success">What You'll Receive</span></div>
                          <div className="text-sm text-muted-foreground">Sell <span className="font-bold text-foreground">{Number(offer.min_amount).toFixed(2)} {offer.coin_symbol}</span> and get <span className="font-bold text-success">{'$' + (Number(offer.min_amount) * rate).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</span></div>
                        </Card>

                        {depositAddr && (
                          <div className="mb-6 p-4 bg-secondary/50 rounded-lg border border-border/50">
                            <div className="flex items-center justify-between mb-3">
                              <Label className="text-sm font-semibold text-foreground flex items-center gap-2"><QrCode className="w-4 h-4 text-primary" /> Deposit Address ({offer.coin_symbol})</Label>
                            </div>
                            <div className="font-mono text-xs break-all text-foreground mb-3 p-2 bg-background rounded border border-border/50">{depositAddr.address}</div>
                            {depositAddr.network && (<div className="text-xs text-muted-foreground mt-1">Network: <span className="font-semibold text-foreground">{depositAddr.network}</span></div>)}
                            <Button variant="outline" size="sm" className="w-full border-border hover:bg-secondary" onClick={() => copyAddress(depositAddr.address)}><Copy className="mr-2 w-4 h-4" />Copy Address</Button>
                            {/* QR intentionally not shown on offer card to avoid duplication — QR is shown after starting a trade */}
                          </div>
                        )}

                        {offer.terms && (<div className="mb-6 p-3 bg-yellow-500/10 border border-yellow-500/20 rounded-lg"><div className="text-xs text-muted-foreground mb-1">Terms:</div><div className="text-xs text-foreground">{offer.terms}</div></div>)}

                        <Button type="button" className="w-full bg-gradient-primary hover:opacity-90 text-white shadow-lg" onClick={(e) => { e.stopPropagation(); openTrade(offer); }}>Start Trade <ArrowRight className="ml-2 w-4 h-4" /></Button>

                      </div>
                    </Card>
                  );
                })}
              </div>
            )}
          </TabsContent>

          <TabsContent value="my-trades" className="mt-6">
            {userTrades.length === 0 ? (
              <Card className="glass p-12 border border-border/50"><div className="text-center text-muted-foreground"><Clock className="w-12 h-12 mx-auto mb-4 opacity-50" /><p className="text-lg">You have no trades yet</p><p className="text-sm mt-2">Open a trade from the Available Offers tab</p></div></Card>
            ) : (
              <div className="space-y-4">
                {userTrades.map((trade) => {
                  const depositAddr = getDepositAddress(trade.offer?.coin_symbol || '');
                  const usdtAddr = getDepositAddress('USDT');
                  const getStatusIcon = () => {
                    switch (trade.status) {
                      case 'completed': return <CheckCircle className="w-4 h-4 text-success" />;
                      case 'cancelled': return <XCircle className="w-4 h-4 text-destructive" />;
                      default: return <Clock className="w-4 h-4 text-warning" />;
                    }
                  };

                  return (
                    <Card key={trade.id} className="glass p-6 border border-border/50">
                      <div className="flex items-start justify-between mb-4">
                        <div>
                          <div className="flex items-center gap-2 mb-2"><h3 className="text-xl font-bold text-foreground">Sell {trade.offer?.coin_symbol}</h3><Badge variant="outline" className="flex items-center gap-1">{getStatusIcon()}{trade.status}</Badge></div>
                          <div className="text-sm text-muted-foreground">Created: {new Date(trade.created_at).toLocaleString()}</div>
                        </div>
                      </div>

                      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-4">
                        <div><div className="text-muted-foreground text-sm">Amount</div><div className="font-semibold text-foreground">{Number(trade.amount).toFixed(4)} {trade.offer?.coin_symbol}</div></div>
                        <div><div className="text-muted-foreground text-sm">Total Price</div><div className="font-semibold text-foreground">{'$' + Number(trade.total_price).toFixed(2)}</div></div>
                        <div><div className="text-muted-foreground text-sm">Price per coin</div><div className="font-semibold text-foreground">{'$' + Number(trade.offer?.price_per_coin || 0).toFixed(2)}</div></div>
                        <div><div className="text-muted-foreground text-sm">Payment Method</div><div className="font-semibold text-foreground">{trade.offer?.payment_methods?.name || 'USDT'}</div></div>
                      </div>

                      {trade.status === 'pending' && depositAddr && (
                        <Card className="p-4 mb-4 bg-yellow-500/10 border border-yellow-500/20">
                          <div className="flex items-center justify-between mb-3"><div className="font-semibold text-foreground flex items-center gap-2"><Clock className="w-4 h-4 text-warning" />Action Required: Send Crypto</div><Badge variant="outline" className="border-warning text-warning">{(() => {const now = new Date();const tradeDate = new Date(trade.created_at);const minutesDiff = Math.floor((now.getTime() - tradeDate.getTime()) / (1000 * 60));const remaining = 30 - minutesDiff;return remaining > 0 ? `${remaining} min left` : 'Expired';})()}</Badge></div>
                          <div className="text-sm text-muted-foreground mb-3">Send exactly <span className="font-bold text-foreground">{Number(trade.amount).toFixed(4)} {trade.offer?.coin_symbol}</span> to:</div>
                          <div className="font-mono text-xs break-all bg-background p-3 rounded border border-border/50 mb-3">{depositAddr.address}</div>
                          <div className="flex gap-2">
                            <Button variant="outline" size="sm" onClick={() => copyAddress(depositAddr.address)} className="flex-1"><Copy className="mr-2 w-4 h-4" />Copy Address</Button>
                            <Button size="sm" className="bg-gradient-primary hover:opacity-90 text-white flex-1" onClick={async () => { try { await fetchDepositAddresses(); } catch (err) { console.warn('Failed to refresh deposit addresses before opening Pay dialog', err); } setSelectedTradeForPayment(trade); setPayDialogOpen(true); }}><Wallet className="mr-2 w-4 h-4" />Mark as Paid</Button>
                            <Button variant="outline" size="sm" className="flex-1" onClick={() => cancelTrade(trade.id)}>Cancel Trade</Button>
                          </div>
                          {depositAddr.qr_code_url && (<div className="mt-3 text-center"><img src={depositAddr.qr_code_url} alt={trade.offer?.coin_symbol + ' QR'} className="w-32 h-32 md:w-48 md:h-48 mx-auto rounded-lg border border-border/50" /></div>)}
                        </Card>
                      )}

                            {trade.status === 'paid' && (
                              <Card className="p-4 mb-4 bg-blue-500/10 border border-blue-500/20">
                                <div className="flex items-center gap-2 mb-3"><Clock className="w-4 h-4 text-blue-500" /><div className="font-semibold text-foreground">Payment Submitted - Awaiting Approval</div></div>
                                <div className="text-sm text-muted-foreground mb-3">Your payment has been submitted. Admin will verify and complete the trade soon.</div>
                                <div className="font-semibold text-success mb-2">{trade.offer?.coin_symbol} Payment Address (Reference)</div>
                                <div className="font-mono text-xs break-all bg-background p-2 rounded border border-border/50 mb-2">{trade.payment_address || depositAddr.address}</div>
                                <Button variant="outline" size="sm" onClick={() => copyAddress(trade.payment_address || depositAddr.address)}><Copy className="mr-2 w-4 h-4" />Copy Address</Button>
                                {depositAddr?.qr_code_url && (<div className="mt-3 text-center"><img src={depositAddr.qr_code_url} alt={`${trade.offer?.coin_symbol} QR`} className="w-32 h-32 md:w-48 md:h-48 mx-auto rounded-lg border border-border/50" /></div>)}
                              </Card>
                            )}

                      {trade.status === 'completed' && (<Card className="p-4 bg-green-500/10 border border-green-500/20"><div className="flex items-center gap-2 text-success"><CheckCircle className="w-5 h-5" /><span className="font-semibold">Trade completed successfully!</span></div></Card>)}

                    </Card>
                  );
                })}
              </div>
            )}
          </TabsContent>
        </Tabs>

      </div>

      {/* Open Trade Dialog */}
      <Dialog open={openTradeDialog} onOpenChange={setOpenTradeDialog}>
        <DialogContent className="max-w-4xl w-full max-h-[80vh] overflow-auto">
          <DialogHeader>
            <DialogTitle className="text-foreground">Open Trade - Sell {selectedOffer?.coin_symbol}</DialogTitle>
          </DialogHeader>

          {selectedOffer && (
            <div className="space-y-6">
              <Card className="p-4 bg-secondary/50 border border-border/50">
                <div className="grid grid-cols-2 gap-4 text-sm">
                  <div>
                    <div className="text-muted-foreground">Coin</div>
                    <div className="font-bold text-lg text-foreground">{selectedOffer.coin_symbol}</div>
                  </div>
                  <div>
                    <div className="text-muted-foreground">Price per coin</div>
                    <div className="font-bold text-lg text-foreground">{'$' + parseFloat(selectedOffer.price_per_coin).toFixed(2)}</div>
                  </div>
                  <div>
                    <div className="text-muted-foreground">Min Amount</div>
                    <div className="font-semibold text-foreground">{parseFloat(selectedOffer.min_amount).toFixed(4)}</div>
                  </div>
                  <div>
                    <div className="text-muted-foreground">Max Amount</div>
                    <div className="font-semibold text-foreground">{parseFloat(selectedOffer.max_amount).toFixed(4)}</div>
                  </div>
                </div>
              </Card>

              {getDepositAddress(selectedOffer.coin_symbol) && (
                <Card className="p-4 bg-yellow-500/10 border border-yellow-500/20">
                  <div className="flex items-center gap-2 mb-3"><QrCode className="w-5 h-5 text-yellow-500" /><div className="font-semibold text-foreground">Send {selectedOffer.coin_symbol} To:</div></div>
                  <div className="font-mono text-sm break-all bg-background p-3 rounded border border-border/50 mb-3">{getDepositAddress(selectedOffer.coin_symbol)!.address}</div>
                  <div className="flex gap-2">
                    <Button variant="outline" size="sm" onClick={() => copyAddress(getDepositAddress(selectedOffer.coin_symbol)!.address)} className="flex-1"><Copy className="mr-2 w-4 h-4" />Copy {selectedOffer.coin_symbol} Address</Button>
                    {/* QR intentionally not shown here to avoid duplication; shown in the Important card below */}
                  </div>
                </Card>
              )}

              <div>
                <Label className="text-foreground mb-2 block">Amount to Sell ({selectedOffer.coin_symbol})</Label>
                <Input type="number" value={tradeAmount} onChange={(e) => setTradeAmount(e.target.value)} placeholder={`Enter amount between ${selectedOffer.min_amount} - ${selectedOffer.max_amount}`} min={selectedOffer.min_amount} max={selectedOffer.max_amount} step="0.0001" />
                {tradeAmount && (<div className="mt-2 text-sm text-muted-foreground">You will receive: <span className="font-bold text-foreground">{'$' + (parseFloat(tradeAmount) * parseFloat(selectedOffer.price_per_coin)).toFixed(2)}</span></div>)}
              </div>

              {getDepositAddress(selectedOffer.coin_symbol) && (
                <Card className="p-4 bg-yellow-500/10 border border-yellow-500/20">
                  <div className="flex items-start gap-3"><div className="w-8 h-8 rounded-full bg-yellow-500/20 flex items-center justify-center flex-shrink-0"><QrCode className="w-4 h-4 text-yellow-500" /></div>
                  <div className="flex-1">
                    <div className="font-semibold text-foreground mb-2">⚠️ Important: Send to Deposit Address</div>
                    <div className="text-sm text-muted-foreground mb-2">After creating this trade, send exactly <span className="font-semibold text-foreground">{tradeAmount || '0.0000'} {selectedOffer.coin_symbol}</span> to:</div>
                    <div className="font-mono text-xs break-all bg-background p-2 rounded border border-border/50 mb-2">{getDepositAddress(selectedOffer.coin_symbol)?.address}</div>
                    <Button variant="outline" size="sm" onClick={() => copyAddress(getDepositAddress(selectedOffer.coin_symbol)!.address)}><Copy className="mr-2 w-4 h-4" />Copy Address</Button>
                    {getDepositAddress(selectedOffer.coin_symbol)!.qr_code_url && (<div className="mt-3 text-center"><img src={getDepositAddress(selectedOffer.coin_symbol)!.qr_code_url} alt={selectedOffer.coin_symbol + ' QR'} className="w-32 h-32 md:w-48 md:h-48 lg:w-64 lg:h-64 mx-auto rounded-lg border border-border/50" /></div>)}
                  </div></div>
                </Card>
              )}

              <Card className="p-4 bg-primary/5 border border-primary/10">
                <div className="text-sm font-semibold text-foreground mb-2">Payment Options</div>
                <div className="flex gap-2 mb-3">
                  <Button variant={useBalance ? undefined : 'outline'} onClick={() => setUseBalance(true)} className={useBalance ? 'bg-gradient-primary text-white' : ''}>Pay from my balance</Button>
                  <Button variant={!useBalance ? undefined : 'outline'} onClick={() => setUseBalance(false)} className={!useBalance ? 'bg-gradient-primary text-white' : ''}>I'll pay externally (copy address)</Button>
                </div>
                {useBalance ? (
                  <div className="text-sm text-muted-foreground">If you choose this, we'll attempt to use your platform balance to pay instantly and mark the trade as paid.
                    <div className="mt-2 text-sm">Your {selectedOffer?.coin_symbol || 'coin'} balance: <span className={'font-semibold'}>{getWalletBalance(selectedOffer?.coin_symbol).toFixed(6)} {selectedOffer?.coin_symbol}</span></div>
                  </div>
                ) : (
                  getDepositAddress(selectedOffer.coin_symbol) ? (
                    <div>
                      <div className="text-sm text-muted-foreground mb-2">Payment Address ({selectedOffer.coin_symbol})</div>
                      <div className="font-mono text-xs break-all bg-background p-2 rounded border border-border/50 mb-2">{getDepositAddress(selectedOffer.coin_symbol)!.address}</div>
                      <div className="flex items-center gap-3">
                        <Button variant="outline" size="sm" onClick={() => copyAddress(getDepositAddress(selectedOffer.coin_symbol)!.address)}>Copy {selectedOffer.coin_symbol} Address</Button>
                        {getDepositAddress(selectedOffer.coin_symbol)!.qr_code_url && (<img src={getDepositAddress(selectedOffer.coin_symbol)!.qr_code_url} alt={selectedOffer.coin_symbol + ' QR'} className="w-20 h-20 md:w-32 md:h-32 rounded border border-border/50" />)}
                      </div>
                    </div>
                  ) : (
                    <div className="text-sm text-muted-foreground">No deposit address configured for {selectedOffer?.coin_symbol}. Please contact admin.</div>
                  )
                )}
              </Card>

              <div className="bg-secondary/50 p-4 rounded-lg border border-border/50">
                <div className="text-sm font-semibold text-foreground mb-2">Trade Process:</div>
                <ol className="text-sm text-muted-foreground space-y-1 list-decimal list-inside">
                  <li>Enter the amount you want to sell</li>
                  <li>Create the trade</li>
                  <li>Send the crypto to the deposit address shown above</li>
                  <li>Wait for admin confirmation</li>
                  <li>Receive payment via {selectedOffer.payment_methods?.name || 'USDT'}</li>
                </ol>
              </div>

              <div className="flex gap-3">
                <Button variant="outline" className="flex-1 border-border hover:bg-secondary" onClick={() => setOpenTradeDialog(false)}>Cancel</Button>
                <Button className="flex-1 bg-gradient-primary hover:opacity-90 text-white" onClick={createTrade} disabled={isCreatingTrade || !tradeAmount || parseFloat(tradeAmount) < parseFloat(selectedOffer.min_amount) || parseFloat(tradeAmount) > parseFloat(selectedOffer.max_amount)}>{isCreatingTrade ? 'Creating...' : 'Create Trade'} <ArrowRight className="ml-2 w-4 h-4" /></Button>
              </div>

            </div>
          )}
        </DialogContent>
      </Dialog>

      {/* Pay Dialog */}
      <Dialog open={payDialogOpen} onOpenChange={setPayDialogOpen}>
        <DialogContent className="max-w-4xl w-full max-h-[80vh] overflow-auto">
          <DialogHeader>
            <DialogTitle className="text-foreground">Mark Trade as Paid</DialogTitle>
          </DialogHeader>

          {selectedTradeForPayment && (
            <div className="space-y-6">
              <Card className="p-4 bg-secondary/50 border border-border/50">
                <div className="grid grid-cols-2 gap-4 text-sm">
                  <div><div className="text-muted-foreground">Trade ID</div><div className="font-bold text-foreground">{selectedTradeForPayment.id?.substring(0, 8)}...</div></div>
                  <div><div className="text-muted-foreground">Amount</div><div className="font-bold text-foreground">{Number(selectedTradeForPayment.amount).toFixed(4)} {selectedTradeForPayment.offer?.coin_symbol}</div></div>
                  <div><div className="text-muted-foreground">Total Price</div><div className="font-bold text-lg text-foreground">{'$' + Number(selectedTradeForPayment.total_price).toFixed(2)}</div></div>
                  <div><div className="text-muted-foreground">Payment Method</div><div className="font-semibold text-foreground">{selectedTradeForPayment.offer?.payment_methods?.name || 'USDT'}</div></div>
                </div>
              </Card>

              {getDepositAddress(selectedTradeForPayment.offer?.coin_symbol) ? (
                <Card className="p-4 bg-primary/10 border border-primary/20">
                  <div className="flex items-center gap-2 mb-3"><Wallet className="w-5 h-5 text-primary" /><div className="font-semibold text-foreground">Send {selectedTradeForPayment.offer?.coin_symbol} Payment To:</div></div>
                  <div className="font-mono text-sm break-all bg-background p-3 rounded border border-border/50 mb-3">{getDepositAddress(selectedTradeForPayment.offer?.coin_symbol)!.address}</div>
                    <Button variant="outline" size="sm" onClick={() => copyAddress(getDepositAddress(selectedTradeForPayment.offer?.coin_symbol)!.address)} className="w-full"><Copy className="mr-2 w-4 h-4" />Copy Address</Button>
                    {getDepositAddress(selectedTradeForPayment.offer?.coin_symbol)!.qr_code_url ? (<div className="mt-4 text-center"><img src={getDepositAddress(selectedTradeForPayment.offer?.coin_symbol)!.qr_code_url} alt={`${selectedTradeForPayment.offer?.coin_symbol} QR`} className="w-48 h-48 md:w-64 md:h-64 lg:w-80 lg:h-80 mx-auto rounded-lg border border-border/50" /></div>) : (<div className="mt-3 text-sm text-muted-foreground">No QR code configured for this deposit address.</div>)}
                </Card>
              ) : (
                <Card className="p-4 bg-primary/10 border border-primary/20"><div className="text-sm text-muted-foreground">No deposit address configured for {selectedTradeForPayment.offer?.coin_symbol}. Please contact admin.</div></Card>
              )}

              <Card className="p-4 bg-yellow-500/10 border border-yellow-500/20">
                <div className="text-sm font-semibold text-foreground mb-2">⚠️ Important Instructions:</div>
                <ol className="text-sm text-muted-foreground space-y-2 list-decimal list-inside">
                  <li>Send exactly <span className="font-bold text-foreground">{selectedTradeForPayment.offer?.coin_symbol === 'USDT' ? ('$' + Number(selectedTradeForPayment.total_price).toFixed(2) + ' USDT') : (Number(selectedTradeForPayment.amount).toFixed(6) + ' ' + selectedTradeForPayment.offer?.coin_symbol)}</span> to the address above</li>
                  <li>Wait for transaction confirmation</li>
                  <li>Click "Confirm Payment" below to mark as paid</li>
                  <li>Admin will verify and complete the trade</li>
                </ol>
              </Card>

              <div className="flex gap-3">
                <Button variant="outline" className="flex-1 border-border hover:bg-secondary" onClick={() => setPayDialogOpen(false)}>Cancel</Button>
                <Button className="flex-1 bg-gradient-primary hover:opacity-90 text-white" onClick={async () => {
                  const cryptoAddress = getDepositAddress(selectedTradeForPayment.offer?.coin_symbol)?.address;
                  const recordedAddress = cryptoAddress || selectedTradeForPayment.payment_address || '';
                  const res = await markTradeAsPaid(selectedTradeForPayment.id, recordedAddress);
                  if (res?.success) {
                    setPayDialogOpen(false);
                  } else {
                    // leave dialog open so user can retry and show error is already toasted in markTradeAsPaid
                    console.warn('markTradeAsPaid failed', res?.error);
                  }
                }}><CheckCircle className="mr-2 w-4 h-4" />Confirm Payment</Button>
              </div>

            </div>
          )}
        </DialogContent>
      </Dialog>

    </div>
  );
};

export default P2P;
