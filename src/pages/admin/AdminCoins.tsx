import { useEffect, useState } from "react";
import { Navbar } from "@/components/Navbar";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { TrendingUp } from "lucide-react";

const AdminCoins = () => {
  const [coins, setCoins] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchCoins();
  }, []);

  const fetchCoins = async () => {
    const { data, error } = await supabase
      .from('coins')
      .select('*')
      .order('symbol');

    if (error) {
      toast.error("Failed to fetch coins");
    } else {
      setCoins(data || []);
    }
    setLoading(false);
  };

  const updateCoin = async (id: string, updates: any) => {
    const { error } = await supabase
      .from('coins')
      .update(updates)
      .eq('id', id);

    if (error) {
      toast.error("Failed to update coin");
    } else {
      toast.success("Coin updated successfully");
      fetchCoins();
    }
  };

  const handlePriceChange = (id: string, value: string) => {
    const updatedCoins = coins.map(coin => 
      coin.id === id ? { ...coin, buying_price: value } : coin
    );
    setCoins(updatedCoins);
  };

  const handlePercentageChange = (id: string, value: string) => {
    const updatedCoins = coins.map(coin => 
      coin.id === id ? { ...coin, selling_percentage: value } : coin
    );
    setCoins(updatedCoins);
  };

  return (
    <div className="min-h-screen dark bg-background">
      <Navbar />
      
      <div className="container mx-auto px-4 pt-24 pb-12">
        <div className="mb-8">
          <h1 className="text-4xl font-bold mb-2 flex items-center gap-2">
            <TrendingUp className="w-8 h-8" />
            Coin Management
          </h1>
          <p className="text-muted-foreground">Manage cryptocurrency buying prices and selling percentages</p>
        </div>

        <Card className="glass p-6">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Symbol</TableHead>
                <TableHead>Name</TableHead>
                <TableHead>Buying Price (USD)</TableHead>
                <TableHead>Selling Percentage (%)</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {loading ? (
                <TableRow>
                  <TableCell colSpan={6} className="text-center">Loading...</TableCell>
                </TableRow>
              ) : coins.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={6} className="text-center">No coins found</TableCell>
                </TableRow>
              ) : (
                coins.map((coin) => (
                  <TableRow key={coin.id}>
                    <TableCell className="font-bold text-lg">{coin.symbol}</TableCell>
                    <TableCell>{coin.name}</TableCell>
                    <TableCell>
                      <Input
                        type="number"
                        step="0.01"
                        value={coin.buying_price}
                        onChange={(e) => handlePriceChange(coin.id, e.target.value)}
                        className="w-32"
                      />
                    </TableCell>
                    <TableCell>
                      <Input
                        type="number"
                        step="0.1"
                        value={coin.selling_percentage}
                        onChange={(e) => handlePercentageChange(coin.id, e.target.value)}
                        className="w-32"
                      />
                    </TableCell>
                    <TableCell>
                      <Badge variant={coin.is_active ? 'default' : 'secondary'}>
                        {coin.is_active ? 'Active' : 'Inactive'}
                      </Badge>
                    </TableCell>
                    <TableCell>
                      <div className="flex gap-2">
                        <Button
                          size="sm"
                          onClick={() => updateCoin(coin.id, {
                            buying_price: parseFloat(coin.buying_price),
                            selling_percentage: parseFloat(coin.selling_percentage)
                          })}
                        >
                          Save
                        </Button>
                        <Button
                          size="sm"
                          variant={coin.is_active ? 'destructive' : 'default'}
                          onClick={() => updateCoin(coin.id, { is_active: !coin.is_active })}
                        >
                          {coin.is_active ? 'Deactivate' : 'Activate'}
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </Card>

        <Card className="glass p-6 mt-8">
          <h2 className="text-xl font-bold mb-4">How it works</h2>
          <div className="space-y-2 text-muted-foreground">
            <p>• <strong>Buying Price:</strong> The price at which the platform buys cryptocurrency from users</p>
            <p>• <strong>Selling Percentage:</strong> The percentage rate applied when users sell crypto (e.g., 95% means users get 95% of market value)</p>
            <p>• <strong>Status:</strong> Toggle to enable/disable trading for specific coins</p>
          </div>
        </Card>
      </div>
    </div>
  );
};

export default AdminCoins;