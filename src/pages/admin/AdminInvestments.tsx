import { useEffect, useState } from "react";
import { Navbar } from "@/components/Navbar";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

const AdminInvestments = () => {
  const [pools, setPools] = useState<any[]>([]);
  const [investments, setInvestments] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [newPool, setNewPool] = useState({
    name: "",
    description: "",
    roi_percentage: "",
    duration_days: "",
    min_investment: "",
    max_investment: "",
    risk_level: "medium",
    status: "active"
  });
  const [editingPool, setEditingPool] = useState<any | null>(null);

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    const [poolsRes, investmentsRes] = await Promise.all([
      supabase.from('investment_pools').select('*').order('created_at', { ascending: false }),
      supabase.from('user_investments').select('*, profiles:user_id (full_name), pool:pool_id (name)')
    ]);

    if (poolsRes.error) toast.error("Failed to fetch pools");
    if (investmentsRes.error) toast.error("Failed to fetch investments");

    setPools(poolsRes.data || []);
    setInvestments(investmentsRes.data || []);
    setLoading(false);
  };

  const updatePool = async () => {
    if (!editingPool) return;
    const { id, name, description, roi_percentage, duration_days, min_investment, max_investment, risk_level, status } = editingPool;
    const { error } = await supabase.from('investment_pools').update([{ name, description, roi_percentage: parseFloat(roi_percentage), duration_days: parseInt(duration_days), min_investment: parseFloat(min_investment), max_investment: max_investment ? parseFloat(max_investment) : null, risk_level, status }]).eq('id', id);
    if (error) {
      toast.error('Failed to update pool');
    } else {
      toast.success('Pool updated');
      setEditingPool(null);
      fetchData();
    }
  };

  const deletePool = async (poolId: string) => {
    const ok = window.confirm('Delete this pool? This action cannot be undone.');
    if (!ok) return;
    const { error } = await supabase.from('investment_pools').delete().eq('id', poolId);
    if (error) {
      toast.error('Failed to delete pool');
    } else {
      toast.success('Pool deleted');
      fetchData();
    }
  };

  const createPool = async () => {
    const { error } = await supabase.from('investment_pools').insert([{
      ...newPool,
      roi_percentage: parseFloat(newPool.roi_percentage),
      duration_days: parseInt(newPool.duration_days),
      min_investment: parseFloat(newPool.min_investment),
      max_investment: newPool.max_investment ? parseFloat(newPool.max_investment) : null
    }]);

    if (error) {
      toast.error("Failed to create pool");
    } else {
      toast.success("Pool created successfully");
      setNewPool({
        name: "",
        description: "",
        roi_percentage: "",
        duration_days: "",
        min_investment: "",
        max_investment: "",
        risk_level: "medium",
        status: "active"
      });
      fetchData();
    }
  };

  const updatePoolStatus = async (poolId: string, status: string) => {
    const { error } = await supabase
      .from('investment_pools')
      .update({ status })
      .eq('id', poolId);

    if (error) {
      toast.error("Failed to update pool");
    } else {
      toast.success("Pool updated successfully");
      fetchData();
    }
  };

  return (
    <div className="min-h-screen dark bg-background">
      <Navbar />
      
      <div className="container mx-auto px-4 pt-24 pb-12">
        <div className="mb-8 flex items-center justify-between">
          <div>
            <h1 className="text-4xl font-bold mb-2">Investment Pools</h1>
            <p className="text-muted-foreground">Manage investment pools and user investments</p>
          </div>
          <Dialog>
            <DialogTrigger asChild>
              <Button>Create New Pool</Button>
            </DialogTrigger>
            <DialogContent className="max-w-2xl">
              <DialogHeader>
                <DialogTitle>Create Investment Pool</DialogTitle>
              </DialogHeader>
              <div className="space-y-4">
                <div>
                  <Label>Pool Name</Label>
                  <Input
                    value={newPool.name}
                    onChange={(e) => setNewPool({ ...newPool, name: e.target.value })}
                    placeholder="High Yield Pool"
                  />
                </div>
                <div>
                  <Label>Description</Label>
                  <Textarea
                    value={newPool.description}
                    onChange={(e) => setNewPool({ ...newPool, description: e.target.value })}
                    placeholder="Pool description..."
                  />
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <Label>ROI Percentage</Label>
                    <Input
                      type="number"
                      value={newPool.roi_percentage}
                      onChange={(e) => setNewPool({ ...newPool, roi_percentage: e.target.value })}
                      placeholder="15.5"
                    />
                  </div>
                  <div>
                    <Label>Duration (Days)</Label>
                    <Input
                      type="number"
                      value={newPool.duration_days}
                      onChange={(e) => setNewPool({ ...newPool, duration_days: e.target.value })}
                      placeholder="30"
                    />
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <Label>Min Investment</Label>
                    <Input
                      type="number"
                      value={newPool.min_investment}
                      onChange={(e) => setNewPool({ ...newPool, min_investment: e.target.value })}
                      placeholder="100"
                    />
                  </div>
                  <div>
                    <Label>Max Investment (Optional)</Label>
                    <Input
                      type="number"
                      value={newPool.max_investment}
                      onChange={(e) => setNewPool({ ...newPool, max_investment: e.target.value })}
                      placeholder="10000"
                    />
                  </div>
                </div>
                <div>
                  <Label>Risk Level</Label>
                  <Select value={newPool.risk_level} onValueChange={(value) => setNewPool({ ...newPool, risk_level: value })}>
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="low">Low</SelectItem>
                      <SelectItem value="medium">Medium</SelectItem>
                      <SelectItem value="high">High</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <Button onClick={createPool} className="w-full">Create Pool</Button>
              </div>
            </DialogContent>
          </Dialog>
        </div>

        <div className="space-y-6">
          <Card className="glass p-6">
            <h2 className="text-2xl font-bold mb-4">Investment Pools</h2>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Name</TableHead>
                  <TableHead>ROI</TableHead>
                  <TableHead>Duration</TableHead>
                  <TableHead>Min/Max</TableHead>
                  <TableHead>Risk</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {pools.map((pool) => (
                  <TableRow key={pool.id}>
                    <TableCell className="font-bold">{pool.name}</TableCell>
                    <TableCell>{pool.roi_percentage}%</TableCell>
                    <TableCell>{pool.duration_days} days</TableCell>
                    <TableCell>
                      ${pool.min_investment} - ${pool.max_investment || '∞'}
                    </TableCell>
                    <TableCell className="capitalize">{pool.risk_level}</TableCell>
                    <TableCell className="capitalize">{pool.status}</TableCell>
                    <TableCell>
                      <div className="flex gap-2">
                        {pool.status === 'active' ? (
                          <Button size="sm" variant="destructive" onClick={() => updatePoolStatus(pool.id, 'closed')}>
                            Close
                          </Button>
                        ) : (
                          <Button size="sm" onClick={() => updatePoolStatus(pool.id, 'active')}>
                            Activate
                          </Button>
                        )}
                        <Dialog open={!!editingPool && editingPool.id === pool.id} onOpenChange={(open) => { if (!open) setEditingPool(null); }}>
                          <DialogTrigger asChild>
                            <Button size="sm">Edit</Button>
                          </DialogTrigger>
                          <DialogContent className="max-w-2xl">
                            <DialogHeader>
                              <DialogTitle>Edit Pool</DialogTitle>
                            </DialogHeader>
                            <div className="space-y-4">
                              <div>
                                <Label>Pool Name</Label>
                                <Input value={editingPool?.name || ''} onChange={(e) => setEditingPool({ ...editingPool, name: e.target.value })} />
                              </div>
                              <div>
                                <Label>Description</Label>
                                <Textarea value={editingPool?.description || ''} onChange={(e) => setEditingPool({ ...editingPool, description: e.target.value })} />
                              </div>
                              <div className="grid grid-cols-2 gap-4">
                                <div>
                                  <Label>ROI Percentage</Label>
                                  <Input type="number" value={editingPool?.roi_percentage ?? ''} onChange={(e) => setEditingPool({ ...editingPool, roi_percentage: e.target.value })} />
                                </div>
                                <div>
                                  <Label>Duration (Days)</Label>
                                  <Input type="number" value={editingPool?.duration_days ?? ''} onChange={(e) => setEditingPool({ ...editingPool, duration_days: e.target.value })} />
                                </div>
                              </div>
                              <div className="grid grid-cols-2 gap-4">
                                <div>
                                  <Label>Min Investment</Label>
                                  <Input type="number" value={editingPool?.min_investment ?? ''} onChange={(e) => setEditingPool({ ...editingPool, min_investment: e.target.value })} />
                                </div>
                                <div>
                                  <Label>Max Investment (Optional)</Label>
                                  <Input type="number" value={editingPool?.max_investment ?? ''} onChange={(e) => setEditingPool({ ...editingPool, max_investment: e.target.value })} />
                                </div>
                              </div>
                              <div>
                                <Label>Risk Level</Label>
                                <Select value={editingPool?.risk_level || 'medium'} onValueChange={(value) => setEditingPool({ ...editingPool, risk_level: value })}>
                                  <SelectTrigger>
                                    <SelectValue />
                                  </SelectTrigger>
                                  <SelectContent>
                                    <SelectItem value="low">Low</SelectItem>
                                    <SelectItem value="medium">Medium</SelectItem>
                                    <SelectItem value="high">High</SelectItem>
                                  </SelectContent>
                                </Select>
                              </div>
                              <div className="flex gap-2">
                                <Button onClick={updatePool} className="bg-gradient-primary">Save</Button>
                                <Button variant="outline" onClick={() => setEditingPool(null)}>Cancel</Button>
                                <Button variant="destructive" onClick={() => deletePool(pool.id)}>Delete</Button>
                              </div>
                            </div>
                          </DialogContent>
                        </Dialog>
                        <Button size="sm" variant="ghost" onClick={() => setEditingPool(pool)}>Quick Edit</Button>
                        <Button size="sm" variant="destructive" onClick={() => deletePool(pool.id)}>Delete</Button>
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </Card>

          <Card className="glass p-6">
            <h2 className="text-2xl font-bold mb-4">User Investments</h2>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>User</TableHead>
                  <TableHead>Pool</TableHead>
                  <TableHead>Amount</TableHead>
                  <TableHead>Expected Return</TableHead>
                  <TableHead>Maturity Date</TableHead>
                  <TableHead>Status</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {investments.map((inv) => (
                  <TableRow key={inv.id}>
                    <TableCell>{inv.profiles?.full_name || 'Unknown'}</TableCell>
                    <TableCell>{inv.pool?.name || 'N/A'}</TableCell>
                    <TableCell>${parseFloat(inv.amount).toFixed(2)}</TableCell>
                    <TableCell>${parseFloat(inv.expected_return).toFixed(2)}</TableCell>
                    <TableCell>{new Date(inv.maturity_date).toLocaleDateString()}</TableCell>
                    <TableCell className="capitalize">{inv.status}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </Card>
        </div>
      </div>
    </div>
  );
};

export default AdminInvestments;
