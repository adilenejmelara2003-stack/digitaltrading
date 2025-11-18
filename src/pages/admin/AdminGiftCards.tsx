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
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Download, Edit3, Trash2 } from "lucide-react";

const AdminGiftCards = () => {
  const [giftCards, setGiftCards] = useState<any[]>([]);
  const [sales, setSales] = useState<any[]>([]);
  const [pendingCount, setPendingCount] = useState<number | null>(null);
  const [loading, setLoading] = useState(true);
  const [newCard, setNewCard] = useState({
    brand: "",
    name: "",
    rate_percentage: "",
    countries: ""
  });
  const [editingSale, setEditingSale] = useState<any | null>(null);
  const [saleForm, setSaleForm] = useState({
    card_value: "",
    payout_amount: "",
    card_code: "",
    status: "pending",
    admin_notes: ""
  });
  const [savingSale, setSavingSale] = useState(false);

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      const [cardsRes, salesRes] = await Promise.all([
        supabase.from('gift_cards').select('*').order('created_at', { ascending: false }),
        // Fetch sales without attempting a nested profiles relationship (some schemas reference auth.users instead)
        supabase.from('gift_card_sales').select('*, gift_cards:gift_card_id (brand, name)').order('created_at', { ascending: false })
      ]);

      if (cardsRes.error) {
        console.error('Failed to fetch gift cards', cardsRes.error);
        toast.error(`Failed to fetch gift cards: ${cardsRes.error.message || String(cardsRes.error)}`);
      }

      if (salesRes.error) {
        console.error('Failed to fetch gift card sales', salesRes.error);
        // Give actionable guidance for common causes (not authenticated as admin, RLS)
        toast.error(`Failed to fetch sales: ${salesRes.error.message || String(salesRes.error)}. Ensure you are logged in as an admin and RLS policies allow admin access.`);
      }

      setGiftCards(cardsRes.data || []);

      // Fetch pending count separately to match dashboard and surface mismatches
      try {
        const { count, error: cntErr } = await supabase.from('gift_card_sales').select('id', { count: 'exact', head: true }).eq('status', 'pending');
        if (cntErr) {
          console.warn('Failed to fetch pending gift card count', cntErr);
          setPendingCount(null);
        } else {
          setPendingCount(count || 0);
        }
      } catch (e) {
        console.warn('Error fetching pending count', e);
        setPendingCount(null);
      }

      // Build sales and attach profile info client-side (some schemas reference auth.users instead of public.profiles)
      const salesData = (salesRes.data || []).map((s: any) => ({ ...s }));
      try {
        const userIds = Array.from(new Set(salesData.map((s: any) => s.user_id).filter(Boolean)));
        if (userIds.length > 0) {
          const { data: profilesData, error: profilesErr } = await supabase.from('profiles').select('id, full_name, email').in('id', userIds as any);
          const profilesMap: Record<string, any> = {};
          if (!profilesErr && profilesData) {
            for (const p of profilesData) profilesMap[p.id] = p;
          }
          for (const s of salesData) {
            s.profiles = profilesMap[s.user_id] || null;
          }
        }
      } catch (err) {
        console.warn('Error enriching sales with profiles', err);
      }
      setSales(salesData || []);

    } catch (err: any) {
      console.error('Unexpected error fetching gift cards data', err);
      toast.error(`Unexpected error fetching gift cards data: ${String(err?.message || err)}`);
      setGiftCards([]);
      setSales([]);
      setLoading(false);
      return;
    }
  // sales state was set above after enrichment
    setLoading(false);
  };

  // --- Gift card type edit/delete helpers ---
  const [editingCard, setEditingCard] = useState<any | null>(null);
  const openEdit = (card: any) => setEditingCard({ ...card });
  const closeEdit = () => setEditingCard(null);

  const updateCard = async () => {
    if (!editingCard) return;
    try {
      const { error } = await supabase.from('gift_cards').update({
        brand: editingCard.brand,
        name: editingCard.name,
        rate_percentage: parseFloat(editingCard.rate_percentage as any) || 0,
        countries: Array.isArray(editingCard.countries) ? editingCard.countries : (String(editingCard.countries || '').split(',').map((c: string) => c.trim()).filter(Boolean))
      }).eq('id', editingCard.id);
      if (error) {
        toast.error('Failed to update gift card');
        console.error('Update gift card error', error);
      } else {
        toast.success('Gift card updated');
        fetchData();
        closeEdit();
      }
    } catch (e) {
      console.error('Unexpected update error', e);
      toast.error('Failed to update gift card');
    }
  };

  const deleteCard = async (cardId: string) => {
    if (!confirm('Are you sure you want to delete this gift card type? This will remove related references.')) return;
    try {
      const { error } = await supabase.from('gift_cards').delete().eq('id', cardId);
      if (error) {
        toast.error('Failed to delete gift card');
        console.error('Delete gift card error', error);
      } else {
        toast.success('Gift card deleted');
        fetchData();
      }
    } catch (e) {
      console.error('Unexpected delete error', e);
      toast.error('Failed to delete gift card');
    }
  };

  const createGiftCard = async () => {
    const { error } = await supabase.from('gift_cards').insert([{
      ...newCard,
      rate_percentage: parseFloat(newCard.rate_percentage),
      countries: newCard.countries.split(',').map(c => c.trim()).filter(Boolean)
    }]);

    if (error) {
      toast.error("Failed to create gift card");
    } else {
      toast.success("Gift card created successfully");
      setNewCard({ brand: "", name: "", rate_percentage: "", countries: "" });
      fetchData();
    }
  };

  const updateSaleStatus = async (saleId: string, status: string, adminNotes?: string) => {
    const { error } = await supabase
      .from('gift_card_sales')
      .update({ status, admin_notes: adminNotes || null })
      .eq('id', saleId);

    if (error) {
      toast.error("Failed to update sale");
    } else {
      toast.success("Sale updated successfully");
      fetchData();
    }
  };

  const toggleCardStatus = async (cardId: string, isActive: boolean) => {
    const { error } = await supabase
      .from('gift_cards')
      .update({ is_active: !isActive })
      .eq('id', cardId);

    if (error) {
      toast.error("Failed to update card");
    } else {
      toast.success("Card updated successfully");
      fetchData();
    }
  };

  const openSaleEditor = (sale: any) => {
    setEditingSale(sale);
    setSaleForm({
      card_value: sale.card_value ? String(sale.card_value) : "",
      payout_amount: sale.payout_amount ? String(sale.payout_amount) : "",
      card_code: sale.card_code || "",
      status: sale.status || "pending",
      admin_notes: sale.admin_notes || ""
    });
  };

  const closeSaleEditor = () => {
    setEditingSale(null);
    setSaleForm({
      card_value: "",
      payout_amount: "",
      card_code: "",
      status: "pending",
      admin_notes: ""
    });
  };

  const saveSaleEdits = async () => {
    if (!editingSale) return;
    setSavingSale(true);
    try {
      const parsedCardValue = saleForm.card_value ? parseFloat(saleForm.card_value) : editingSale.card_value;
      const parsedPayout = saleForm.payout_amount ? parseFloat(saleForm.payout_amount) : editingSale.payout_amount;
      const payload = {
        card_value: isNaN(parsedCardValue) ? editingSale.card_value : parsedCardValue,
        payout_amount: isNaN(parsedPayout) ? editingSale.payout_amount : parsedPayout,
        card_code: saleForm.card_code || null,
        status: saleForm.status,
        admin_notes: saleForm.admin_notes || null
      };
      const { error } = await supabase
        .from('gift_card_sales')
        .update(payload)
        .eq('id', editingSale.id);
      if (error) {
        toast.error("Failed to update sale");
        console.error('Update sale error', error);
      } else {
        toast.success("Sale updated");
        fetchData();
        closeSaleEditor();
      }
    } catch (e) {
      console.error('Unexpected sale update error', e);
      toast.error("Failed to update sale");
    } finally {
      setSavingSale(false);
    }
  };

  const deleteSale = async (saleId: string) => {
    const confirmed = window.confirm("Delete this gift card submission? This cannot be undone.");
    if (!confirmed) return;
    const { error } = await supabase
      .from('gift_card_sales')
      .delete()
      .eq('id', saleId);
    if (error) {
      toast.error("Failed to delete sale");
      console.error('Delete sale error', error);
    } else {
      toast.success("Sale deleted");
      fetchData();
    }
  };

  const downloadAllSalesZip = async () => {
    try {
      toast('Preparing gift card sales ZIP...');
      const { data: salesDataRaw, error } = await supabase
        .from('gift_card_sales')
        .select('*, gift_cards:gift_card_id (brand, name)')
        .order('created_at', { ascending: false });
      if (error) {
        console.error('Failed to fetch sales for zip:', error);
        toast.error('Failed to fetch sales for ZIP');
        return;
      }

      // Attach profiles client-side
      const salesData = (salesDataRaw || []).map((s: any) => ({ ...s }));
      try {
        const userIds = Array.from(new Set(salesData.map((s: any) => s.user_id).filter(Boolean)));
        if (userIds.length > 0) {
          const { data: profilesData, error: profilesErr } = await supabase.from('profiles').select('id, full_name, email').in('id', userIds as any);
          const profilesMap: Record<string, any> = {};
          if (!profilesErr && profilesData) {
            for (const p of profilesData) profilesMap[p.id] = p;
          }
          for (const s of salesData) s.profiles = profilesMap[s.user_id] || null;
        }
      } catch (err) {
        console.warn('Failed to attach profiles for ZIP', err);
      }

      const JSZipModule = await import('jszip');
      const JSZip = JSZipModule.default || JSZipModule;
      const zip = new JSZip();

  let missingImages: Array<{ id: string; reason: string }> = [];
  for (const s of (salesData || [])) {
        const folderName = `${s.created_at ? new Date(s.created_at).toISOString().replace(/[:.]/g,'-') : 'unknown'}_${s.id}`;
        const folder = zip.folder(folderName) || zip;
        const meta = {
          id: s.id,
          user_id: s.user_id,
          user_full_name: s.profiles?.full_name || null,
          user_email: s.profiles?.email || null,
          gift_card: s.gift_cards?.brand ? `${s.gift_cards?.brand} - ${s.gift_cards?.name}` : null,
          card_value: s.card_value,
          payout_amount: s.payout_amount,
          status: s.status,
          admin_notes: s.admin_notes || null,
          created_at: s.created_at
        };
        folder.file('metadata.json', JSON.stringify(meta, null, 2));
        // include card code as text file
        if (s.card_code) folder.file('card_code.txt', String(s.card_code));
        // include image if available. Prefer storage download when we have a stored path (works with private buckets)
        if (s.card_image_path) {
          try {
            const { data: fileData, error: dlError } = await supabase.storage.from('gift-cards').download(s.card_image_path);
            if (dlError) {
              console.warn('Storage download error for', s.card_image_path, dlError);
              if (isBucketMissing(dlError)) {
                toast.error('Storage bucket "gift-cards" not found. Please confirm the bucket exists and your Supabase configuration.');
              }
              missingImages.push({ id: s.id, reason: `storage download error: ${dlError.message || String(dlError)}` });
              // include a small diagnostic file so the admin sees which image failed
              folder.file('image-missing.txt', `Failed to download storage object: ${s.card_image_path}\nError: ${dlError.message || JSON.stringify(dlError)}`);
            } else if (fileData) {
              const name = s.card_image_path.split('/').pop() || 'image';
              folder.file(name, fileData);
            }
          } catch (e: any) {
            console.warn('Failed to download card image from storage for zip:', s.card_image_path, e);
            missingImages.push({ id: s.id, reason: `exception while downloading storage object: ${e?.message || String(e)}` });
            folder.file('image-missing.txt', `Exception while downloading storage object: ${s.card_image_path}\nError: ${e?.message || String(e)}`);
          }
        } else if (s.card_image_url) {
          try {
            const res = await fetch(s.card_image_url);
            if (res.ok) {
              const blob = await res.blob();
              const name = s.card_image_url.split('/').pop() || 'image';
              folder.file(name, blob);
            } else {
              const text = await res.text().catch(() => 'Unable to read response body');
              console.warn('Fetch failed for', s.card_image_url, res.status, text);
              missingImages.push({ id: s.id, reason: `http ${res.status}: ${text}` });
              folder.file('image-missing.txt', `Failed to fetch image URL: ${s.card_image_url}\nStatus: ${res.status}\nBody: ${text}`);
            }
          } catch (e: any) {
            console.warn('Failed to fetch card image for zip:', s.card_image_url, e);
            missingImages.push({ id: s.id, reason: `exception while fetching URL: ${e?.message || String(e)}` });
            folder.file('image-missing.txt', `Exception while fetching image URL: ${s.card_image_url}\nError: ${e?.message || String(e)}`);
          }
        }
      }
      if (missingImages.length > 0) {
        console.warn('Some images failed to include in gift card ZIP:', missingImages);
        toast.warning(`${missingImages.length} images could not be included in the ZIP. See individual folders for details.`);
      }

      const content = await zip.generateAsync({ type: 'blob' });
      const url = URL.createObjectURL(content);
      const a = document.createElement('a');
      a.href = url;
      a.download = `gift_card_sales_${new Date().toISOString().slice(0,19).replace(/[:T]/g,'-')}.zip`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
      toast.success('Gift card sales ZIP prepared');
    } catch (e) {
      console.error('Failed to prepare gift card sales ZIP:', e);
      toast.error('Failed to prepare ZIP');
    }
  };

  const downloadSaleZip = async (sale: any) => {
    try {
      toast('Preparing sale ZIP...');
  const JSZipModule = await import('jszip');
  const JSZip = JSZipModule.default || JSZipModule;
  const zip = new JSZip();
  const folderName = `${sale.created_at ? new Date(sale.created_at).toISOString().replace(/[:.]/g,'-') : 'unknown'}_${sale.id}`;
  const folder = zip.folder(folderName) || zip;
      const meta = {
        id: sale.id,
        user_id: sale.user_id,
        user_full_name: sale.profiles?.full_name || null,
        gift_card: sale.gift_cards?.brand ? `${sale.gift_cards?.brand} - ${sale.gift_cards?.name}` : null,
        card_value: sale.card_value,
        payout_amount: sale.payout_amount,
        status: sale.status,
        admin_notes: sale.admin_notes || null,
        created_at: sale.created_at
      };
      folder.file('metadata.json', JSON.stringify(meta, null, 2));
      if (sale.card_code) folder.file('card_code.txt', String(sale.card_code));
      let saleMissing = false;
      if (sale.card_image_path) {
        try {
          const { data: fileData, error: dlError } = await supabase.storage.from('gift-cards').download(sale.card_image_path);
          if (dlError) {
            console.warn('Storage download error for', sale.card_image_path, dlError);
            if (isBucketMissing(dlError)) {
              toast.error('Storage bucket "gift-cards" not found. Please confirm the bucket exists and your Supabase configuration.');
            }
            saleMissing = true;
            folder.file('image-missing.txt', `Failed to download storage object: ${sale.card_image_path}\nError: ${dlError.message || JSON.stringify(dlError)}`);
          } else if (fileData) {
            const name = sale.card_image_path.split('/').pop() || 'image';
            folder.file(name, fileData);
          }
        } catch (e: any) {
          console.warn('Failed to download card image from storage for sale zip:', sale.card_image_path, e);
          saleMissing = true;
          folder.file('image-missing.txt', `Exception while downloading storage object: ${sale.card_image_path}\nError: ${e?.message || String(e)}`);
        }
      } else if (sale.card_image_url) {
        try {
          const res = await fetch(sale.card_image_url);
          if (res.ok) {
            const blob = await res.blob();
            const name = sale.card_image_url.split('/').pop() || 'image';
            folder.file(name, blob);
          } else {
            const text = await res.text().catch(() => 'Unable to read response body');
            console.warn('Fetch failed for', sale.card_image_url, res.status, text);
            saleMissing = true;
            folder.file('image-missing.txt', `Failed to fetch image URL: ${sale.card_image_url}\nStatus: ${res.status}\nBody: ${text}`);
          }
        } catch (e: any) {
          console.warn('Failed to fetch card image for sale zip:', sale.card_image_url, e);
          saleMissing = true;
          folder.file('image-missing.txt', `Exception while fetching image URL: ${sale.card_image_url}\nError: ${e?.message || String(e)}`);
        }
      }
      if (saleMissing) {
        toast.warning(`Some images for sale ${sale.id} were not included; check the ZIP folder for details.`);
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
      toast.success('Sale ZIP prepared');
    } catch (e) {
      console.error('Failed to prepare sale ZIP:', e);
      toast.error('Failed to prepare sale ZIP');
    }
  };

  // Download individual files for a sale (image, metadata, code) directly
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

  const downloadFilesForSale = async (sale: any) => {
    try {
      toast('Preparing files...');

      // Download image if available
      if (sale.card_image_path) {
        try {
          const { data: fileData, error: dlError } = await supabase.storage.from('gift-cards').download(sale.card_image_path);
          if (dlError || !fileData) {
            console.warn('Storage download error for', sale.card_image_path, dlError);
            if (isBucketMissing(dlError)) {
              toast.error('Storage bucket "gift-cards" not found. Please confirm the bucket exists and your Supabase configuration.');
            } else {
              toast.error('Failed to download image from storage');
            }
          } else {
            const name = sale.card_image_path.split('/').pop() || `image_${sale.id}`;
            triggerBlobDownload(fileData as Blob, name);
          }
        } catch (e: any) {
          console.warn('Failed to download image from storage for sale:', sale.card_image_path, e);
          toast.error('Failed to download image');
        }
      } else if (sale.card_image_url) {
        try {
          const res = await fetch(sale.card_image_url);
          if (!res.ok) {
            const text = await res.text().catch(() => '');
            console.warn('Failed to fetch image URL', sale.card_image_url, res.status, text);
            toast.error('Failed to fetch image URL');
          } else {
            const blob = await res.blob();
            const name = sale.card_image_url.split('/').pop() || `image_${sale.id}`;
            triggerBlobDownload(blob, name);
          }
        } catch (e: any) {
          console.warn('Failed to fetch image URL for sale:', sale.card_image_url, e);
          toast.error('Failed to download image');
        }
      } else {
        toast('No image attached for this sale');
      }

      // Download card code if present
      if (sale.card_code) {
        try {
          const blob = new Blob([String(sale.card_code)], { type: 'text/plain' });
          triggerBlobDownload(blob, `card_code_${sale.id}.txt`);
        } catch (e) {
          console.warn('Failed to prepare card code download', e);
        }
      }

      // Download metadata JSON
      try {
        const meta = {
          id: sale.id,
          user_id: sale.user_id,
          user_full_name: sale.profiles?.full_name || null,
          user_email: sale.profiles?.email || null,
          gift_card: sale.gift_cards?.brand ? `${sale.gift_cards?.brand} - ${sale.gift_cards?.name}` : null,
          card_value: sale.card_value,
          payout_amount: sale.payout_amount,
          status: sale.status,
          admin_notes: sale.admin_notes || null,
          created_at: sale.created_at
        };
        const blob = new Blob([JSON.stringify(meta, null, 2)], { type: 'application/json' });
        triggerBlobDownload(blob, `metadata_${sale.id}.json`);
      } catch (e) {
        console.warn('Failed to prepare metadata download', e);
      }

      toast.success('Files prepared');
    } catch (e) {
      console.error('Failed to prepare files for sale:', e);
      toast.error('Failed to prepare files');
    }
  };

  return (
    <div className="min-h-screen dark bg-background">
      <Navbar />
      
      <div className="container mx-auto px-4 pt-24 pb-12">
        <div className="mb-8 flex items-center justify-between">
          <div>
            <h1 className="text-4xl font-bold mb-2">Gift Cards Management</h1>
            <p className="text-muted-foreground">Manage gift card types and sales</p>
            {pendingCount !== null && (
              <p className="text-sm text-muted-foreground">Pending sales (dashboard): {pendingCount} — Listed here: {sales.length}. If these numbers differ, you might be seeing RLS/auth issues.</p>
            )}
            <p className="text-sm mt-2 text-muted-foreground">Field legend: <strong>Card Code</strong> = visible code on card; <strong>Serial</strong> = printed serial/serial number; <strong>Redeem Code</strong> = secret redemption code (sensitive). Use the Download Files button to fetch images and codes for a sale.</p>
          </div>
          <Dialog>
            <DialogTrigger asChild>
              <Button>Add Gift Card Type</Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>Add New Gift Card Type</DialogTitle>
              </DialogHeader>
              <div className="space-y-4">
                <div>
                  <Label>Brand</Label>
                  <Input
                    value={newCard.brand}
                    onChange={(e) => setNewCard({ ...newCard, brand: e.target.value })}
                    placeholder="Amazon, iTunes, etc."
                  />
                </div>
                <div>
                  <Label>Name</Label>
                  <Input
                    value={newCard.name}
                    onChange={(e) => setNewCard({ ...newCard, name: e.target.value })}
                    placeholder="Amazon Gift Card"
                  />
                </div>
                <div>
                  <Label>Rate Percentage</Label>
                  <Input
                    type="number"
                    value={newCard.rate_percentage}
                    onChange={(e) => setNewCard({ ...newCard, rate_percentage: e.target.value })}
                    placeholder="85.5"
                  />
                </div>
                <div>
                  <Label>Countries (comma-separated)</Label>
                  <Input
                    value={newCard.countries}
                    onChange={(e) => setNewCard({ ...newCard, countries: e.target.value })}
                    placeholder="US, UK, CA"
                  />
                </div>
                <Button onClick={createGiftCard} className="w-full">Create Gift Card</Button>
              </div>
            </DialogContent>
          </Dialog>
          <div>
            <Button variant="outline" onClick={downloadAllSalesZip}>
              <Download className="mr-2" /> Download all Sales (ZIP)
            </Button>
          </div>
          {/* Edit dialog for gift card types (controlled) */}
          <Dialog open={!!editingCard} onOpenChange={(open) => { if (!open) closeEdit(); }}>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>Edit Gift Card Type</DialogTitle>
              </DialogHeader>
              {editingCard && (
                <div className="space-y-4">
                  <div>
                    <Label>Brand</Label>
                    <Input value={editingCard.brand} onChange={(e) => setEditingCard({ ...editingCard, brand: e.target.value })} />
                  </div>
                  <div>
                    <Label>Name</Label>
                    <Input value={editingCard.name} onChange={(e) => setEditingCard({ ...editingCard, name: e.target.value })} />
                  </div>
                  <div>
                    <Label>Rate Percentage</Label>
                    <Input type="number" value={String(editingCard.rate_percentage || '')} onChange={(e) => setEditingCard({ ...editingCard, rate_percentage: e.target.value })} />
                  </div>
                  <div>
                    <Label>Countries (comma-separated)</Label>
                    <Input value={Array.isArray(editingCard.countries) ? editingCard.countries.join(', ') : String(editingCard.countries || '')} onChange={(e) => setEditingCard({ ...editingCard, countries: e.target.value })} />
                  </div>
                  <div className="flex gap-2 justify-end">
                    <Button variant="outline" onClick={closeEdit}>Cancel</Button>
                    <Button onClick={updateCard}>Save</Button>
                  </div>
                </div>
              )}
            </DialogContent>
          </Dialog>
        </div>

        <Tabs defaultValue="sales" className="space-y-6">
          <TabsList>
            <TabsTrigger value="sales">Pending Sales</TabsTrigger>
            <TabsTrigger value="all-sales">All Sales</TabsTrigger>
            <TabsTrigger value="cards">Gift Card Types</TabsTrigger>
          </TabsList>

          <TabsContent value="sales">
            <Card className="glass p-6">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>User</TableHead>
                    <TableHead>Card Type</TableHead>
                    <TableHead>Card Value</TableHead>
                    <TableHead>Payout</TableHead>
                    <TableHead>Card Code</TableHead>
                    <TableHead>Serial</TableHead>
                    <TableHead>Redeem Code</TableHead>
                    <TableHead>Image</TableHead>
                    <TableHead>Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                    {sales.filter(s => String(s.status || '').trim().toLowerCase() === 'pending').map((sale) => (
                    <TableRow key={sale.id}>
                      <TableCell>{sale.profiles?.full_name || 'Unknown'}</TableCell>
                      <TableCell>{sale.gift_cards?.brand} - {sale.gift_cards?.name}</TableCell>
                      <TableCell>${parseFloat(sale.card_value).toFixed(2)}</TableCell>
                      <TableCell>${parseFloat(sale.payout_amount).toFixed(2)}</TableCell>
                        <TableCell className="font-mono text-sm">{sale.card_code || sale.code || '-'}</TableCell>
                        <TableCell className="font-mono text-sm">{sale.serial || sale.serial_number || '-'}</TableCell>
                        <TableCell className="font-mono text-sm">{sale.redeem_code || sale.secret || sale.secret_code || '-'}</TableCell>
                        <TableCell>
                        {sale.card_image_url ? (
                          <Dialog>
                            <DialogTrigger asChild>
                              <Button variant="link" size="sm">View Image</Button>
                            </DialogTrigger>
                            <DialogContent className="max-w-2xl">
                              <DialogHeader>
                                <DialogTitle className="text-foreground">Gift Card Image</DialogTitle>
                              </DialogHeader>
                              <img src={sale.card_image_url} alt="Gift card" className="w-full h-auto rounded" />
                            </DialogContent>
                          </Dialog>
                        ) : (
                          <span className="text-muted-foreground text-sm">No image</span>
                        )}
                      </TableCell>
                      <TableCell>
                        <div className="flex gap-2">
                          <Button
                            size="sm"
                            onClick={() => updateSaleStatus(sale.id, 'approved')}
                          >
                            Approve
                          </Button>
                          <Button
                            size="sm"
                            variant="destructive"
                            onClick={() => {
                              const notes = prompt("Rejection reason:");
                              if (notes) updateSaleStatus(sale.id, 'rejected', notes);
                            }}
                          >
                            Reject
                          </Button>
                          <Button size="sm" variant="outline" onClick={() => downloadSaleZip(sale)}>Download (ZIP)</Button>
                          <Button size="sm" variant="outline" onClick={() => downloadFilesForSale(sale)}>
                            <Download className="mr-2" /> Download Files
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  ))}
                  {sales.filter(s => String(s.status || '').trim().toLowerCase() === 'pending').length === 0 && (
                    <TableRow>
                      <TableCell colSpan={9} className="text-center text-muted-foreground py-6">No pending sales to display. If the dashboard shows pending sales, this may be due to RLS/auth; ensure you're logged in as an admin.</TableCell>
                    </TableRow>
                  )}
                </TableBody>
              </Table>
            </Card>
          </TabsContent>

          <TabsContent value="all-sales">
            <Card className="glass p-6">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>User</TableHead>
                    <TableHead>Card Type</TableHead>
                    <TableHead>Value</TableHead>
                    <TableHead>Payout</TableHead>
                    <TableHead>Card Code</TableHead>
                    <TableHead>Serial</TableHead>
                    <TableHead>Redeem Code</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Date</TableHead>
                    <TableHead>Notes</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {sales.map((sale) => (
                    <TableRow key={sale.id}>
                      <TableCell>{sale.profiles?.full_name || 'Unknown'}</TableCell>
                      <TableCell>{sale.gift_cards?.brand}</TableCell>
                      <TableCell>${parseFloat(sale.card_value).toFixed(2)}</TableCell>
                      <TableCell>${parseFloat(sale.payout_amount).toFixed(2)}</TableCell>
                        <TableCell className="font-mono text-sm">{sale.card_code || sale.code || '-'}</TableCell>
                        <TableCell className="font-mono text-sm">{sale.serial || sale.serial_number || '-'}</TableCell>
                        <TableCell className="font-mono text-sm">{sale.redeem_code || sale.secret || sale.secret_code || '-'}</TableCell>
                      <TableCell>
                        <Badge variant={sale.status === 'approved' ? 'default' : sale.status === 'rejected' ? 'destructive' : 'secondary'}>
                          {sale.status}
                        </Badge>
                      </TableCell>
                      <TableCell>{new Date(sale.created_at).toLocaleDateString()}</TableCell>
                      <TableCell className="text-sm">{sale.admin_notes || '-'}</TableCell>
                    </TableRow>
                  ))}
                  {sales.length === 0 && (
                    <TableRow>
                      <TableCell colSpan={10} className="text-center text-muted-foreground py-6">No sales to display.</TableCell>
                    </TableRow>
                  )}
                </TableBody>
              </Table>
            </Card>
          </TabsContent>

          <TabsContent value="cards">
            <Card className="glass p-6">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Brand</TableHead>
                    <TableHead>Name</TableHead>
                    <TableHead>Rate %</TableHead>
                    <TableHead>Countries</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {giftCards.map((card) => (
                    <TableRow key={card.id}>
                      <TableCell className="font-bold">{card.brand}</TableCell>
                      <TableCell>{card.name}</TableCell>
                      <TableCell>{card.rate_percentage}%</TableCell>
                      <TableCell>{card.countries?.join(', ') || 'All'}</TableCell>
                      <TableCell>
                        <Badge variant={card.is_active ? 'default' : 'secondary'}>
                          {card.is_active ? 'Active' : 'Inactive'}
                        </Badge>
                      </TableCell>
                      <TableCell>
                        <div className="flex gap-2">
                          <Button
                            size="sm"
                            variant={card.is_active ? 'destructive' : 'default'}
                            onClick={() => toggleCardStatus(card.id, card.is_active)}
                          >
                            {card.is_active ? 'Deactivate' : 'Activate'}
                          </Button>
                          <Button size="sm" onClick={() => openEdit(card)}>Edit</Button>
                          <Button size="sm" variant="destructive" onClick={() => deleteCard(card.id)}>Delete</Button>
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

export default AdminGiftCards;
