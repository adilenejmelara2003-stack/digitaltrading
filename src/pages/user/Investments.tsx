import { useState, useEffect } from "react";
import { Navbar } from "@/components/Navbar";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { TrendingUp, Clock, Shield } from "lucide-react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Copy } from "lucide-react";
import { toast } from "sonner";

const Investments = () => {
  const [pools, setPools] = useState<any[]>([]);
  const [myInvestments, setMyInvestments] = useState<any[]>([]);
  const [depositAddresses, setDepositAddresses] = useState<any[]>([]);
  const [selectedPool, setSelectedPool] = useState<any>(null);
  const [investmentAmount, setInvestmentAmount] = useState('');
  const [walletBalance, setWalletBalance] = useState(0);
  const { user } = useAuth();

  useEffect(() => {
    fetchPools();
    if (user) {
      fetchMyInvestments();
      fetchWalletBalance();
    }
    fetchDepositAddresses();
  }, [user]);

  const fetchPools = async () => {
    const { data } = await supabase
      .from('investment_pools')
      .select('*')
      .eq('status', 'active');
    if (data) setPools(data);
  };

  const fetchMyInvestments = async () => {
    const { data } = await supabase
      .from('user_investments')
      .select('*, investment_pools(*)')
      .eq('user_id', user!.id)
      .eq('status', 'active');
    if (data) setMyInvestments(data);
  };

  const fetchDepositAddresses = async () => {
    const { data } = await supabase
      .from('deposit_addresses')
      .select('*')
      .eq('is_active', true);
    if (data) setDepositAddresses(data);
  };

  const fetchWalletBalance = async () => {
    const { data } = await supabase
      .from('wallets')
      .select('*')
      .eq('user_id', user!.id)
      .eq('coin_symbol', 'USDT');
    if (data && data.length > 0) {
      setWalletBalance(parseFloat(data[0].balance));
    }
  };

  const copyAddress = (address: string) => {
    navigator.clipboard.writeText(address);
    toast.success("Address copied to clipboard!");
  };

  const handleInvest = async () => {
    if (!investmentAmount || parseFloat(investmentAmount) <= 0) {
      toast.error("Please enter a valid amount");
      return;
    }

    if (parseFloat(investmentAmount) < parseFloat(selectedPool.min_investment)) {
      toast.error(`Minimum investment is $${selectedPool.min_investment}`);
      return;
    }

    if (walletBalance < parseFloat(investmentAmount)) {
      toast.error("Insufficient USDT balance. Please deposit more funds first.");
      return;
    }

    const expectedReturn = (parseFloat(investmentAmount) * parseFloat(selectedPool.roi_percentage)) / 100;
    const maturityDate = new Date();
    maturityDate.setDate(maturityDate.getDate() + selectedPool.duration_days);

    const { error } = await supabase.from('user_investments').insert([{
      user_id: user!.id,
      pool_id: selectedPool.id,
      amount: investmentAmount,
      expected_return: expectedReturn,
      maturity_date: maturityDate.toISOString(),
      status: 'active'
    }]);

    if (error) {
      toast.error("Failed to create investment");
    } else {
      toast.success("Investment created successfully!");
      setInvestmentAmount('');
      setSelectedPool(null);
      fetchMyInvestments();
    }
  };

  const getRiskColor = (risk: string) => {
    switch (risk) {
      case 'low': return 'text-success border-success';
      case 'medium': return 'text-warning border-warning';
      case 'high': return 'text-destructive border-destructive';
      default: return '';
    }
  };

  return (
    <div className="min-h-screen dark bg-background">
      <Navbar />
      
      <div className="container mx-auto px-4 pt-24 pb-12">
        <h1 className="text-4xl font-bold mb-8 text-foreground">Investment Pools</h1>

        <Tabs defaultValue="available">
          <TabsList className="glass mb-8 border border-border/50">
            <TabsTrigger value="available" className="text-foreground">Available Pools</TabsTrigger>
            <TabsTrigger value="my-investments" className="text-foreground">My Investments</TabsTrigger>
          </TabsList>

          <TabsContent value="available" className="space-y-6">
            <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
              {pools.map((pool) => (
                <Card key={pool.id} className="glass p-6 hover:shadow-lg transition-all border border-border/50">
                  <div className="flex items-start justify-between mb-4">
                    <div>
                      <h3 className="text-2xl font-bold mb-2 text-foreground">{pool.name}</h3>
                      <Badge variant="outline" className={getRiskColor(pool.risk_level)}>
                        {pool.risk_level} risk
                      </Badge>
                    </div>
                    <TrendingUp className="w-8 h-8 text-success" />
                  </div>

                  <p className="text-muted-foreground text-sm mb-6">{pool.description}</p>

                  <div className="space-y-3 mb-6">
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">ROI</span>
                      <span className="font-bold text-success">{pool.roi_percentage}%</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">Duration</span>
                      <span className="font-semibold text-foreground">{pool.duration_days} days</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">Min Investment</span>
                      <span className="font-semibold text-foreground">${parseFloat(pool.min_investment).toFixed(2)}</span>
                    </div>
                  </div>

                  <Dialog>
                    <DialogTrigger asChild>
                      <Button className="w-full bg-gradient-primary hover:opacity-90" onClick={() => setSelectedPool(pool)}>
                        Invest Now
                      </Button>
                    </DialogTrigger>
                    <DialogContent className="max-w-2xl">
                      <DialogHeader>
                        <DialogTitle className="text-foreground">Invest in {pool.name}</DialogTitle>
                      </DialogHeader>
                      <div className="space-y-6">
                        <div>
                          <Label className="text-foreground">Investment Amount</Label>
                          <Input
                            type="number"
                            value={investmentAmount}
                            onChange={(e) => setInvestmentAmount(e.target.value)}
                            placeholder={`Min: $${pool.min_investment}`}
                          />
                          <p className="text-sm text-muted-foreground mt-2">
                            Expected Return: ${((parseFloat(investmentAmount) || 0) * parseFloat(pool.roi_percentage) / 100).toFixed(2)}
                          </p>
                        </div>

                        {depositAddresses.length > 0 && (
                          <div>
                            <Label className="text-foreground mb-2 block">Deposit to this USDT address:</Label>
                            {depositAddresses.filter(a => a.coin_symbol === 'USDT').map(addr => (
                              <div key={addr.id} className="bg-secondary/50 rounded-lg p-4 mb-3 border border-border/50">
                                <div className="font-mono text-sm break-all text-foreground mb-2">{addr.address}</div>
                                <Button
                                  variant="outline"
                                  className="w-full border-border hover:bg-secondary"
                                  onClick={() => copyAddress(addr.address)}
                                >
                                  <Copy className="mr-2 w-4 h-4" />
                                  Copy Address
                                </Button>
                              </div>
                            ))}
                          </div>
                        )}

                        <Button onClick={handleInvest} className="w-full bg-gradient-primary hover:opacity-90">
                          Confirm Investment
                        </Button>
                      </div>
                    </DialogContent>
                  </Dialog>
                </Card>
              ))}
            </div>
          </TabsContent>

          <TabsContent value="my-investments">
            {myInvestments.length > 0 ? (
              <div className="space-y-4">
                {myInvestments.map((inv) => (
                  <Card key={inv.id} className="glass p-6 border border-border/50">
                    <div className="flex items-center justify-between">
                      <div className="flex-1">
                        <h3 className="text-xl font-bold mb-2 text-foreground">{inv.investment_pools.name}</h3>
                        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
                          <div>
                            <div className="text-muted-foreground">Invested</div>
                            <div className="font-semibold text-foreground">${parseFloat(inv.amount).toFixed(2)}</div>
                          </div>
                          <div>
                            <div className="text-muted-foreground">Expected Return</div>
                            <div className="font-semibold text-success">${parseFloat(inv.expected_return).toFixed(2)}</div>
                          </div>
                          <div>
                            <div className="text-muted-foreground">ROI</div>
                            <div className="font-semibold text-foreground">{inv.investment_pools.roi_percentage}%</div>
                          </div>
                          <div>
                            <div className="text-muted-foreground">Maturity Date</div>
                            <div className="font-semibold text-foreground">{new Date(inv.maturity_date).toLocaleDateString()}</div>
                          </div>
                        </div>
                      </div>
                      <Badge className="ml-6 bg-primary text-white">Active</Badge>
                    </div>
                  </Card>
                ))}
              </div>
            ) : (
              <div className="text-center py-12">
                <Clock className="w-16 h-16 mx-auto mb-4 text-muted-foreground opacity-50" />
                <p className="text-muted-foreground">No active investments yet</p>
              </div>
            )}
          </TabsContent>
        </Tabs>
      </div>
    </div>
  );
};

export default Investments;
