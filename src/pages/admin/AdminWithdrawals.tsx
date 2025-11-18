import { useEffect, useState } from "react";
import { Navbar } from "@/components/Navbar";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { ArrowUpRight } from "lucide-react";
import { Textarea } from "@/components/ui/textarea";

const AdminWithdrawals = () => {
  const [requests, setRequests] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchRequests();
  }, []);

  const fetchRequests = async () => {
    const { data, error } = await supabase
      .from('withdrawal_requests')
      .select('*, profiles:user_id (full_name, email)')
      .order('created_at', { ascending: false });

    if (error) {
      toast.error("Failed to fetch withdrawal requests");
    } else {
      setRequests(data || []);
    }
    setLoading(false);
  };

  const updateRequestStatus = async (id: string, status: string, notes?: string) => {
    const { error } = await supabase
      .from('withdrawal_requests')
      .update({
        status,
        admin_notes: notes || null,
        processed_at: new Date().toISOString()
      })
      .eq('id', id);

    if (error) {
      toast.error("Failed to update request");
    } else {
      toast.success(`Request ${status} successfully`);
      fetchRequests();
    }
  };

  const getStatusBadge = (status: string) => {
    const variants: any = {
      pending: "secondary",
      approved: "default",
      completed: "default",
      rejected: "destructive"
    };
    return <Badge variant={variants[status] || "secondary"}>{status}</Badge>;
  };

  const pendingRequests = requests.filter(r => r.status === 'pending');
  const processedRequests = requests.filter(r => r.status !== 'pending');

  return (
    <div className="min-h-screen dark bg-background">
      <Navbar />
      
      <div className="container mx-auto px-4 pt-24 pb-12">
        <div className="mb-8">
          <h1 className="text-4xl font-bold mb-2 flex items-center gap-2">
            <ArrowUpRight className="w-8 h-8" />
            Withdrawal Management
          </h1>
          <p className="text-muted-foreground">Review and process user withdrawal requests</p>
        </div>

        <Tabs defaultValue="pending" className="space-y-6">
          <TabsList>
            <TabsTrigger value="pending">
              Pending ({pendingRequests.length})
            </TabsTrigger>
            <TabsTrigger value="processed">
              Processed ({processedRequests.length})
            </TabsTrigger>
          </TabsList>

          <TabsContent value="pending">
            <Card className="glass p-6">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>User</TableHead>
                    <TableHead>Coin</TableHead>
                    <TableHead>Amount</TableHead>
                    <TableHead>Address</TableHead>
                    <TableHead>Network</TableHead>
                    <TableHead>Date</TableHead>
                    <TableHead>Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {loading ? (
                    <TableRow>
                      <TableCell colSpan={7} className="text-center">Loading...</TableCell>
                    </TableRow>
                  ) : pendingRequests.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={7} className="text-center">No pending requests</TableCell>
                    </TableRow>
                  ) : (
                    pendingRequests.map((req) => (
                      <TableRow key={req.id}>
                        <TableCell>
                          <div>
                            <div className="font-semibold">{req.profiles?.full_name || 'Unknown'}</div>
                            <div className="text-sm text-muted-foreground">{req.profiles?.email}</div>
                          </div>
                        </TableCell>
                        <TableCell className="font-bold">{req.coin_symbol}</TableCell>
                        <TableCell>{parseFloat(req.amount).toFixed(8)}</TableCell>
                        <TableCell className="font-mono text-sm max-w-xs truncate">{req.receiving_address}</TableCell>
                        <TableCell>{req.network || '-'}</TableCell>
                        <TableCell>{new Date(req.created_at).toLocaleDateString()}</TableCell>
                        <TableCell>
                          <div className="flex gap-2">
                            <Button
                              size="sm"
                              onClick={() => updateRequestStatus(req.id, 'completed')}
                            >
                              Approve
                            </Button>
                            <Button
                              size="sm"
                              variant="destructive"
                              onClick={() => {
                                const notes = prompt("Rejection reason:");
                                if (notes) updateRequestStatus(req.id, 'rejected', notes);
                              }}
                            >
                              Reject
                            </Button>
                          </div>
                        </TableCell>
                      </TableRow>
                    ))
                  )}
                </TableBody>
              </Table>
            </Card>
          </TabsContent>

          <TabsContent value="processed">
            <Card className="glass p-6">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>User</TableHead>
                    <TableHead>Coin</TableHead>
                    <TableHead>Amount</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Processed</TableHead>
                    <TableHead>Notes</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {processedRequests.map((req) => (
                    <TableRow key={req.id}>
                      <TableCell>{req.profiles?.full_name || 'Unknown'}</TableCell>
                      <TableCell className="font-bold">{req.coin_symbol}</TableCell>
                      <TableCell>{parseFloat(req.amount).toFixed(8)}</TableCell>
                      <TableCell>{getStatusBadge(req.status)}</TableCell>
                      <TableCell>{new Date(req.processed_at).toLocaleDateString()}</TableCell>
                      <TableCell className="text-sm max-w-xs truncate">{req.admin_notes || '-'}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </Card>
          </TabsContent>
        </Tabs>
      </div>
    </div>
  );
};

export default AdminWithdrawals;