import { useEffect, useState } from "react";
import { Navbar } from "@/components/Navbar";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { Search, Plus, Minus } from "lucide-react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";

const AdminWallets = () => {
  const [wallets, setWallets] = useState<any[]>([]);
  const [searchTerm, setSearchTerm] = useState("");
  const [loading, setLoading] = useState(true);
  const [selectedUserId, setSelectedUserId] = useState<string | null>(null);
  const [adjustAmounts, setAdjustAmounts] = useState<Record<string, string>>({});

  useEffect(() => {
    fetchWallets();
  }, []);

  const fetchWallets = async () => {
    setLoading(true);
    try {
      const { data: walletsData, error: wErr } = await supabase
        .from('wallets')
        .select('*')
        .order('created_at', { ascending: false });

      if (wErr) throw wErr;

      const rows: any[] = walletsData || [];
      const userIds = Array.from(new Set(rows.map(r => r.user_id).filter(Boolean)));

      let profilesMap: Record<string, any> = {};
      if (userIds.length > 0) {
        const { data: profiles } = await supabase
          .from('profiles')
          .select('id, full_name')
          .in('id', userIds as string[]);

        (profiles || []).forEach((p: any) => profilesMap[p.id] = p);
      }

      // Attach full_name to wallet rows for display
      const merged = rows.map(r => ({ ...r, profile_full_name: profilesMap[r.user_id]?.full_name || null }));
      setWallets(merged);
    } catch (err: any) {
      const msg = err?.message || err?.details || 'Failed to fetch wallets';
      toast.error(msg);
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const adjustBalance = async (walletId: string, amount: number, type: 'add' | 'subtract') => {
    const wallet = wallets.find(w => w.id === walletId);
    if (!wallet) return;

    const current = Number(wallet.balance) || 0;
    const newBalance = type === 'add' ? current + amount : current - amount;

    if (newBalance < 0) {
      toast.error("Balance cannot be negative");
      return;
    }

    const { error } = await supabase
      .from('wallets')
      .update({ balance: newBalance })
      .eq('id', walletId);

    if (error) {
      toast.error("Failed to adjust balance");
    } else {
      toast.success(`Balance ${type === 'add' ? 'added' : 'subtracted'} successfully`);
      // Refresh wallets but keep modal open
      await fetchWallets();
      setAdjustAmounts(prev => ({ ...prev, [walletId]: '' }));
    }
  };

  // Group wallets by user_id for the user list view
  const grouped = wallets.reduce<Record<string, any[]>>((acc, w) => {
    const key = w.user_id || 'unknown';
    acc[key] = acc[key] || [];
    acc[key].push(w);
    return acc;
  }, {});

  const usersList = Object.keys(grouped).map(userId => ({
    userId,
    name: grouped[userId][0]?.profile_full_name || 'Unknown',
    wallets: grouped[userId]
  }));

  const filteredUsers = usersList.filter(u =>
    u.name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    u.wallets.some(w => (w.coin_symbol || '').toLowerCase().includes(searchTerm.toLowerCase()))
  );

  return (
    <div className="min-h-screen dark bg-background">
      <Navbar />
      
      <div className="container mx-auto px-4 pt-24 pb-12">
        <div className="mb-8">
          <h1 className="text-4xl font-bold mb-2">Wallet Management</h1>
          <p className="text-muted-foreground">View and manage user wallets</p>
        </div>

        <Card className="glass p-6 mb-6">
          <div className="flex items-center gap-4">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-muted-foreground" size={20} />
              <Input
                placeholder="Search by user or coin..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-10"
              />
            </div>
          </div>
        </Card>

        <Card className="glass p-6">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>User</TableHead>
                <TableHead>Wallets</TableHead>
                <TableHead>Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {loading ? (
                <TableRow>
                  <TableCell colSpan={3} className="text-center">Loading...</TableCell>
                </TableRow>
              ) : filteredUsers.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={3} className="text-center">No wallets found</TableCell>
                </TableRow>
              ) : (
                filteredUsers.map((user) => (
                  <TableRow key={user.userId}>
                    <TableCell>{user.name || 'Unknown'}</TableCell>
                    <TableCell>{user.wallets.length}</TableCell>
                    <TableCell>
                      <Dialog>
                        <DialogTrigger asChild>
                          <Button variant="outline" size="sm" onClick={() => setSelectedUserId(user.userId)}>
                            Adjust Balances
                          </Button>
                        </DialogTrigger>
                        <DialogContent>
                          <DialogHeader>
                            <DialogTitle>Adjust Balances for {user.name || 'User'}</DialogTitle>
                          </DialogHeader>
                          <div className="space-y-4">
                            <Table>
                              <TableHeader>
                                <TableRow>
                                  <TableHead>Coin</TableHead>
                                  <TableHead>Balance</TableHead>
                                  <TableHead>Address</TableHead>
                                  <TableHead>Amount</TableHead>
                                  <TableHead>Actions</TableHead>
                                </TableRow>
                              </TableHeader>
                              <TableBody>
                                {user.wallets.map((w: any) => (
                                  <TableRow key={w.id}>
                                    <TableCell className="font-bold">{w.coin_symbol}</TableCell>
                                    <TableCell>{(Number(w.balance) || 0).toFixed(8)}</TableCell>
                                    <TableCell className="font-mono text-sm">{w.address || 'N/A'}</TableCell>
                                    <TableCell>
                                      <Input
                                        type="number"
                                        step="0.00000001"
                                        placeholder="0.00000000"
                                        value={adjustAmounts[w.id] || ''}
                                        onChange={(e) => setAdjustAmounts(prev => ({ ...prev, [w.id]: e.target.value }))}
                                      />
                                    </TableCell>
                                    <TableCell className="flex gap-2">
                                      <Button
                                        className="flex-1"
                                        onClick={() => {
                                          const amount = parseFloat(adjustAmounts[w.id] || '0');
                                          if (!isNaN(amount) && amount > 0) {
                                            adjustBalance(w.id, amount, 'add');
                                          }
                                        }}
                                      >
                                        <Plus size={16} className="mr-2" /> Add
                                      </Button>
                                      <Button
                                        variant="destructive"
                                        className="flex-1"
                                        onClick={() => {
                                          const amount = parseFloat(adjustAmounts[w.id] || '0');
                                          if (!isNaN(amount) && amount > 0) {
                                            adjustBalance(w.id, amount, 'subtract');
                                          }
                                        }}
                                      >
                                        <Minus size={16} className="mr-2" /> Subtract
                                      </Button>
                                    </TableCell>
                                  </TableRow>
                                ))}
                              </TableBody>
                            </Table>
                          </div>
                        </DialogContent>
                      </Dialog>
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </Card>
      </div>
    </div>
  );
};

export default AdminWallets;
