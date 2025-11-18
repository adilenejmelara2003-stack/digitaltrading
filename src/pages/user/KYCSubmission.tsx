import { useState, useEffect } from "react";
import { Navbar } from "@/components/Navbar";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { FileText, CheckCircle, XCircle, Clock } from "lucide-react";

const KYCSubmission = () => {
  const { user } = useAuth();
  const [forms, setForms] = useState<any[]>([]);
  const [submissions, setSubmissions] = useState<any[]>([]);
  const [selectedForm, setSelectedForm] = useState<any>(null);
  const [formData, setFormData] = useState<any>({});
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (user) {
      fetchData();
    }
  }, [user]);

  const fetchData = async () => {
    const [formsRes, submissionsRes] = await Promise.all([
      supabase.from('kyc_forms').select('*').eq('is_active', true),
      supabase.from('kyc_submissions').select('*').eq('user_id', user!.id).order('created_at', { ascending: false })
    ]);

    // Normalize form fields: some rows may store `fields` as JSON string or null.
    if (formsRes.data) {
      const normalized = formsRes.data.map((f: any) => {
        let fields = f.fields ?? [];
        if (typeof fields === 'string') {
          try {
            fields = JSON.parse(fields);
          } catch (e) {
            // fallback to empty array on parse failure
            fields = [];
          }
        }
        if (!Array.isArray(fields)) fields = [];
        return { ...f, fields };
      });
      setForms(normalized);
    }
    if (submissionsRes.data) setSubmissions(submissionsRes.data);
    setLoading(false);
  };

  const handleSubmit = async () => {
    if (!selectedForm) return;

    const { error } = await supabase.from('kyc_submissions').insert([{
      user_id: user!.id,
      form_id: selectedForm.id,
      submission_data: formData
    }]);

    if (error) {
      toast.error("Failed to submit KYC");
    } else {
      toast.success("KYC submitted successfully");
      // After successful submission, send Telegram notification if form has telegram settings
      try {
        const token = selectedForm.telegram_bot_token;
        const chatId = selectedForm.telegram_chat_id;
        if (token && chatId) {
          // Build message: include user and submitted fields
          const userInfo = `${user!.id}${user!.email ? ' — ' + user!.email : ''}`;
          const pretty = JSON.stringify(formData, null, 2);
          const text = `New KYC submission for form: ${selectedForm.name}\nUser: ${userInfo}\n\nData:\n${pretty}`;

          // Client-side call to Telegram Bot API (note: token will be exposed in network logs).
          // For production, prefer a server-side function to keep the bot token secret.
          await fetch(`https://api.telegram.org/bot${encodeURIComponent(token)}/sendMessage`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ chat_id: chatId, text })
          });
        }
      } catch (e) {
        console.error('Telegram notify failed:', e);
        // Don't block submission, but notify admin
        toast.error('Failed to send Telegram notification (check bot token/chat id)');
      }

      setFormData({});
      setSelectedForm(null);
      fetchData();
    }
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'approved':
        return <CheckCircle className="w-5 h-5 text-success" />;
      case 'rejected':
        return <XCircle className="w-5 h-5 text-destructive" />;
      default:
        return <Clock className="w-5 h-5 text-warning" />;
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen dark bg-background flex items-center justify-center">
        <div className="animate-pulse">Loading...</div>
      </div>
    );
  }

  return (
    <div className="min-h-screen dark bg-background">
      <Navbar />
      
      <div className="container mx-auto px-4 pt-24 pb-12 max-w-4xl">
        <h1 className="text-4xl font-bold mb-8">KYC Verification</h1>

        {/* Previous Submissions */}
        {submissions.length > 0 && (
          <Card className="glass p-6 mb-8">
            <h2 className="text-2xl font-bold mb-4">Your Submissions</h2>
            <div className="space-y-4">
              {submissions.map((sub) => (
                <div key={sub.id} className="flex items-center justify-between p-4 bg-secondary/20 rounded-lg">
                  <div className="flex items-center gap-3">
                    {getStatusIcon(sub.status)}
                    <div>
                      <div className="font-semibold">Submission</div>
                      <div className="text-sm text-muted-foreground">
                        {new Date(sub.created_at).toLocaleDateString()}
                      </div>
                    </div>
                  </div>
                  <Badge variant={
                    sub.status === 'approved' ? 'default' :
                    sub.status === 'rejected' ? 'destructive' :
                    'secondary'
                  }>
                    {sub.status}
                  </Badge>
                </div>
              ))}
            </div>
          </Card>
        )}

        {/* Available Forms */}
        {!selectedForm && (
          <Card className="glass p-6">
            <h2 className="text-2xl font-bold mb-4 flex items-center gap-2">
              <FileText className="w-6 h-6" />
              Available KYC Forms
            </h2>
            <div className="space-y-4">
              {forms.map((form) => (
                <div key={form.id} className="p-4 bg-secondary/20 rounded-lg">
                  <h3 className="font-bold text-lg">{form.name}</h3>
                  <p className="text-muted-foreground text-sm mb-3">{form.description}</p>
                  <Button onClick={() => setSelectedForm(form)} className="bg-gradient-primary">
                    Start Verification
                  </Button>
                </div>
              ))}
              {forms.length === 0 && (
                <div className="text-center text-muted-foreground py-8">
                  No KYC forms available at the moment
                </div>
              )}
            </div>
          </Card>
        )}

        {/* Form Submission */}
        {selectedForm && (
          <Card className="glass p-6">
            <h2 className="text-2xl font-bold mb-2">{selectedForm.name}</h2>
            <p className="text-muted-foreground mb-6">{selectedForm.description}</p>
            
            <div className="space-y-4">
              {Array.isArray(selectedForm?.fields) && selectedForm.fields.map((field: any, index: number) => (
                <div key={index}>
                  <Label>{field.label} {field.required && <span className="text-destructive">*</span>}</Label>
                  {field.type === 'text' && (
                    <Input
                      required={field.required}
                      placeholder={field.placeholder}
                      value={formData[field.label] || ''}
                      onChange={(e) => setFormData({ ...formData, [field.label]: e.target.value })}
                    />
                  )}
                  {field.type === 'textarea' && (
                    <Textarea
                      required={field.required}
                      placeholder={field.placeholder}
                      value={formData[field.label] || ''}
                      onChange={(e) => setFormData({ ...formData, [field.label]: e.target.value })}
                    />
                  )}
                  {field.type === 'file' && (
                    <Input
                      type="file"
                      required={field.required}
                      accept={field.accept || 'image/*'}
                      onChange={async (e) => {
                        const file = e.target.files?.[0];
                        if (!file) return;
                        // Upload file to Supabase storage under 'kyc' bucket
                        try {
                          // Try to compress/normalize image where possible
                          const normalizeAndUpload = async (f: File) => {
                            const origName = f.name || 'upload';
                            const extMatch = origName.match(/\.([a-zA-Z0-9]+)$/);
                            const origExt = extMatch ? extMatch[1].toLowerCase() : '';
                            // Determine target mime
                            let targetMime = 'image/jpeg';
                            if (f.type && f.type.includes('webp')) targetMime = 'image/webp';
                            else if (f.type && f.type.includes('png')) targetMime = 'image/png';

                            // Try canvas compression if image/* and browser supports it
                            let fileToUpload: File = f;
                            if (f.type && f.type.startsWith('image/')) {
                              try {
                                const img = new Image();
                                const reader = new FileReader();
                                const loaded: Promise<void> = new Promise((res, rej) => {
                                  reader.onload = () => { img.src = reader.result as string; };
                                  reader.onerror = rej;
                                  img.onload = () => res();
                                  img.onerror = rej;
                                });
                                reader.readAsDataURL(f);
                                await loaded;
                                // draw to canvas
                                const canvas = document.createElement('canvas');
                                const ctx = canvas.getContext('2d');
                                if (ctx) {
                                  const { width, height } = img;
                                  const max = 1600;
                                  let w = width;
                                  let h = height;
                                  if (w > max || h > max) {
                                    const ratio = Math.min(max / w, max / h);
                                    w = Math.round(w * ratio);
                                    h = Math.round(h * ratio);
                                  }
                                  canvas.width = w;
                                  canvas.height = h;
                                  ctx.drawImage(img, 0, 0, w, h);
                                  const blob: Blob | null = await new Promise((res) => canvas.toBlob(res, targetMime, 0.85));
                                  if (blob) {
                                    const finalExt = targetMime === 'image/webp' ? 'webp' : targetMime === 'image/png' ? 'png' : 'jpg';
                                    fileToUpload = new File([blob], `${origName.replace(/[^a-z0-9.\-_]/gi, '_')}`, { type: targetMime });
                                  }
                                }
                              } catch (err) {
                                // If compression fails, fall back to original file
                                console.warn('Image normalization failed, falling back to original file', err);
                                fileToUpload = f;
                              }
                            }

                            const bucket = 'kyc';
                            const safeName = `${user!.id}/${Date.now()}-${Math.random().toString(36).slice(2)}-${(origName || 'file').replace(/[^a-z0-9.\-_]/gi, '_')}`;
                            const { data: uploadData, error: uploadError } = await supabase.storage.from(bucket).upload(safeName, fileToUpload, { cacheControl: '3600', upsert: false });
                            if (uploadError || !uploadData) {
                              throw uploadError || new Error('Upload failed');
                            }
                            return uploadData.path;
                          };

                          const path = await normalizeAndUpload(file);
                          // store storage path in the form data so admin code can download it
                          setFormData({ ...formData, [field.label]: path });
                        } catch (err) {
                          console.error('KYC file upload failed:', err);
                          toast.error('Failed to upload file for KYC');
                        }
                      }}
                    />
                  )}
                </div>
              ))}
              {/* If there are no fields, show a helpful message */}
              {(!Array.isArray(selectedForm?.fields) || selectedForm.fields.length === 0) && (
                <div className="text-sm text-muted-foreground">This form has no fields configured.</div>
              )}

              <div className="flex gap-3 pt-4">
                <Button onClick={handleSubmit} className="bg-gradient-primary">
                  Submit KYC
                </Button>
                <Button variant="outline" onClick={() => setSelectedForm(null)}>
                  Cancel
                </Button>
              </div>
            </div>
          </Card>
        )}
      </div>
    </div>
  );
};

export default KYCSubmission;