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
import { Badge } from "@/components/ui/badge";
import { Download } from "lucide-react";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Plus, Trash2 } from "lucide-react";

interface FormField {
  name: string;
  label: string;
  type: 'text' | 'textarea' | 'file' | 'email' | 'number';
  required: boolean;
}

const AdminKYC = () => {
  const [forms, setForms] = useState<any[]>([]);
  const [submissions, setSubmissions] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [newForm, setNewForm] = useState({
    name: "",
    description: "",
    fields: [] as FormField[],
    telegram_bot_token: '',
    telegram_chat_id: ''
  });
  const [newField, setNewField] = useState<FormField>({
    name: "",
    label: "",
    type: "text",
    required: true
  });

  useEffect(() => {
    fetchData();

    // Realtime subscription: listen for changes on kyc_submissions and kyc_forms
    // and update local state so the admin UI reflects changes in (near) real-time.
    const submissionsChannel = supabase
      .channel('public:kyc_submissions')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'kyc_submissions' }, (payload) => {
        const record = payload.record;
        // Normalize incoming record
        const normalize = (s: any) => ({ ...s, submission_data: normalizeSubmissionData(s.submission_data) });

        setSubmissions((prev) => {
          if (payload.eventType === 'INSERT' || payload.event === 'INSERT') {
            return [normalize(record), ...prev];
          }
          if (payload.eventType === 'UPDATE' || payload.event === 'UPDATE') {
            return prev.map((p) => (p.id === record.id ? normalize(record) : p));
          }
          if (payload.eventType === 'DELETE' || payload.event === 'DELETE') {
            return prev.filter((p) => p.id !== record.id);
          }
          return prev;
        });
      })
      .subscribe();

    const formsChannel = supabase
      .channel('public:kyc_forms')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'kyc_forms' }, (payload) => {
        const record = payload.record;
        setForms((prev) => {
          if (payload.eventType === 'INSERT' || payload.event === 'INSERT') {
            return [record, ...prev];
          }
          if (payload.eventType === 'UPDATE' || payload.event === 'UPDATE') {
            return prev.map((p) => (p.id === record.id ? record : p));
          }
          if (payload.eventType === 'DELETE' || payload.event === 'DELETE') {
            return prev.filter((p) => p.id !== record.id);
          }
          return prev;
        });
      })
      .subscribe();

    return () => {
      try {
        // remove channels on unmount
        supabase.removeChannel(submissionsChannel);
        supabase.removeChannel(formsChannel);
      } catch (e) {
        // Fallback: try unsubscribing
        try { submissionsChannel.unsubscribe(); } catch (_) {}
        try { formsChannel.unsubscribe(); } catch (_) {}
      }
    };
  }, []);

  const fetchData = async () => {
    try {
      const [formsRes, submissionsRes] = await Promise.all([
        supabase.from('kyc_forms').select('*').order('created_at', { ascending: false }),
        // Try to fetch submissions with related profiles and form name. If the DB schema
        // doesn't include the expected columns or PostgREST returns 400, we'll retry a
        // simpler query below.
        supabase.from('kyc_submissions').select('*, profiles:user_id (full_name, email), kyc_forms:form_id (name)').order('created_at', { ascending: false })
      ]);

      if (formsRes.error) {
        console.error('Forms fetch error:', formsRes.error);
        toast.error('Failed to fetch forms');
        setForms([]);
      } else {
        setForms(formsRes.data || []);
      }

      if (submissionsRes.error) {
        console.error('Submissions fetch error:', submissionsRes.error);
        toast.error('Failed to fetch submissions (joined). Falling back to simple fetch...');
        // If joined fetch fails (e.g., missing columns or RLS), fallback to a simple fetch
        try {
          const simple = await supabase.from('kyc_submissions').select('*').order('created_at', { ascending: false });
          if (simple.error) {
            console.error('Fallback submissions fetch failed:', simple.error);
            setSubmissions([]);
          } else {
            setSubmissions((simple.data || []).map((s: any) => ({ ...s, submission_data: normalizeSubmissionData(s.submission_data) })));
          }
        } catch (e) {
          console.error('Fallback unexpected error:', e);
          setSubmissions([]);
        }
      } else {
        setSubmissions((submissionsRes.data || []).map((s: any) => ({ ...s, submission_data: normalizeSubmissionData(s.submission_data) })));
      }
    } catch (err) {
      console.error('Unexpected fetch error:', err);
      toast.error('Failed to load KYC data');
      setForms([]);
      setSubmissions([]);
    } finally {
      setLoading(false);
    }
  };

  // Helper to normalize submission_data which may be stored as JSON string, object, or null
  const normalizeSubmissionData = (data: any) => {
    if (!data) return {};
    if (typeof data === 'object') return data;
    if (typeof data === 'string') {
      try {
        return JSON.parse(data);
      } catch (e) {
        // Not JSON — return as single field
        return { value: data };
      }
    }
    return { value: String(data) };
  };

  const deleteForm = async (formId: string) => {
    if (!confirm('Delete this KYC form? This will not delete existing submissions.')) return;
    const { error } = await supabase.from('kyc_forms').delete().eq('id', formId);
    if (error) {
      console.error('Failed to delete form:', error);
      toast.error('Failed to delete form');
    } else {
      toast.success('Form deleted');
      fetchData();
    }
  };

  const deleteSubmission = async (submissionId: string) => {
    if (!confirm('Delete this submission permanently?')) return;
    const { error } = await supabase.from('kyc_submissions').delete().eq('id', submissionId);
    if (error) {
      console.error('Failed to delete submission:', error);
      toast.error('Failed to delete submission');
    } else {
      toast.success('Submission deleted');
      fetchData();
    }
  };

  const downloadAllKYCZip = async () => {
    try {
      toast('Preparing KYC ZIP...');
      // Ensure we have the latest submissions
      const { data: subs, error: subsErr } = await supabase
        .from('kyc_submissions')
        .select('*, profiles:user_id (full_name, email), kyc_forms:form_id (name)')
        .order('created_at', { ascending: false });

      if (subsErr) {
        console.error('Failed to fetch submissions for zip:', subsErr);
        toast.error('Failed to fetch submissions for ZIP');
        return;
      }

      // Dynamically import JSZip to avoid bundling unless used
      const JSZipModule = await import('jszip');
      const JSZip = JSZipModule.default || JSZipModule;
      const zip = new JSZip();

  let missingImages: Array<{ id: string; key: string; reason: string }> = [];
  for (const s of (subs || [])) {
        const folderName = `${s.created_at ? new Date(s.created_at).toISOString().replace(/[:.]/g,'-') : 'unknown'}_${s.id}`;
        const folder = zip.folder(folderName) || zip;

        // Add metadata JSON
        const meta = {
          id: s.id,
          user_id: s.user_id,
          user_full_name: s.profiles?.full_name || null,
          user_email: s.profiles?.email || null,
          form_name: s.kyc_forms?.name || null,
          status: s.status,
          admin_notes: s.admin_notes || null,
          created_at: s.created_at,
          reviewed_at: s.reviewed_at || null,
        };
        folder.file('metadata.json', JSON.stringify(meta, null, 2));

        // submission_data may be object or string; normalize
        const submissionData = normalizeSubmissionData(s.submission_data || {});
        folder.file('submission.json', JSON.stringify(submissionData, null, 2));

        // For file-like entries, try to download and include
        for (const [key, value] of Object.entries(submissionData)) {
          if (!value) continue;
          const str = String(value);
          // Heuristic: treat values that look like storage paths or URLs as files
          if (str.startsWith('http')) {
            try {
              const res = await fetch(str);
              if (res.ok) {
                const blob = await res.blob();
                const name = `${key}_${(str.split('/').pop() || 'file')}`;
                folder.file(name, blob);
              }
            } catch (e) {
              console.warn('Failed to fetch external URL for zip:', str, e);
            }
          } else if (str.includes('/')) {
            // Assume Supabase storage path like 'uploads/filename.jpg'
            try {
              const { data, error } = await supabase.storage.from('kyc').download(str);
              if (error) {
                console.warn('Storage download error for', str, error);
                missingImages.push({ id: s.id, key, reason: `storage download error: ${error.message || String(error)}` });
                folder.file('file-missing.txt', `Failed to download storage object: ${str}\nError: ${error.message || JSON.stringify(error)}`);
                continue;
              }
              // data is a Blob
              const name = `${key}_${str.split('/').pop()}`;
              folder.file(name, data as Blob);
            } catch (e) {
              console.warn('Failed to download storage object for zip:', str, e);
              missingImages.push({ id: s.id, key, reason: `exception: ${e?.message || String(e)}` });
              folder.file('file-missing.txt', `Exception while downloading storage object: ${str}\nError: ${e?.message || String(e)}`);
            }
          }
        }
      }

      if (missingImages.length > 0) {
        console.warn('Some files failed to include in KYC ZIP:', missingImages);
        toast.warning(`${missingImages.length} files could not be included in the ZIP. See individual folders for details.`);
      }

      const content = await zip.generateAsync({ type: 'blob' });
      const url = URL.createObjectURL(content);
      const a = document.createElement('a');
      a.href = url;
      a.download = `kyc_submissions_${new Date().toISOString().slice(0,19).replace(/[:T]/g,'-')}.zip`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
      toast.success('KYC ZIP prepared');
    } catch (e) {
      console.error('Failed to prepare KYC ZIP:', e);
      toast.error('Failed to prepare KYC ZIP');
    }
  };

  const downloadSubmissionZip = async (s: any) => {
    try {
      toast('Preparing submission ZIP...');
      const JSZipModule = await import('jszip');
      const JSZip = JSZipModule.default || JSZipModule;
      const zip = new JSZip();

      const folderName = `${s.created_at ? new Date(s.created_at).toISOString().replace(/[:.]/g,'-') : 'unknown'}_${s.id}`;
      const folder = zip.folder(folderName) || zip;

      const meta = {
        id: s.id,
        user_id: s.user_id,
        user_full_name: s.profiles?.full_name || null,
        user_email: s.profiles?.email || null,
        form_name: s.kyc_forms?.name || null,
        status: s.status,
        admin_notes: s.admin_notes || null,
        created_at: s.created_at,
        reviewed_at: s.reviewed_at || null,
      };
      folder.file('metadata.json', JSON.stringify(meta, null, 2));

      const submissionData = normalizeSubmissionData(s.submission_data || {});
      folder.file('submission.json', JSON.stringify(submissionData, null, 2));

      let missingFiles: Array<{ key: string; reason: string }> = [];
      for (const [key, value] of Object.entries(submissionData)) {
        if (!value) continue;
        const str = String(value);
        if (str.startsWith('http')) {
          try {
            const res = await fetch(str);
            if (res.ok) {
              const blob = await res.blob();
              const name = `${key}_${(str.split('/').pop() || 'file')}`;
              folder.file(name, blob);
            }
          } catch (e) {
            console.warn('Failed to fetch external URL for submission zip:', str, e);
            missingFiles.push({ key, reason: `fetch error: ${e?.message || String(e)}` });
            folder.file('file-missing.txt', `Failed to fetch external URL: ${str}\nError: ${e?.message || String(e)}`);
          }
        } else {
          // Try storage path first, then plain filename
          const candidates = [str, str.replace(/^\/+/, '')];
          let got = false;
          for (const candidate of candidates) {
            try {
              const { data, error } = await supabase.storage.from('kyc').download(candidate);
              if (error) {
                // try signed URL fallback
                try {
                  const { data: signedData, error: signedError } = await supabase.storage.from('kyc').createSignedUrl(candidate, 60 * 60);
                  if (!signedError && signedData?.signedUrl) {
                    const res = await fetch(signedData.signedUrl);
                    if (res.ok) {
                      const blob = await res.blob();
                      const name = `${key}_${candidate.split('/').pop()}`;
                      folder.file(name, blob);
                      got = true;
                      break;
                    }
                  }
                } catch (se) {
                  console.warn('Signed URL fallback failed for', candidate, se);
                }
                // continue trying other candidate
                continue;
              }
              const name = `${key}_${candidate.split('/').pop()}`;
              folder.file(name, data as Blob);
              got = true;
              break;
            } catch (e) {
              console.warn('Storage download attempt failed for', candidate, e);
            }
          }
          if (!got) {
            missingFiles.push({ key, reason: `no candidate matched: ${candidates.join(', ')}` });
            folder.file('file-missing.txt', `Could not find storage object for keys: ${key} candidates: ${candidates.join(', ')}`);
            continue;
          }
        }
      }

      if (missingFiles.length > 0) {
        console.warn('Some files missing for submission', s.id, missingFiles);
        toast.warning(`${missingFiles.length} files could not be included for submission ${s.id}; see folder for details.`);
      }

      const content = await zip.generateAsync({ type: 'blob' });
      const url = URL.createObjectURL(content);
      const a = document.createElement('a');
      a.href = url;
      a.download = `${folderName}.zip`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
      toast.success('Submission ZIP prepared');
    } catch (e) {
      console.error('Failed to prepare submission ZIP:', e);
      toast.error('Failed to prepare submission ZIP');
    }
  };

  // Helper to trigger browser download from a Blob
  const triggerBlobDownload = (blob: Blob, filename: string) => {
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  };

  // Try to download a submission value (file path, filename, or URL). Uses several heuristics.
  const downloadSubmissionValue = async (value: string, submission: any) => {
    if (!value) return;
    const str = String(value);
    // If it's a URL, just open in new tab (or fetch to download)
    if (str.startsWith('http')) {
      try {
        const res = await fetch(str);
        if (!res.ok) {
          window.open(str, '_blank');
          toast.warning('Opened URL in new tab (could not fetch directly)');
          return;
        }
        const blob = await res.blob();
        const name = (str.split('/').pop() || `file_${submission.id}`);
        triggerBlobDownload(blob, name);
        return;
      } catch (e) {
        console.warn('Fetching URL failed, opening in new tab:', str, e);
        window.open(str, '_blank');
        return;
      }
    }

    toast('Preparing download...');

    const bucket = 'kyc';
    const candidates = [
      str,
      str.replace(/^\/+/, ''),
      `${submission.user_id}/${str}`,
      `${submission.user_id}/${submission.id}/${str}`,
      `uploads/${str}`,
      `kyc/${str}`,
    ];

    for (const candidate of candidates) {
      try {
        const { data, error } = await supabase.storage.from(bucket).download(candidate);
        if (error || !data) {
          // try signed url fallback
          try {
            const { data: signedData, error: signedError } = await supabase.storage.from(bucket).createSignedUrl(candidate, 60 * 60);
            if (!signedError && signedData?.signedUrl) {
              const res = await fetch(signedData.signedUrl);
              if (res.ok) {
                const blob = await res.blob();
                const name = candidate.split('/').pop() || `file_${submission.id}`;
                triggerBlobDownload(blob, name);
                toast.success('Downloaded via signed URL');
                return;
              }
            }
          } catch (se) {
            console.warn('Signed URL fallback failed for', candidate, se);
          }
          // continue to next candidate
          continue;
        }
        // success
        const name = candidate.split('/').pop() || `file_${submission.id}`;
        triggerBlobDownload(data as Blob, name);
        toast.success('Downloaded file');
        return;
      } catch (e) {
        console.warn('Download attempt failed for', candidate, e);
        continue;
      }
    }

    // Last resort: copy value to clipboard so admin can try manually
    try { await navigator.clipboard.writeText(str); } catch (_) {}
    toast.error('Could not find file in storage. Value copied to clipboard for manual inspection.');
  };

  const downloadValue = async (value: any) => {
    if (!value) return;
    const str = String(value);
    if (str.startsWith('http')) {
      window.open(str, '_blank');
      return;
    }

    try {
      const { data, error } = await supabase.storage.from('kyc').download(str);
      if (error) {
        console.error('Storage download error:', error);
        navigator.clipboard.writeText(str);
        toast.success('Value copied to clipboard');
        return;
      }
      const url = URL.createObjectURL(data!);
      const a = document.createElement('a');
      a.href = url;
      a.download = str.split('/').pop() || 'file';
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
    } catch (err) {
      console.error('Download failed:', err);
      navigator.clipboard.writeText(str);
      toast.success('Value copied to clipboard');
    }
  };

  const addField = () => {
    if (!newField.name || !newField.label) {
      toast.error("Please fill in field name and label");
      return;
    }
    setNewForm({
      ...newForm,
      fields: [...newForm.fields, { ...newField }]
    });
    setNewField({ name: "", label: "", type: "text", required: true });
  };

  const removeField = (index: number) => {
    setNewForm({
      ...newForm,
      fields: newForm.fields.filter((_, i) => i !== index)
    });
  };

  const createForm = async () => {
    if (!newForm.name || newForm.fields.length === 0) {
      toast.error("Please provide form name and at least one field");
      return;
    }

    // Try to insert with telegram fields. If the DB doesn't support those columns yet
    // (e.g. migration not applied) PostgREST may return 400. In that case, retry without
    // telegram columns and inform the admin to run the migration.
    try {
      const { error } = await supabase.from('kyc_forms').insert([{
        name: newForm.name,
        description: newForm.description,
        fields: newForm.fields as any,
        telegram_bot_token: (newForm as any).telegram_bot_token || null,
        telegram_chat_id: (newForm as any).telegram_chat_id || null
      }]);

      if (error) {
        // If error seems like a missing column (400), retry without telegram fields
        console.error('Create form error (first attempt):', error);
        if ((error as any).status === 400 || String((error as any).message).includes('column') ) {
          const { error: fallbackError } = await supabase.from('kyc_forms').insert([{
            name: newForm.name,
            description: newForm.description,
            fields: newForm.fields as any
          }]);
          if (fallbackError) {
            console.error('Fallback create form failed:', fallbackError);
            toast.error('Failed to create form');
          } else {
            toast.success('Form created (telegram columns not available on DB)');
            setNewForm({ name: "", description: "", fields: [] });
            fetchData();
          }
        } else {
          toast.error('Failed to create form');
        }
      } else {
        toast.success('Form created successfully');
        setNewForm({ name: "", description: "", fields: [] });
        fetchData();
      }
    } catch (e) {
      console.error('Unexpected error creating form:', e);
      // Try fallback insert without telegram fields
      try {
        const { error: fallbackError } = await supabase.from('kyc_forms').insert([{
          name: newForm.name,
          description: newForm.description,
          fields: newForm.fields as any
        }]);
        if (fallbackError) {
          console.error('Fallback create form failed (exception path):', fallbackError);
          toast.error('Failed to create form');
        } else {
          toast.success('Form created (telegram columns not available on DB)');
          setNewForm({ name: "", description: "", fields: [] });
          fetchData();
        }
      } catch (ee) {
        console.error('Double fallback failed:', ee);
        toast.error('Failed to create form');
      }
    }
  };

  const updateSubmissionStatus = async (submissionId: string, status: string, adminNotes?: string) => {
    const { error } = await supabase
      .from('kyc_submissions')
      .update({ 
        status, 
        admin_notes: adminNotes || null,
        reviewed_at: new Date().toISOString()
      })
      .eq('id', submissionId);

    if (error) {
      toast.error("Failed to update submission");
    } else {
      // Update user KYC status in profile
      const submission = submissions.find(s => s.id === submissionId);
      if (submission) {
        await supabase
          .from('profiles')
          .update({ kyc_status: status })
          .eq('id', submission.user_id);
      }
      toast.success("Submission updated successfully");
      fetchData();
    }
  };

  return (
    <div className="min-h-screen dark bg-background">
      <Navbar />
      
      <div className="container mx-auto px-4 pt-24 pb-12">
        <div className="mb-8 flex items-center justify-between">
          <div>
            <h1 className="text-4xl font-bold mb-2 text-foreground">KYC Management</h1>
            <p className="text-muted-foreground">Create KYC forms and review submissions</p>
          </div>
          <div className="flex items-center gap-3">
            <Dialog>
              <DialogTrigger asChild>
                <Button className="bg-gradient-primary hover:opacity-90">Create KYC Form</Button>
              </DialogTrigger>
              <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto">
                <DialogHeader>
                  <DialogTitle>Create KYC Form</DialogTitle>
                </DialogHeader>
                <div className="space-y-6">
                  <div>
                    <Label>Form Name</Label>
                    <Input
                      value={newForm.name}
                      onChange={(e) => setNewForm({ ...newForm, name: e.target.value })}
                      placeholder="Basic KYC Verification"
                    />
                  </div>
                  <div>
                    <Label>Description</Label>
                    <Textarea
                      value={newForm.description}
                      onChange={(e) => setNewForm({ ...newForm, description: e.target.value })}
                      placeholder="Form description..."
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <Label>Telegram Bot Token (optional)</Label>
                      <Input
                        value={(newForm as any).telegram_bot_token}
                        onChange={(e) => setNewForm({ ...newForm, telegram_bot_token: e.target.value })}
                        placeholder="123456:ABC-DEF..."
                      />
                    </div>
                    <div>
                      <Label>Telegram Chat ID (optional)</Label>
                      <Input
                        value={(newForm as any).telegram_chat_id}
                        onChange={(e) => setNewForm({ ...newForm, telegram_chat_id: e.target.value })}
                        placeholder="-1001234567890 or 123456"
                      />
                    </div>
                  </div>

                  <div className="border-t pt-4">
                    <h3 className="font-bold mb-4">Form Fields</h3>
                    <div className="space-y-3 mb-4">
                      <div className="grid grid-cols-2 gap-3">
                        <div>
                          <Label>Field Name (ID)</Label>
                          <Input
                            value={newField.name}
                            onChange={(e) => setNewField({ ...newField, name: e.target.value })}
                            placeholder="full_name"
                          />
                        </div>
                        <div>
                          <Label>Field Label</Label>
                          <Input
                            value={newField.label}
                            onChange={(e) => setNewField({ ...newField, label: e.target.value })}
                            placeholder="Full Name"
                          />
                        </div>
                      </div>
                      <div className="grid grid-cols-2 gap-3">
                        <div>
                          <Label>Field Type</Label>
                          <Select value={newField.type} onValueChange={(value: any) => setNewField({ ...newField, type: value })}>
                            <SelectTrigger>
                              <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                              <SelectItem value="text">Text</SelectItem>
                              <SelectItem value="textarea">Text Area</SelectItem>
                              <SelectItem value="email">Email</SelectItem>
                              <SelectItem value="number">Number</SelectItem>
                              <SelectItem value="file">File Upload</SelectItem>
                            </SelectContent>
                          </Select>
                        </div>
                        <div className="flex items-end">
                          <Button onClick={addField} className="w-full">
                            <Plus size={16} className="mr-2" /> Add Field
                          </Button>
                        </div>
                      </div>
                    </div>

                    {newForm.fields.length > 0 && (
                      <div className="space-y-2">
                        <Label>Added Fields:</Label>
                        {newForm.fields.map((field, index) => (
                          <div key={index} className="flex items-center justify-between p-3 bg-secondary/20 rounded-lg">
                            <div>
                              <span className="font-bold">{field.label}</span>
                              <span className="text-sm text-muted-foreground ml-2">
                                ({field.type}) {field.required && '*'}
                              </span>
                            </div>
                            <Button size="sm" variant="destructive" onClick={() => removeField(index)}>
                              <Trash2 size={14} />
                            </Button>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>

                  <Button onClick={createForm} className="w-full">Create Form</Button>
                </div>
              </DialogContent>
            </Dialog>

            <Button variant="outline" onClick={downloadAllKYCZip}>
              <Download className="mr-2" /> Download all KYC (ZIP)
            </Button>
          </div>
        </div>
        <div className="mb-8">
          <Button variant="outline" onClick={downloadAllKYCZip}>
            <Download className="mr-2" /> Download all KYC (ZIP)
          </Button>
        </div>

        <Tabs defaultValue="submissions" className="space-y-6">
          <TabsList>
            <TabsTrigger value="submissions">Pending Submissions</TabsTrigger>
            <TabsTrigger value="all">All Submissions</TabsTrigger>
            <TabsTrigger value="forms">KYC Forms</TabsTrigger>
          </TabsList>

          <TabsContent value="submissions">
            <Card className="glass p-6">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>User</TableHead>
                    <TableHead>Form</TableHead>
                    <TableHead>Submitted</TableHead>
                    <TableHead>Data</TableHead>
                    <TableHead>Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {submissions.filter(s => s.status === 'pending').map((submission) => (
                    <TableRow key={submission.id}>
                      <TableCell>{submission.profiles?.full_name || 'Unknown'}</TableCell>
                      <TableCell>{submission.kyc_forms?.name || 'N/A'}</TableCell>
                      <TableCell>{new Date(submission.created_at).toLocaleDateString()}</TableCell>
                      <TableCell>
                        <Dialog>
                          <DialogTrigger asChild>
                            <Button variant="link" size="sm">View Data</Button>
                          </DialogTrigger>
                          <DialogContent>
                            <DialogHeader>
                              <DialogTitle>Submission Data</DialogTitle>
                            </DialogHeader>
                              <div className="space-y-3">
                                {Object.entries(submission.submission_data || {}).map(([key, value]) => (
                                  <div key={key} className="flex items-start justify-between gap-4">
                                    <div>
                                      <Label className="capitalize">{key.replace(/_/g, ' ')}</Label>
                                      <p className="text-sm mt-1">{String(value)}</p>
                                    </div>
                                    <div className="flex-shrink-0">
                                      {/* Show download button for string values (we'll try several heuristics) */}
                                      {typeof value === 'string' && (
                                        <Button size="sm" onClick={() => downloadSubmissionValue(String(value), submission)}>Download</Button>
                                      )}
                                    </div>
                                  </div>
                                ))}
                                <div className="pt-4 flex gap-2">
                                  <Button onClick={() => downloadSubmissionZip(submission)}>Download submission (ZIP)</Button>
                                  <Button variant="outline" onClick={() => { /* close dialog handled by Dialog component */ }}>Close</Button>
                                </div>
                              </div>
                          </DialogContent>
                        </Dialog>
                      </TableCell>
                      <TableCell>
                        <div className="flex gap-2">
                          <Button size="sm" onClick={() => updateSubmissionStatus(submission.id, 'approved')}>Approve</Button>
                          <Button size="sm" variant="destructive" onClick={() => { const notes = prompt("Rejection reason:"); if (notes) updateSubmissionStatus(submission.id, 'rejected', notes); }}>Reject</Button>
                          <Button size="sm" variant="outline" onClick={() => deleteSubmission(submission.id)}>Delete</Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </Card>
          </TabsContent>

          <TabsContent value="all">
            <Card className="glass p-6">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>User</TableHead>
                    <TableHead>Form</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Submitted</TableHead>
                    <TableHead>Reviewed</TableHead>
                    <TableHead>Notes</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {submissions.map((submission) => (
                    <TableRow key={submission.id}>
                      <TableCell>{submission.profiles?.full_name || 'Unknown'}</TableCell>
                      <TableCell>{submission.kyc_forms?.name || 'N/A'}</TableCell>
                      <TableCell>
                        <Badge variant={submission.status === 'approved' ? 'default' : submission.status === 'rejected' ? 'destructive' : 'secondary'}>
                          {submission.status}
                        </Badge>
                      </TableCell>
                      <TableCell>{new Date(submission.created_at).toLocaleDateString()}</TableCell>
                      <TableCell>{submission.reviewed_at ? new Date(submission.reviewed_at).toLocaleDateString() : '-'}</TableCell>
                      <TableCell className="text-sm">{submission.admin_notes || '-'}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </Card>
          </TabsContent>

          <TabsContent value="forms">
            <Card className="glass p-6">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Name</TableHead>
                    <TableHead>Description</TableHead>
                    <TableHead>Fields</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Created</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {forms.map((form) => (
                    <TableRow key={form.id}>
                      <TableCell className="font-bold">{form.name}</TableCell>
                      <TableCell>{form.description}</TableCell>
                      <TableCell>{form.fields?.length || 0} fields</TableCell>
                      <TableCell>
                        <Badge variant={form.is_active ? 'default' : 'secondary'}>
                          {form.is_active ? 'Active' : 'Inactive'}
                        </Badge>
                      </TableCell>
                      <TableCell>{new Date(form.created_at).toLocaleDateString()}</TableCell>
                      <TableCell>
                        <div className="flex gap-2">
                          <Button size="sm" variant="destructive" onClick={() => deleteForm(form.id)}><Trash2 size={14} />Delete</Button>
                        </div>
                      </TableCell>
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

export default AdminKYC;
