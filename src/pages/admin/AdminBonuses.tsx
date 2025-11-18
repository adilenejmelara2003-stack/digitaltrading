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
import { Badge } from "@/components/ui/badge";

const AdminBonuses = () => {
  const [bonuses, setBonuses] = useState<any[]>([]);
  const [userBonuses, setUserBonuses] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [newBonus, setNewBonus] = useState({
    name: "",
    description: "",
    bonus_type: "signup",
    amount: "",
    valid_from: "",
    valid_until: "",
    requirements: ""
  });

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    const [bonusesRes, userBonusesRes] = await Promise.all([
      supabase.from('bonuses').select('*').order('created_at', { ascending: false }),
      supabase.from('user_bonuses').select('*, profiles:user_id (full_name), bonus:bonus_id (name, bonus_type)').order('created_at', { ascending: false })
    ]);

    if (bonusesRes.error) toast.error("Failed to fetch bonuses");
    if (userBonusesRes.error) toast.error("Failed to fetch user bonuses");

    setBonuses(bonusesRes.data || []);
    setUserBonuses(userBonusesRes.data || []);
    setLoading(false);
  };

  const createBonus = async () => {
    if (!newBonus.name || !newBonus.amount) {
      toast.error("Please fill in name and amount");
      return;
    }

    let requirements = null;
    if (newBonus.requirements && newBonus.requirements.trim()) {
      try {
        requirements = JSON.parse(newBonus.requirements);
      } catch (e) {
        toast.error("Invalid JSON in requirements field");
        return;
      }
    }

    const { error } = await supabase.from('bonuses').insert([{
      name: newBonus.name,
      description: newBonus.description,
      bonus_type: newBonus.bonus_type,
      amount: parseFloat(newBonus.amount),
      valid_from: newBonus.valid_from || new Date().toISOString(),
      valid_until: newBonus.valid_until || null,
      requirements: requirements
    }]);

    if (error) {
      toast.error("Failed to create bonus");
      console.error(error);
    } else {
      toast.success("Bonus created successfully");
      setNewBonus({
        name: "",
        description: "",
        bonus_type: "signup",
        amount: "",
        valid_from: "",
        valid_until: "",
        requirements: ""
      });
      fetchData();
    }
  };

  const toggleBonusStatus = async (bonusId: string, isActive: boolean) => {
    const { error } = await supabase
      .from('bonuses')
      .update({ is_active: !isActive })
      .eq('id', bonusId);

    if (error) {
      toast.error("Failed to update bonus");
    } else {
      toast.success("Bonus updated successfully");
      fetchData();
    }
  };

  const creditBonus = async (userBonusId: string) => {
    const { error } = await supabase
      .from('user_bonuses')
      .update({ 
        status: 'credited',
        credited_at: new Date().toISOString()
      })
      .eq('id', userBonusId);

    if (error) {
      toast.error("Failed to credit bonus");
    } else {
      toast.success("Bonus credited successfully");
      fetchData();
    }
  };

  return (
    <div className="min-h-screen dark bg-background">
      <Navbar />
      
      <div className="container mx-auto px-4 pt-24 pb-12">
        <div className="mb-8 flex items-center justify-between">
          <div>
            <h1 className="text-4xl font-bold mb-2 text-foreground">Bonuses Management</h1>
            <p className="text-muted-foreground">Create and manage platform bonuses</p>
          </div>
          <Dialog>
            <DialogTrigger asChild>
              <Button className="bg-gradient-primary hover:opacity-90">Create Bonus</Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle className="text-foreground">Create New Bonus</DialogTitle>
              </DialogHeader>
              <div className="space-y-4">
                <div>
                  <Label>Bonus Name</Label>
                  <Input
                    value={newBonus.name}
                    onChange={(e) => setNewBonus({ ...newBonus, name: e.target.value })}
                    placeholder="Welcome Bonus"
                  />
                </div>
                <div>
                  <Label>Description</Label>
                  <Textarea
                    value={newBonus.description}
                    onChange={(e) => setNewBonus({ ...newBonus, description: e.target.value })}
                    placeholder="Bonus description..."
                  />
                </div>
                <div>
                  <Label>Bonus Type</Label>
                  <Select value={newBonus.bonus_type} onValueChange={(value) => setNewBonus({ ...newBonus, bonus_type: value })}>
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="signup">Signup</SelectItem>
                      <SelectItem value="deposit">Deposit</SelectItem>
                      <SelectItem value="referral">Referral</SelectItem>
                      <SelectItem value="trading">Trading</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div>
                  <Label>Amount ($)</Label>
                  <Input
                    type="number"
                    value={newBonus.amount}
                    onChange={(e) => setNewBonus({ ...newBonus, amount: e.target.value })}
                    placeholder="50"
                  />
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <Label>Valid From</Label>
                    <Input
                      type="datetime-local"
                      value={newBonus.valid_from}
                      onChange={(e) => setNewBonus({ ...newBonus, valid_from: e.target.value })}
                    />
                  </div>
                  <div>
                    <Label>Valid Until</Label>
                    <Input
                      type="datetime-local"
                      value={newBonus.valid_until}
                      onChange={(e) => setNewBonus({ ...newBonus, valid_until: e.target.value })}
                    />
                  </div>
                </div>
                <div>
                  <Label>Requirements (JSON)</Label>
                  <Textarea
                    value={newBonus.requirements}
                    onChange={(e) => setNewBonus({ ...newBonus, requirements: e.target.value })}
                    placeholder='{"min_deposit": 100}'
                  />
                </div>
                <Button onClick={createBonus} className="w-full bg-gradient-primary hover:opacity-90">Create Bonus</Button>
              </div>
            </DialogContent>
          </Dialog>
        </div>

        <div className="grid gap-6">
          <Card className="glass p-6 border border-border/50">
            <h2 className="text-2xl font-bold mb-4 text-foreground">Bonus Programs</h2>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Name</TableHead>
                  <TableHead>Type</TableHead>
                  <TableHead>Amount</TableHead>
                  <TableHead>Valid Period</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {bonuses.map((bonus) => (
                  <TableRow key={bonus.id}>
                    <TableCell className="font-bold">{bonus.name}</TableCell>
                    <TableCell className="capitalize">{bonus.bonus_type}</TableCell>
                    <TableCell>${parseFloat(bonus.amount).toFixed(2)}</TableCell>
                    <TableCell>
                      {new Date(bonus.valid_from).toLocaleDateString()} - 
                      {bonus.valid_until ? new Date(bonus.valid_until).toLocaleDateString() : 'Ongoing'}
                    </TableCell>
                    <TableCell>
                      <Badge variant={bonus.is_active ? 'default' : 'secondary'}>
                        {bonus.is_active ? 'Active' : 'Inactive'}
                      </Badge>
                    </TableCell>
                    <TableCell>
                      <Button
                        size="sm"
                        variant={bonus.is_active ? 'destructive' : 'default'}
                        onClick={() => toggleBonusStatus(bonus.id, bonus.is_active)}
                      >
                        {bonus.is_active ? 'Deactivate' : 'Activate'}
                      </Button>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </Card>

          <Card className="glass p-6 border border-border/50">
            <h2 className="text-2xl font-bold mb-4 text-foreground">User Bonuses</h2>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>User</TableHead>
                  <TableHead>Bonus</TableHead>
                  <TableHead>Type</TableHead>
                  <TableHead>Amount</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Created</TableHead>
                  <TableHead>Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {userBonuses.map((ub) => (
                  <TableRow key={ub.id}>
                    <TableCell>{ub.profiles?.full_name || 'Unknown'}</TableCell>
                    <TableCell>{ub.bonus?.name || 'N/A'}</TableCell>
                    <TableCell className="capitalize">{ub.bonus?.bonus_type}</TableCell>
                    <TableCell>${parseFloat(ub.amount).toFixed(2)}</TableCell>
                    <TableCell>
                      <Badge variant={ub.status === 'credited' ? 'default' : ub.status === 'expired' ? 'destructive' : 'secondary'}>
                        {ub.status}
                      </Badge>
                    </TableCell>
                    <TableCell>{new Date(ub.created_at).toLocaleDateString()}</TableCell>
                    <TableCell>
                      {ub.status === 'pending' && (
                        <Button size="sm" onClick={() => creditBonus(ub.id)}>
                          Credit
                        </Button>
                      )}
                    </TableCell>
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

export default AdminBonuses;
