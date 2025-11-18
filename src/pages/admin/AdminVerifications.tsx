import { useEffect, useState } from "react";
import { Navbar } from "@/components/Navbar";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Shield } from "lucide-react";
import { useAuth } from "@/contexts/AuthContext";

const AdminVerifications = () => {
  const { user } = useAuth();
  const [submissions, setSubmissions] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchSubmissions();
  }, []);

  const fetchSubmissions = async () => {
    const { data, error } = await supabase
      .from('kyc_submissions')
      .select('*, profiles:user_id (full_name, email), kyc_forms:form_id (name)')
      .order('created_at', { ascending: false });

    if (error) {
      toast.error("Failed to fetch submissions");
    } else {
      setSubmissions(data || []);
    }
    setLoading(false);
  };

  const updateSubmissionStatus = async (submissionId: string, userId: string, status: string, notes?: string) => {
    // Update submission
    const { error: subError } = await supabase
      .from('kyc_submissions')
      .update({
        status,
        admin_notes: notes || null,
        reviewed_by: user!.id,
        reviewed_at: new Date().toISOString()
      })
      .eq('id', submissionId);

    if (subError) {
      toast.error("Failed to update submission");
      return;
    }

    // Update user's KYC status in profile
    const { error: profileError } = await supabase
      .from('profiles')
      .update({ kyc_status: status })
      .eq('id', userId);

    if (profileError) {
      toast.error("Failed to update user profile");
    } else {
      toast.success(`KYC ${status} successfully`);
      fetchSubmissions();
    }
  };

  const getStatusBadge = (status: string) => {
    const variants: any = {
      pending: "secondary",
      approved: "default",
      rejected: "destructive"
    };
    return <Badge variant={variants[status] || "secondary"}>{status}</Badge>;
  };

  const pendingSubmissions = submissions.filter(s => s.status === 'pending');
  const processedSubmissions = submissions.filter(s => s.status !== 'pending');

  return (
    <div className="min-h-screen dark bg-background">
      <Navbar />
      
      <div className="container mx-auto px-4 pt-24 pb-12">
        <div className="mb-8">
          <h1 className="text-4xl font-bold mb-2 flex items-center gap-2">
            <Shield className="w-8 h-8" />
            KYC Verifications
          </h1>
          <p className="text-muted-foreground">Review and approve user identity verification submissions</p>
        </div>

        <Tabs defaultValue="pending" className="space-y-6">
          <TabsList>
            <TabsTrigger value="pending">
              Pending Review ({pendingSubmissions.length})
            </TabsTrigger>
            <TabsTrigger value="processed">
              Processed ({processedSubmissions.length})
            </TabsTrigger>
          </TabsList>

          <TabsContent value="pending">
            <Card className="glass p-6">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>User</TableHead>
                    <TableHead>Form Type</TableHead>
                    <TableHead>Submitted Data</TableHead>
                    <TableHead>Date</TableHead>
                    <TableHead>Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {loading ? (
                    <TableRow>
                      <TableCell colSpan={5} className="text-center">Loading...</TableCell>
                    </TableRow>
                  ) : pendingSubmissions.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={5} className="text-center">No pending submissions</TableCell>
                    </TableRow>
                  ) : (
                    pendingSubmissions.map((sub) => (
                      <TableRow key={sub.id}>
                        <TableCell>
                          <div>
                            <div className="font-semibold">{sub.profiles?.full_name || 'Unknown'}</div>
                            <div className="text-sm text-muted-foreground">{sub.profiles?.email}</div>
                          </div>
                        </TableCell>
                        <TableCell>{sub.kyc_forms?.name || 'Unknown Form'}</TableCell>
                        <TableCell>
                          <div className="text-sm space-y-1 max-w-md">
                            {Object.entries(sub.submission_data || {}).map(([key, value]) => (
                              <div key={key}>
                                <span className="font-semibold">{key}:</span> {String(value)}
                              </div>
                            ))}
                          </div>
                        </TableCell>
                        <TableCell>{new Date(sub.created_at).toLocaleDateString()}</TableCell>
                        <TableCell>
                          <div className="flex gap-2">
                            <Button
                              size="sm"
                              onClick={() => updateSubmissionStatus(sub.id, sub.user_id, 'approved')}
                            >
                              Approve
                            </Button>
                            <Button
                              size="sm"
                              variant="destructive"
                              onClick={() => {
                                const notes = prompt("Rejection reason:");
                                if (notes) updateSubmissionStatus(sub.id, sub.user_id, 'rejected', notes);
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
                    <TableHead>Form Type</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Reviewed</TableHead>
                    <TableHead>Admin Notes</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {processedSubmissions.map((sub) => (
                    <TableRow key={sub.id}>
                      <TableCell>{sub.profiles?.full_name || 'Unknown'}</TableCell>
                      <TableCell>{sub.kyc_forms?.name || 'Unknown Form'}</TableCell>
                      <TableCell>{getStatusBadge(sub.status)}</TableCell>
                      <TableCell>
                        {sub.reviewed_at ? new Date(sub.reviewed_at).toLocaleDateString() : '-'}
                      </TableCell>
                      <TableCell className="text-sm max-w-xs truncate">{sub.admin_notes || '-'}</TableCell>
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

export default AdminVerifications;