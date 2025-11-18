import { useState, useEffect } from "react";
import { Navbar } from "@/components/Navbar";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { toast } from "sonner";
import { ArrowUpRight, AlertCircle } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";

const Withdraw = () => {
  const { user } = useAuth();
  const [wallets, setWallets] = useState<any[]>([]);
  const [withdrawalRequests, setWithdrawalRequests] = useState<any[]>([]);
  const [requirements, setRequirements] = useState<any>(null);
  const [formData, setFormData] = useState({
    coin_symbol: "",
    amount: "",
    receiving_address: "",
    network: ""
  });

  useEffect(() => {
    if (user) {
      fetchData();
    }
  }, [user]);

  const fetchData = async () => {
    const [walletsRes, requestsRes, reqRes] = await Promise.all([
      supabase.from('wallets').select('*').eq('user_id', user!.id),
      supabase.from('withdrawal_requests').select('*').eq('user_id', user!.id).order('created_at', { ascending: false }),
      supabase.from('withdrawal_requirements').select('*').eq('is_active', true).single()
    ]);

    if (walletsRes.data) setWallets(walletsRes.data);
    if (requestsRes.data) setWithdrawalRequests(requestsRes.data);
    if (reqRes.data) setRequirements(reqRes.data);
  };

  const selectedWallet = wallets.find(w => w.coin_symbol === formData.coin_symbol);
  const availableBalance = selectedWallet ? parseFloat(selectedWallet.balance) : 0;
  const requestedAmount = parseFloat(formData.amount) || 0;

  const handleWithdraw = async () => {
    if (!formData.coin_symbol || !formData.amount || !formData.receiving_address) {
      toast.error("Please fill all required fields");
      return;
    }

    if (requestedAmount > availableBalance) {
      toast.error("Insufficient balance");
      return;
    }

    if (requirements && requestedAmount < parseFloat(requirements.min_balance)) {
      toast.error(`Minimum withdrawal amount is ${requirements.min_balance}`);
      return;
    }

    const { error } = await supabase.from('withdrawal_requests').insert([{
      user_id: user!.id,
      ...formData,
      amount: requestedAmount
    }]);

    if (error) {
      toast.error("Failed to submit withdrawal request");
    } else {
      toast.success("Withdrawal request submitted successfully");
      setFormData({ coin_symbol: "", amount: "", receiving_address: "", network: "" });
      fetchData();
    }
  };

  return (
    <div className="min-h-screen dark bg-background">
      <Navbar />
      
      <div className="container mx-auto px-4 pt-24 pb-12 max-w-4xl">
        <h1 className="text-4xl font-bold mb-8">Withdraw Crypto</h1>

        {/* Withdrawal Form */}
        <Card className="glass p-6 mb-8">
          <h2 className="text-2xl font-bold mb-6 flex items-center gap-2">
            <ArrowUpRight className="w-6 h-6" />
            New Withdrawal
          </h2>

          {requirements && (
            <div className="bg-warning/10 border border-warning/30 rounded-lg p-4 mb-6 flex items-start gap-3">
              <AlertCircle className="w-5 h-5 text-warning mt-0.5" />
              <div className="text-sm">
                <div className="font-semibold mb-1">Withdrawal Requirements</div>
                <ul className="list-disc list-inside space-y-1 text-muted-foreground">
                  <li>Minimum balance: {requirements.min_balance}</li>
                  <li>Fee: {requirements.fee_percentage}%</li>
                  {requirements.requires_2fa && <li>Two-factor authentication required</li>}
                  {requirements.min_kyc_level && <li>KYC verification required ({requirements.min_kyc_level})</li>}
                </ul>
              </div>
            </div>
          )}

          <div className="space-y-4">
            <div>
              <Label>Select Coin</Label>
              <Select value={formData.coin_symbol} onValueChange={(value) => setFormData({ ...formData, coin_symbol: value })}>
                <SelectTrigger>
                  <SelectValue placeholder="Choose cryptocurrency" />
                </SelectTrigger>
                <SelectContent>
                  {wallets.map((wallet) => (
                    <SelectItem key={wallet.id} value={wallet.coin_symbol}>
                      {wallet.coin_symbol} - Balance: {parseFloat(wallet.balance).toFixed(8)}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            {selectedWallet && (
              <div className="bg-secondary/20 rounded-lg p-4">
                <div className="text-sm text-muted-foreground">Available Balance</div>
                <div className="text-2xl font-bold">{availableBalance.toFixed(8)} {formData.coin_symbol}</div>
              </div>
            )}

            <div>
              <Label>Amount</Label>
              <Input
                type="number"
                step="0.00000001"
                placeholder="0.00000000"
                value={formData.amount}
                onChange={(e) => setFormData({ ...formData, amount: e.target.value })}
              />
              {requestedAmount > availableBalance && (
                <p className="text-destructive text-sm mt-1">Insufficient balance</p>
              )}
            </div>

            <div>
              <Label>Receiving Address</Label>
              <Input
                placeholder="Enter wallet address"
                value={formData.receiving_address}
                onChange={(e) => setFormData({ ...formData, receiving_address: e.target.value })}
              />
            </div>

            <div>
              <Label>Network</Label>
              <Input
                placeholder="e.g., ERC20, TRC20, BEP20"
                value={formData.network}
                onChange={(e) => setFormData({ ...formData, network: e.target.value })}
              />
            </div>

            <Button 
              onClick={handleWithdraw} 
              className="w-full bg-gradient-primary"
              disabled={requestedAmount > availableBalance || requestedAmount <= 0}
            >
              Submit Withdrawal Request
            </Button>
          </div>
        </Card>

        {/* Withdrawal History */}
        <Card className="glass p-6">
          <h2 className="text-2xl font-bold mb-6">Withdrawal History</h2>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Coin</TableHead>
                <TableHead>Amount</TableHead>
                <TableHead>Address</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Date</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {withdrawalRequests.map((req) => (
                <TableRow key={req.id}>
                  <TableCell className="font-bold">{req.coin_symbol}</TableCell>
                  <TableCell>{parseFloat(req.amount).toFixed(8)}</TableCell>
                  <TableCell className="font-mono text-sm">{req.receiving_address.substring(0, 20)}...</TableCell>
                  <TableCell>
                    <Badge variant={
                      req.status === 'completed' ? 'default' :
                      req.status === 'rejected' ? 'destructive' :
                      'secondary'
                    }>
                      {req.status}
                    </Badge>
                  </TableCell>
                  <TableCell>{new Date(req.created_at).toLocaleDateString()}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
          {withdrawalRequests.length === 0 && (
            <div className="text-center text-muted-foreground py-8">
              No withdrawal requests yet
            </div>
          )}
        </Card>
      </div>
    </div>
  );
};

export default Withdraw;