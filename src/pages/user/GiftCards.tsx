import { useState, useEffect } from "react";
import { Navbar } from "@/components/Navbar";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { Gift } from "lucide-react";
import { toast } from "sonner";

const GiftCards = () => {
  const [giftCards, setGiftCards] = useState<any[]>([]);
  const [mySales, setMySales] = useState<any[]>([]);
  const [selectedCard, setSelectedCard] = useState('');
  const [cardValue, setCardValue] = useState('');
  const [cardCode, setCardCode] = useState('');
  const [extraNotes, setExtraNotes] = useState('');
  const { user } = useAuth();

  useEffect(() => {
    fetchGiftCards();
    if (user) fetchMySales();
  }, [user]);

  const fetchGiftCards = async () => {
    const { data } = await supabase
      .from('gift_cards')
      .select('*')
      .eq('is_active', true);
    if (data) setGiftCards(data);
  };

  const fetchMySales = async () => {
    const { data } = await supabase
      .from('gift_card_sales')
      .select('*, gift_cards(*)')
      .eq('user_id', user!.id)
      .order('created_at', { ascending: false });
    if (data) setMySales(data);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!selectedCard || !cardValue) {
      toast.error("Please fill in all required fields");
      return;
    }

    const giftCard = giftCards.find(c => String(c.id) === String(selectedCard));
    if (!giftCard) {
      toast.error("Please select a gift card");
      return;
    }

    const payoutAmount = (parseFloat(cardValue) * parseFloat(giftCard.rate_percentage)) / 100;
    await submitGiftCardData(payoutAmount);
  };

  const submitGiftCardData = async (payoutAmount: number) => {
    try {
      const { error } = await supabase.from('gift_card_sales').insert([{
        user_id: user!.id,
        gift_card_id: selectedCard,
        card_value: parseFloat(cardValue),
        payout_amount: payoutAmount,
        card_code: cardCode || null,
        admin_notes: extraNotes ? `Seller notes: ${extraNotes}` : null,
        status: 'pending'
      }]);

      if (error) {
        // If the DB doesn't have card_image_path column, retry without it
        console.warn('Insert error, retrying without card_image_path:', error.message || error);
        // Retry without columns that might not exist in older schemas
        const msg = String(error.message || '').toLowerCase() + ' ' + String(error.details || '').toLowerCase();
        if (msg.includes('card_image_path') || msg.includes('serial') || msg.includes('redeem_code') || msg.includes('redeem')) {
          const { error: retryError } = await supabase.from('gift_card_sales').insert([{
            user_id: user!.id,
            gift_card_id: selectedCard,
            card_value: parseFloat(cardValue),
            payout_amount: payoutAmount,
            card_code: cardCode || null,
            status: 'pending'
          }]);
          if (retryError) {
            toast.error("Failed to submit gift card");
            console.error(retryError);
            return;
          }
        } else {
          toast.error("Failed to submit gift card");
          console.error(error);
          return;
        }
      }
    } catch (err) {
      toast.error("Failed to submit gift card");
      console.error('Unexpected insert error:', err);
      return;
    }

    {
      toast.success("Gift card submitted successfully!");
      setSelectedCard('');
      setCardValue('');
      setCardCode('');
      setExtraNotes('');
      fetchMySales();
    }
  };

  return (
    <div className="min-h-screen dark bg-background">
      <Navbar />
      
      <div className="container mx-auto px-4 pt-24 pb-12">
        <h1 className="text-4xl font-bold mb-8 text-foreground">Gift Card Exchange</h1>

        <Tabs defaultValue="sell">
          <TabsList className="glass mb-8 border border-border/50">
            <TabsTrigger value="sell" className="text-foreground">Sell Gift Card</TabsTrigger>
            <TabsTrigger value="my-sales" className="text-foreground">My Sales</TabsTrigger>
          </TabsList>

          <TabsContent value="sell">
            <div className="grid md:grid-cols-2 gap-8">
              <div>
                <Card className="glass p-6 border border-border/50">
                  <h2 className="text-2xl font-bold mb-6 text-foreground">Submit Gift Card</h2>
                  <form onSubmit={handleSubmit} className="space-y-4">
                    <div>
                      <Label className="text-foreground">Select Gift Card Type</Label>
                      <select 
                        className="w-full mt-2 bg-background border border-border rounded-lg px-4 py-3 focus:border-primary outline-none text-foreground"
                        value={selectedCard}
                        onChange={(e) => setSelectedCard(e.target.value)}
                      >
                        <option value="">Choose a gift card...</option>
                        {giftCards.map(card => (
                          <option key={card.id} value={card.id}>
                            {card.brand} - {card.name} ({card.rate_percentage}% rate)
                          </option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <Label className="text-foreground">Card Value (USD)</Label>
                      <Input 
                        type="number" 
                        placeholder="100.00"
                        className="mt-2"
                        value={cardValue}
                        onChange={(e) => setCardValue(e.target.value)}
                      />
                    </div>

                    <div>
                      <Label className="text-foreground">Card Code (optional)</Label>
                      <Input 
                        type="text" 
                        placeholder="Enter card code if available"
                        className="mt-2"
                        value={cardCode}
                        onChange={(e) => setCardCode(e.target.value)}
                      />
                    </div>

                    <div>
                      <Label className="text-foreground">Extra Notes (optional)</Label>
                      <Textarea
                        placeholder="Share any helpful details for the review team (country, receipt info, etc.)"
                        className="mt-2 min-h-[100px]"
                        value={extraNotes}
                        onChange={(e) => setExtraNotes(e.target.value)}
                      />
                    </div>

                    <Button type="submit" className="w-full bg-gradient-primary hover:opacity-90 text-white">
                      Submit for Review
                    </Button>
                  </form>
                </Card>
              </div>

              <div>
                <h2 className="text-2xl font-bold mb-6 text-foreground">Accepted Gift Cards</h2>
                <div className="space-y-4">
                  {giftCards.map(card => (
                    <Card key={card.id} className="glass p-4 hover:shadow-lg transition-all border border-border/50">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-4">
                          <div className="w-12 h-12 rounded-lg bg-gradient-primary flex items-center justify-center">
                            <Gift className="w-6 h-6 text-primary-foreground" />
                          </div>
                          <div>
                            <h3 className="font-bold text-foreground">{card.brand}</h3>
                            <p className="text-sm text-muted-foreground">{card.name}</p>
                          </div>
                        </div>
                        <div className="text-right">
                          <div className="font-bold text-success">{card.rate_percentage}%</div>
                          <div className="text-xs text-muted-foreground">Rate</div>
                        </div>
                      </div>
                    </Card>
                  ))}
                </div>
              </div>
            </div>
          </TabsContent>

          <TabsContent value="my-sales">
            {mySales.length > 0 ? (
              <div className="space-y-4">
                {mySales.map(sale => (
                  <Card key={sale.id} className="glass p-6 border border-border/50">
                    <div className="flex items-center justify-between">
                      <div className="flex-1">
                        <h3 className="text-xl font-bold mb-2 text-foreground">{sale.gift_cards.brand} - {sale.gift_cards.name}</h3>
                        {sale.card_image_url && (
                          <img src={sale.card_image_url} alt="Gift card" className="w-32 h-32 object-contain mb-4 rounded border border-border/50" />
                        )}
                        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
                          <div>
                            <div className="text-muted-foreground">Card Value</div>
                            <div className="font-semibold text-foreground">${parseFloat(sale.card_value).toFixed(2)}</div>
                          </div>
                          <div>
                            <div className="text-muted-foreground">Payout Amount</div>
                            <div className="font-semibold text-success">${parseFloat(sale.payout_amount).toFixed(2)}</div>
                          </div>
                          <div>
                            <div className="text-muted-foreground">Status</div>
                            <div className="font-semibold capitalize text-foreground">{sale.status}</div>
                          </div>
                          <div>
                            <div className="text-muted-foreground">Submitted</div>
                            <div className="font-semibold text-foreground">{new Date(sale.created_at).toLocaleDateString()}</div>
                          </div>
                        </div>
                      </div>
                    </div>
                  </Card>
                ))}
              </div>
            ) : (
              <div className="text-center py-12 text-muted-foreground">
                No gift card sales yet
              </div>
            )}
          </TabsContent>
        </Tabs>
      </div>
    </div>
  );
};

export default GiftCards;
