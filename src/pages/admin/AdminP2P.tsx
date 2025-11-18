import { useEffect, useState } from "react";
import { Navbar } from "@/components/Navbar";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Plus } from "lucide-react";
import { useAuth } from "@/contexts/AuthContext";

const AdminP2P = () => {
  const [offers, setOffers] = useState<any[]>([]);
  const [trades, setTrades] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [paymentMethods, setPaymentMethods] = useState<any[]>([]);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingOffer, setEditingOffer] = useState<any | null>(null);
  const { user } = useAuth();
  const [newOffer, setNewOffer] = useState({
    coin_symbol: '',
    offer_type: 'buy', // Admin can only create BUY orders
    price_per_coin: '',
    min_amount: '',
    max_amount: '',
    payment_method_id: '',
    terms: ''
  });

  useEffect(() => {
    fetchData();
    fetchPaymentMethods();
  }, []);

  const fetchData = async () => {
    setLoading(true);
    try {
      // Fetch offers with payment methods (created_by references auth.users, so we fetch profiles separately)
      const [offersRes, tradesRes] = await Promise.all([
        supabase.from('p2p_offers')
          .select('*, payment_methods:payment_method_id(id, name, code)')
          .order('created_at', { ascending: false }),
        supabase.from('p2p_trades')
          .select(`
            *,
            offer:p2p_offers!p2p_trades_offer_id_fkey (
              coin_symbol,
              price_per_coin
            )
          `)
          .order('created_at', { ascending: false })
      ]);

      if (offersRes.error) {
        console.error('Error fetching offers:', offersRes.error);
        console.error('Error details:', JSON.stringify(offersRes.error, null, 2));
        toast.error(`Failed to fetch offers: ${offersRes.error.message}`);
        setOffers([]);
      } else {
        console.log('Fetched offers:', offersRes.data);
        
        // Fetch profiles separately for created_by user IDs
        if (offersRes.data && offersRes.data.length > 0) {
          const userIds = [...new Set(offersRes.data.map((o: any) => o.created_by))];
          const { data: profilesData } = await supabase
            .from('profiles')
            .select('id, full_name')
            .in('id', userIds);
          
          // Map profiles to offers
          const profilesMap = new Map((profilesData || []).map((p: any) => [p.id, p]));
          const offersWithProfiles = offersRes.data.map((offer: any) => ({
            ...offer,
            profiles: profilesMap.get(offer.created_by) || { full_name: 'Unknown' }
          }));
          
          setOffers(offersWithProfiles);
        } else {
          setOffers([]);
        }
      }

      if (tradesRes.error) {
        console.error('Error fetching trades:', tradesRes.error);
        toast.error("Failed to fetch trades");
        setTrades([]);
      } else {
        // Fetch profiles for buyer and seller
        if (tradesRes.data && tradesRes.data.length > 0) {
          const userIds = [...new Set([
            ...tradesRes.data.map((t: any) => t.buyer_id),
            ...tradesRes.data.map((t: any) => t.seller_id)
          ])];
          const { data: profilesData } = await supabase
            .from('profiles')
            .select('id, full_name')
            .in('id', userIds);
          
          const profilesMap = new Map((profilesData || []).map((p: any) => [p.id, p]));
          const tradesWithProfiles = tradesRes.data.map((trade: any) => ({
            ...trade,
            buyer: profilesMap.get(trade.buyer_id) || { full_name: 'Unknown' },
            seller: profilesMap.get(trade.seller_id) || { full_name: 'Unknown' }
          }));
          
          setTrades(tradesWithProfiles);
        } else {
          setTrades([]);
        }
      }
    } catch (error: any) {
      console.error('Unexpected error:', error);
      toast.error(`Unexpected error: ${error.message}`);
      setOffers([]);
      setTrades([]);
    } finally {
      setLoading(false);
    }
  };

  const updateOffer = async () => {
    if (!editingOffer) return;
    const { id, coin_symbol, offer_type, price_per_coin, min_amount, max_amount, payment_method_id, terms, status } = editingOffer;
    const { error } = await supabase.from('p2p_offers').update([{ coin_symbol: coin_symbol.toUpperCase(), offer_type, price_per_coin: parseFloat(price_per_coin), min_amount: parseFloat(min_amount), max_amount: parseFloat(max_amount), payment_method_id, terms, status }]).eq('id', id);
    if (error) {
      console.error('Error updating offer:', error);
      toast.error('Failed to update offer');
    } else {
      toast.success('Offer updated successfully');
      setEditingOffer(null);
      await fetchData();
    }
  };

  const deleteOffer = async (offerId: string) => {
    const ok = window.confirm('Delete this offer? This action cannot be undone.');
    if (!ok) return;
    const { error } = await supabase.from('p2p_offers').delete().eq('id', offerId);
    if (error) {
      console.error('Error deleting offer:', error);
      toast.error('Failed to delete offer');
    } else {
      toast.success('Offer deleted');
      await fetchData();
    }
  };

  const fetchPaymentMethods = async () => {
    const { data, error } = await supabase
      .from('payment_methods')
      .select('*')
      .order('name');
    
    if (error) {
      console.error('Error fetching payment methods:', error);
      toast.error("Failed to fetch payment methods");
    } else {
      setPaymentMethods(data || []);
      if (!data || data.length === 0) {
        toast.warning("No payment methods found. Please add payment methods in Admin Settings.");
      }
    }
  };

  const updateOfferStatus = async (offerId: string, status: string) => {
    const { error } = await supabase
      .from('p2p_offers')
      .update({ status })
      .eq('id', offerId);

    if (error) {
      toast.error("Failed to update offer");
    } else {
      toast.success("Offer updated successfully");
      fetchData();
    }
  };

  const updateTradeStatus = async (tradeId: string, status: string) => {
    const updateData: any = { status };
    
    if (status === 'paid') {
      updateData.payment_confirmed_at = new Date().toISOString();
    } else if (status === 'completed') {
      updateData.completed_at = new Date().toISOString();
    }

    const { error } = await supabase
      .from('p2p_trades')
      .update(updateData)
      .eq('id', tradeId);

    if (error) {
      toast.error("Failed to update trade");
    } else {
      const statusMessages: { [key: string]: string } = {
        'paid': "Trade marked as paid. User can now see USDT payment address.",
        'confirmed': "Trade confirmed",
        'completed': "Trade completed successfully",
        'cancelled': "Trade cancelled"
      };
      toast.success(statusMessages[status] || "Trade updated successfully");
      fetchData();
    }
  };

  const createOffer = async () => {
    if (!newOffer.coin_symbol || !newOffer.price_per_coin || !newOffer.min_amount || !newOffer.max_amount || !newOffer.payment_method_id) {
      toast.error("Please fill in all fields");
      return;
    }

    const { data, error } = await supabase.from('p2p_offers').insert([{
      coin_symbol: newOffer.coin_symbol.toUpperCase(),
      offer_type: newOffer.offer_type,
      price_per_coin: parseFloat(newOffer.price_per_coin),
      min_amount: parseFloat(newOffer.min_amount),
      max_amount: parseFloat(newOffer.max_amount),
      payment_method_id: newOffer.payment_method_id,
      terms: newOffer.terms || null,
      created_by: user!.id,
      status: 'active' // Explicitly set status
    }]).select();

    if (error) {
      console.error('Error creating offer:', error);
      console.error('Error details:', JSON.stringify(error, null, 2));
      toast.error(`Failed to create offer: ${error.message}`);
    } else {
      console.log('Offer created successfully:', data);
      toast.success("Offer created successfully");
      setNewOffer({
        coin_symbol: '',
        offer_type: 'buy',
        price_per_coin: '',
        min_amount: '',
        max_amount: '',
        payment_method_id: '',
        terms: ''
      });
      setDialogOpen(false);
      await fetchData();
    }
  };

  const getStatusBadge = (status: string) => {
    const variants: any = {
      active: "default",
      pending: "secondary",
      completed: "default",
      cancelled: "destructive",
      disputed: "destructive"
    };
    return <Badge variant={variants[status] || "secondary"}>{status}</Badge>;
  };

  return (
    <div className="min-h-screen dark bg-background">
      <Navbar />
      
      <div className="container mx-auto px-4 pt-24 pb-12">
        <div className="mb-8 flex items-center justify-between">
          <div>
            <h1 className="text-4xl font-bold mb-2 text-foreground">Arbitrage Selling Management</h1>
            <p className="text-muted-foreground">Manage arbitrage selling offers and trades</p>
          </div>
          <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
            <DialogTrigger asChild>
              <Button className="bg-gradient-primary hover:opacity-90">
                <Plus className="mr-2 w-4 h-4" />
                Create Offer
              </Button>
            </DialogTrigger>
            <DialogContent className="max-w-2xl">
              <DialogHeader>
                <DialogTitle className="text-foreground">Create New Arbitrage Selling Offer</DialogTitle>
              </DialogHeader>
              <div className="space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <Label className="text-foreground">Coin Symbol</Label>
                    <Input
                      value={newOffer.coin_symbol}
                      onChange={(e) => setNewOffer({ ...newOffer, coin_symbol: e.target.value })}
                      placeholder="BTC, ETH, SOL"
                    />
                  </div>
                  <div>
                    <Label className="text-foreground">Offer Type</Label>
                    <Select value={newOffer.offer_type} onValueChange={(value) => setNewOffer({ ...newOffer, offer_type: value })}>
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="buy">Buy (Admin buys from users)</SelectItem>
                      </SelectContent>
                    </Select>
                    <p className="text-xs text-muted-foreground mt-1">Admin can only create BUY orders</p>
                  </div>
                </div>
                <div>
                  <Label className="text-foreground">Price Per Coin (USD)</Label>
                  <Input
                    type="number"
                    value={newOffer.price_per_coin}
                    onChange={(e) => setNewOffer({ ...newOffer, price_per_coin: e.target.value })}
                    placeholder="50000"
                  />
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <Label className="text-foreground">Min Amount</Label>
                    <Input
                      type="number"
                      value={newOffer.min_amount}
                      onChange={(e) => setNewOffer({ ...newOffer, min_amount: e.target.value })}
                      placeholder="10"
                    />
                  </div>
                  <div>
                    <Label className="text-foreground">Max Amount</Label>
                    <Input
                      type="number"
                      value={newOffer.max_amount}
                      onChange={(e) => setNewOffer({ ...newOffer, max_amount: e.target.value })}
                      placeholder="1000"
                    />
                  </div>
                </div>
                <div>
                  <Label className="text-foreground">Payment Method</Label>
                  <Select value={newOffer.payment_method_id} onValueChange={(value) => setNewOffer({ ...newOffer, payment_method_id: value })}>
                    <SelectTrigger>
                      <SelectValue placeholder="Select payment method" />
                    </SelectTrigger>
                    <SelectContent>
                      {paymentMethods.length === 0 ? (
                        <div className="px-2 py-1.5 text-sm text-muted-foreground">
                          No payment methods available. Please add payment methods in Admin Settings.
                        </div>
                      ) : (
                        paymentMethods.map((method) => (
                          <SelectItem key={method.id} value={method.id}>
                            {method.name}
                          </SelectItem>
                        ))
                      )}
                    </SelectContent>
                  </Select>
                  {paymentMethods.length === 0 && (
                    <p className="text-sm text-muted-foreground mt-1">
                      <a href="/admin/settings" className="text-primary hover:underline">Add payment methods here</a>
                    </p>
                  )}
                </div>
                <div>
                  <Label className="text-foreground">Terms (Optional)</Label>
                  <Input
                    value={newOffer.terms}
                    onChange={(e) => setNewOffer({ ...newOffer, terms: e.target.value })}
                    placeholder="Additional terms and conditions..."
                  />
                </div>
                <Button onClick={createOffer} className="w-full bg-gradient-primary hover:opacity-90">
                  Create Offer
                </Button>
              </div>
            </DialogContent>
          </Dialog>
        </div>

        <Tabs defaultValue="offers" className="space-y-6">
          <TabsList>
            <TabsTrigger value="offers">Offers</TabsTrigger>
            <TabsTrigger value="trades">Trades</TabsTrigger>
          </TabsList>

          <TabsContent value="offers">
            <Card className="glass p-6">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Created By</TableHead>
                    <TableHead>Type</TableHead>
                    <TableHead>Coin</TableHead>
                    <TableHead>Price</TableHead>
                    <TableHead>Limits</TableHead>
                    <TableHead>Payment</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {loading ? (
                    <TableRow>
                      <TableCell colSpan={8} className="text-center">Loading...</TableCell>
                    </TableRow>
                  ) : offers.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={8} className="text-center">No offers found</TableCell>
                    </TableRow>
                  ) : (
                    offers.map((offer) => (
                      <TableRow key={offer.id}>
                        <TableCell>{offer.profiles?.full_name || 'Unknown'}</TableCell>
                        <TableCell className="capitalize">{offer.offer_type}</TableCell>
                        <TableCell className="font-bold">{offer.coin_symbol}</TableCell>
                        <TableCell>${parseFloat(offer.price_per_coin).toFixed(2)}</TableCell>
                        <TableCell>
                          {parseFloat(offer.min_amount).toFixed(4)} - {parseFloat(offer.max_amount).toFixed(4)} {offer.coin_symbol}
                        </TableCell>
                        <TableCell>{offer.payment_methods?.name || 'N/A'}</TableCell>
                        <TableCell>{getStatusBadge(offer.status || 'active')}</TableCell>
                        <TableCell>
                          <div className="flex gap-2">
                            {(offer.status === 'active' || !offer.status) && (
                              <Button
                                size="sm"
                                variant="destructive"
                                onClick={() => updateOfferStatus(offer.id, 'inactive')}
                              >
                                Deactivate
                              </Button>
                            )}
                            {(offer.status === 'inactive' || offer.status === 'completed') && (
                              <Button
                                size="sm"
                                onClick={() => updateOfferStatus(offer.id, 'active')}
                              >
                                Activate
                              </Button>
                            )}

                            {/* Edit dialog */}
                            <Dialog open={!!editingOffer && editingOffer.id === offer.id} onOpenChange={(open) => { if (!open) setEditingOffer(null); }}>
                              <DialogTrigger asChild>
                                <Button size="sm">Edit</Button>
                              </DialogTrigger>
                              <DialogContent className="max-w-2xl">
                                <DialogHeader>
                                  <DialogTitle className="text-foreground">Edit Offer</DialogTitle>
                                </DialogHeader>
                                <div className="space-y-4">
                                  <div className="grid grid-cols-2 gap-4">
                                    <div>
                                      <Label className="text-foreground">Coin Symbol</Label>
                                      <Input value={editingOffer?.coin_symbol || ''} onChange={(e) => setEditingOffer({ ...editingOffer, coin_symbol: e.target.value })} />
                                    </div>
                                    <div>
                                      <Label className="text-foreground">Offer Type</Label>
                                      <Select value={editingOffer?.offer_type || 'buy'} onValueChange={(value) => setEditingOffer({ ...editingOffer, offer_type: value })}>
                                        <SelectTrigger>
                                          <SelectValue />
                                        </SelectTrigger>
                                        <SelectContent>
                                          <SelectItem value="buy">Buy</SelectItem>
                                        </SelectContent>
                                      </Select>
                                    </div>
                                  </div>
                                  <div>
                                    <Label className="text-foreground">Price Per Coin (USD)</Label>
                                    <Input type="number" value={editingOffer?.price_per_coin ?? ''} onChange={(e) => setEditingOffer({ ...editingOffer, price_per_coin: e.target.value })} />
                                  </div>
                                  <div className="grid grid-cols-2 gap-4">
                                    <div>
                                      <Label className="text-foreground">Min Amount</Label>
                                      <Input type="number" value={editingOffer?.min_amount ?? ''} onChange={(e) => setEditingOffer({ ...editingOffer, min_amount: e.target.value })} />
                                    </div>
                                    <div>
                                      <Label className="text-foreground">Max Amount</Label>
                                      <Input type="number" value={editingOffer?.max_amount ?? ''} onChange={(e) => setEditingOffer({ ...editingOffer, max_amount: e.target.value })} />
                                    </div>
                                  </div>
                                  <div>
                                    <Label className="text-foreground">Payment Method</Label>
                                    <Select value={editingOffer?.payment_method_id || ''} onValueChange={(value) => setEditingOffer({ ...editingOffer, payment_method_id: value })}>
                                      <SelectTrigger>
                                        <SelectValue placeholder="Select payment method" />
                                      </SelectTrigger>
                                      <SelectContent>
                                        {paymentMethods.map((method) => (
                                          <SelectItem key={method.id} value={method.id}>{method.name}</SelectItem>
                                        ))}
                                      </SelectContent>
                                    </Select>
                                  </div>
                                  <div>
                                    <Label className="text-foreground">Terms (Optional)</Label>
                                    <Input value={editingOffer?.terms || ''} onChange={(e) => setEditingOffer({ ...editingOffer, terms: e.target.value })} />
                                  </div>
                                  <div className="flex gap-2">
                                    <Button onClick={updateOffer} className="bg-gradient-primary">Save</Button>
                                    <Button variant="outline" onClick={() => setEditingOffer(null)}>Cancel</Button>
                                    <Button variant="destructive" onClick={() => deleteOffer(offer.id)}>Delete</Button>
                                  </div>
                                </div>
                              </DialogContent>
                            </Dialog>

                            <Button size="sm" variant="ghost" onClick={() => setEditingOffer(offer)}>Quick Edit</Button>
                            <Button size="sm" variant="destructive" onClick={() => deleteOffer(offer.id)}>Delete</Button>
                          </div>
                        </TableCell>
                      </TableRow>
                    ))
                  )}
                </TableBody>
              </Table>
            </Card>
          </TabsContent>

          <TabsContent value="trades">
            <Card className="glass p-6">
              <div className="mb-4">
                <h2 className="text-2xl font-bold text-foreground">Manage Trades</h2>
                <p className="text-sm text-muted-foreground">Accept trades and update their status. When you mark as 'paid', users will see USDT payment address.</p>
              </div>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Seller</TableHead>
                    <TableHead>Coin</TableHead>
                    <TableHead>Amount</TableHead>
                    <TableHead>Total Price</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Date</TableHead>
                    <TableHead>Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {loading ? (
                    <TableRow>
                      <TableCell colSpan={7} className="text-center">Loading...</TableCell>
                    </TableRow>
                  ) : trades.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={7} className="text-center">No trades found</TableCell>
                    </TableRow>
                  ) : (
                    trades.map((trade) => (
                      <TableRow key={trade.id}>
                        <TableCell>{trade.seller?.full_name || 'Unknown'}</TableCell>
                        <TableCell className="font-bold">{trade.offer?.coin_symbol || 'N/A'}</TableCell>
                        <TableCell>{Number(trade.amount).toFixed(4)}</TableCell>
                        <TableCell>${Number(trade.total_price).toFixed(2)}</TableCell>
                        <TableCell>{getStatusBadge(trade.status)}</TableCell>
                        <TableCell>{new Date(trade.created_at).toLocaleDateString()}</TableCell>
                        <TableCell>
                          <div className="flex gap-2">
                            {trade.status === 'pending' && (
                              <>
                                <Button
                                  size="sm"
                                  className="bg-green-600 hover:bg-green-700"
                                  onClick={() => updateTradeStatus(trade.id, 'paid')}
                                >
                                  Accept & Show Payment
                                </Button>
                                <Button
                                  size="sm"
                                  variant="destructive"
                                  onClick={() => updateTradeStatus(trade.id, 'cancelled')}
                                >
                                  Cancel
                                </Button>
                              </>
                            )}
                            {trade.status === 'paid' && (
                              <Button
                                size="sm"
                                onClick={() => updateTradeStatus(trade.id, 'completed')}
                              >
                                Mark Completed
                              </Button>
                            )}
                          </div>
                        </TableCell>
                      </TableRow>
                    ))
                  )}
                </TableBody>
              </Table>
            </Card>
          </TabsContent>
        </Tabs>
      </div>
    </div>
  );
};

export default AdminP2P;
