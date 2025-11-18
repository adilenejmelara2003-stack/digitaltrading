import { useState, useEffect } from "react";
import { Navbar } from "@/components/Navbar";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { ArrowUpRight, ArrowDownLeft, Copy, QrCode } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { toast } from "sonner";
import { useNavigate } from "react-router-dom";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Label } from "@/components/ui/label";

const Wallets = () => {
  const [wallets, setWallets] = useState<any[]>([]);
  const [depositAddresses, setDepositAddresses] = useState<any[]>([]);
  const [selectedCoin, setSelectedCoin] = useState<string>('');
  const { user } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    if (user) {
      fetchWallets();
      fetchDepositAddresses();
    }
  }, [user]);

  const fetchWallets = async () => {
    const { data } = await supabase
      .from('wallets')
      .select('*')
      .eq('user_id', user!.id);
    if (data) {
      setWallets(data);
      if (data.length > 0 && !selectedCoin) {
        setSelectedCoin(data[0].coin_symbol);
      }
    }
  };

  const fetchDepositAddresses = async () => {
    const { data } = await supabase
      .from('deposit_addresses')
      .select('*')
      .eq('is_active', true);
    if (data) setDepositAddresses(data);
  };

  const copyAddress = (address: string) => {
    navigator.clipboard.writeText(address);
    toast.success("Address copied to clipboard!");
  };

  const selectedAddress = depositAddresses.find(addr => addr.coin_symbol === selectedCoin);

  return (
    <div className="min-h-screen dark bg-background">
      <Navbar />
      
      <div className="container mx-auto px-4 pt-24 pb-12">
        <h1 className="text-4xl font-bold mb-8 text-foreground">My Wallets</h1>

        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6 mb-12">
          {wallets.map((wallet) => (
            <Card key={wallet.id} className="glass p-6 hover:shadow-glow transition-all">
              <div className="flex items-center justify-between mb-4">
                <div>
                  <div className="text-sm text-muted-foreground">Balance</div>
                  <div className="text-2xl font-bold gradient-text">{wallet.coin_symbol}</div>
                </div>
                <div className="w-12 h-12 rounded-full bg-gradient-primary opacity-20"></div>
              </div>
              <div className="text-3xl font-bold mb-6">{parseFloat(wallet.balance).toFixed(8)}</div>
              <div className="flex gap-3">
                <Button size="sm" className="flex-1 bg-gradient-primary hover:opacity-90" onClick={() => {
                  setSelectedCoin(wallet.coin_symbol);
                  const depositSection = document.getElementById('deposit-addresses');
                  if (depositSection) {
                    depositSection.scrollIntoView({ behavior: 'smooth', block: 'start' });
                  }
                }}>
                  <ArrowDownLeft className="mr-2 w-4 h-4" />
                  Deposit
                </Button>
                <Button size="sm" variant="outline" className="flex-1 border-border hover:bg-secondary" onClick={() => navigate('/withdraw')}>
                  <ArrowUpRight className="mr-2 w-4 h-4" />
                  Withdraw
                </Button>
              </div>
            </Card>
          ))}
        </div>

        <div id="deposit-addresses" className="mb-6">
          <h2 className="text-2xl font-bold mb-2 text-foreground">Deposit Addresses</h2>
          <p className="text-sm text-muted-foreground mb-6">Select a cryptocurrency to view deposit address and instructions</p>
        </div>
        
        <Card className="glass p-6 border border-border/50">
          <div className="mb-6">
            <Label className="text-foreground mb-2 block">Select Cryptocurrency</Label>
            <Select value={selectedCoin} onValueChange={setSelectedCoin}>
              <SelectTrigger className="w-full md:w-64">
                <SelectValue placeholder="Choose cryptocurrency" />
              </SelectTrigger>
              <SelectContent>
                {depositAddresses.map((addr) => (
                  <SelectItem key={addr.id} value={addr.coin_symbol}>
                    {addr.coin_symbol}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {selectedAddress ? (
            <div className="space-y-6">
              <div className="bg-secondary/50 rounded-lg p-6 border border-border/50">
                <div className="flex items-center justify-between mb-4">
                  <h3 className="text-xl font-bold text-foreground">{selectedAddress.coin_symbol} Deposit Address</h3>
                  <QrCode className="w-6 h-6 text-primary" />
                </div>
                
                <div className="mb-4">
                  <Label className="text-sm text-muted-foreground mb-2 block">Deposit Address</Label>
                  <div className="bg-background rounded-lg p-4 border border-border/50">
                    <div className="font-mono text-sm break-all text-foreground mb-3">{selectedAddress.address}</div>
                    <Button 
                      variant="outline" 
                      size="sm"
                      className="w-full border-border hover:bg-secondary"
                      onClick={() => copyAddress(selectedAddress.address)}
                    >
                      <Copy className="mr-2 w-4 h-4" />
                      Copy Address
                    </Button>
                  </div>
                </div>

                {selectedAddress.qr_code_url && (
                  <div className="mb-4 text-center">
                    <Label className="text-sm text-muted-foreground mb-2 block">QR Code</Label>
                    <div className="inline-block p-4 bg-background rounded-lg border border-border/50">
                      <img src={selectedAddress.qr_code_url} alt="QR Code" className="w-48 h-48 mx-auto" />
                    </div>
                  </div>
                )}

                <div className="bg-yellow-500/10 border border-yellow-500/20 rounded-lg p-4">
                  <h4 className="font-semibold text-foreground mb-2">⚠️ Important Deposit Instructions:</h4>
                  <ul className="text-sm text-muted-foreground space-y-1 list-disc list-inside">
                    <li>Only send {selectedAddress.coin_symbol} to this address</li>
                    <li>Do not send any other cryptocurrency to this address</li>
                    <li>Double-check the address before sending</li>
                    <li>Minimum deposit may apply</li>
                    <li>Transfers may take a few minutes to confirm</li>
                  </ul>
                </div>
              </div>
            </div>
          ) : selectedCoin ? (
            <div className="text-center py-12 text-muted-foreground">
              No deposit address available for {selectedCoin}. Please contact support.
            </div>
          ) : (
            <div className="text-center py-12 text-muted-foreground">
              Select a cryptocurrency to view deposit address
            </div>
          )}
        </Card>
      </div>
    </div>
  );
};

export default Wallets;
