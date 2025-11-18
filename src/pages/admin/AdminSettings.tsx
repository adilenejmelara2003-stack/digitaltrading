import { useEffect, useState } from "react";
import { Navbar } from "@/components/Navbar";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import QRCode from "qrcode";

const AdminSettings = () => {
  const [settings, setSettings] = useState<any>({});
  const [depositAddresses, setDepositAddresses] = useState<any[]>([]);
  const [paymentMethods, setPaymentMethods] = useState<any[]>([]);
  const [withdrawalReqs, setWithdrawalReqs] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [newAddress, setNewAddress] = useState({
    coin_symbol: "",
    address: "",
  });
  const [newPaymentMethod, setNewPaymentMethod] = useState({
    name: "",
    code: "",
    address: "",
    coin_symbol: ""
  });

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    const [settingsRes, addressesRes, paymentMethodsRes, reqsRes] = await Promise.all([
      supabase.from('platform_settings').select('*'),
      supabase.from('deposit_addresses').select('*'),
      supabase.from('payment_methods').select('*').order('name'),
      supabase.from('withdrawal_requirements').select('*')
    ]);

    if (settingsRes.data) {
      const settingsObj: any = {};
      settingsRes.data.forEach(item => {
        settingsObj[item.key] = item.value;
      });
      setSettings(settingsObj);
    }

    setDepositAddresses(addressesRes.data || []);
    setPaymentMethods(paymentMethodsRes.data || []);
    setWithdrawalReqs(reqsRes.data || []);
    setLoading(false);
  };

  const updateSetting = async (key: string, value: any) => {
    // Prepare value so JSON objects are preserved and strings are stored consistently.
    let valueToSave: any = value;

    // If it's a string that looks like JSON, try to parse it so the DB stores structured JSON.
    if (typeof value === 'string') {
      const trimmed = value.trim();
      if ((trimmed.startsWith('{') && trimmed.endsWith('}')) || (trimmed.startsWith('[') && trimmed.endsWith(']'))) {
        try {
          valueToSave = JSON.parse(value);
        } catch (e) {
          // fall back to raw string
          valueToSave = value;
        }
      } else {
        // keep plain strings as-is (the hook that reads these is resilient)
        valueToSave = value;
      }
    }

    // Use upsert so keys that don't exist are created and existing keys are updated.
    const { error } = await supabase
      .from('platform_settings')
      .upsert([{ key, value: valueToSave }], { onConflict: 'key' });

    if (error) {
      toast.error("Failed to update setting");
    } else {
      toast.success("Setting updated successfully");
      fetchData();
    }
  };

  // Save all editable settings in one batch (useful for admin workflow)
  const saveAll = async () => {
    setLoading(true);
    try {
      const rows: any[] = Object.keys(settings).map((k) => ({ key: k, value: settings[k] }));
      const { error } = await supabase
        .from('platform_settings')
        .upsert(rows, { onConflict: 'key' });

      if (error) {
        toast.error('Failed to save settings');
      } else {
        toast.success('Settings saved');
        fetchData();
      }
    } finally {
      setLoading(false);
    }
  };

  const addDepositAddress = async () => {
    if (!newAddress.coin_symbol || !newAddress.address) {
      toast.error("Please fill in all fields");
      return;
    }

    // Generate QR code
    const qrCodeUrl = await QRCode.toDataURL(newAddress.address);

    const { error } = await supabase
      .from('deposit_addresses')
      .insert([{ ...newAddress, qr_code_url: qrCodeUrl }]);

    if (error) {
      toast.error("Failed to add address");
    } else {
      toast.success("Deposit address added");
      setNewAddress({ coin_symbol: "", address: "" });
      fetchData();
    }
  };

  const toggleAddressStatus = async (id: string, isActive: boolean) => {
    const { error } = await supabase
      .from('deposit_addresses')
      .update({ is_active: !isActive })
      .eq('id', id);

    if (error) {
      toast.error("Failed to update address");
    } else {
      toast.success("Address updated");
      fetchData();
    }
  };

  const addPaymentMethod = async () => {
    if (!newPaymentMethod.name || !newPaymentMethod.code) {
      toast.error("Please fill in all fields");
      return;
    }

    // If it's a crypto payment method, generate QR code
    let qrCodeUrl = null;
    if (newPaymentMethod.address && newPaymentMethod.coin_symbol) {
      try {
        qrCodeUrl = await QRCode.toDataURL(newPaymentMethod.address);
      } catch (error) {
        console.error('Error generating QR code:', error);
      }
    }

    const { error } = await supabase
      .from('payment_methods')
      .insert([{ 
        name: newPaymentMethod.name,
        code: newPaymentMethod.code.toUpperCase().replace(/\s+/g, '_'),
        is_active: true,
        icon_url: qrCodeUrl || null
      }]);

    if (error) {
      toast.error("Failed to add payment method");
      console.error(error);
    } else {
      // If it's a crypto address, also add to deposit_addresses
      if (newPaymentMethod.address && newPaymentMethod.coin_symbol) {
        const { error: addrError } = await supabase
          .from('deposit_addresses')
          .insert([{
            coin_symbol: newPaymentMethod.coin_symbol.toUpperCase(),
            address: newPaymentMethod.address,
            qr_code_url: qrCodeUrl,
            is_active: true
          }]);
        
        if (addrError) {
          console.error('Error adding deposit address:', addrError);
        }
      }

      toast.success("Payment method added");
      setNewPaymentMethod({ name: "", code: "", address: "", coin_symbol: "" });
      fetchData();
    }
  };

  const togglePaymentMethodStatus = async (id: string, isActive: boolean) => {
    const { error } = await supabase
      .from('payment_methods')
      .update({ is_active: !isActive })
      .eq('id', id);

    if (error) {
      toast.error("Failed to update payment method");
    } else {
      toast.success("Payment method updated");
      fetchData();
    }
  };

  return (
    <div className="min-h-screen dark bg-background">
      <Navbar />
      
      <div className="container mx-auto px-4 pt-24 pb-12">
        <div className="mb-8 flex items-start justify-between gap-4">
          <div>
            <h1 className="text-4xl font-bold mb-2">Platform Settings</h1>
            <p className="text-muted-foreground">Configure platform settings and information</p>
          </div>
          <div className="flex items-center gap-2">
            <Button onClick={saveAll} className="bg-gradient-primary text-white" disabled={loading}>
              {loading ? 'Saving...' : 'Save All'}
            </Button>
          </div>
        </div>

        <Tabs defaultValue="general" className="space-y-6">
          <TabsList>
            <TabsTrigger value="general">General</TabsTrigger>
            <TabsTrigger value="payment-methods">Payment Methods</TabsTrigger>
            <TabsTrigger value="deposits">Deposit Addresses</TabsTrigger>
            <TabsTrigger value="withdrawals">Withdrawal Settings</TabsTrigger>
            <TabsTrigger value="migrations">Database Migrations</TabsTrigger>
          </TabsList>

          <TabsContent value="general">
            <div className="grid gap-6">
              <Card className="glass p-6">
                <h2 className="text-2xl font-bold mb-4">Site Information</h2>
                <div className="space-y-4">
                  <div>
                    <Label>Exchange Name</Label>
                    <Input
                      value={settings.exchange_name || ""}
                      onChange={(e) => setSettings({ ...settings, exchange_name: e.target.value })}
                      onBlur={(e) => updateSetting('exchange_name', e.target.value)}
                      placeholder="Crypto Exchange"
                    />
                    <p className="text-sm text-muted-foreground mt-1">This name will be displayed across the platform</p>
                  </div>
                  <div>
                    <Label>Logo URL</Label>
                    <Input
                      value={settings.logo_url || ""}
                      onChange={(e) => setSettings({ ...settings, logo_url: e.target.value })}
                      onBlur={(e) => updateSetting('logo_url', e.target.value)}
                      placeholder="https://example.com/logo.png"
                    />
                    <p className="text-sm text-muted-foreground mt-1">Link to your site logo (used in header and social previews)</p>
                  </div>
                  <div>
                    <Label>Website Title</Label>
                    <Input
                      value={settings.site_title || ""}
                      onChange={(e) => setSettings({ ...settings, site_title: e.target.value })}
                      onBlur={(e) => updateSetting('site_title', e.target.value)}
                    />
                  </div>
                  <div>
                    <Label>Website Description</Label>
                    <Textarea
                      value={settings.site_description || ""}
                      onChange={(e) => setSettings({ ...settings, site_description: e.target.value })}
                      onBlur={(e) => updateSetting('site_description', e.target.value)}
                    />
                  </div>
                </div>
              </Card>

              <Card className="glass p-6">
                <h2 className="text-2xl font-bold mb-4">Footer Information</h2>
                <div className="space-y-4">
                  <div>
                    <Label>Company Name</Label>
                    <Input
                      value={settings.footer_info?.company || ""}
                      onChange={(e) => {
                        const newFooter = { ...settings.footer_info, company: e.target.value };
                        setSettings({ ...settings, footer_info: newFooter });
                      }}
                      onBlur={() => updateSetting('footer_info', settings.footer_info)}
                    />
                  </div>
                  <div>
                    <Label>Email</Label>
                    <Input
                      value={settings.footer_info?.email || ""}
                      onChange={(e) => {
                        const newFooter = { ...settings.footer_info, email: e.target.value };
                        setSettings({ ...settings, footer_info: newFooter });
                      }}
                      onBlur={() => updateSetting('footer_info', settings.footer_info)}
                    />
                  </div>
                </div>
              </Card>

              <Card className="glass p-6">
                <h2 className="text-2xl font-bold mb-4">Social Media</h2>
                <div className="grid grid-cols-2 gap-4">
                  {['twitter', 'facebook', 'telegram', 'instagram'].map((platform) => (
                    <div key={platform}>
                      <Label className="capitalize">{platform}</Label>
                      <Input
                        value={settings.social_media?.[platform] || ""}
                        onChange={(e) => {
                          const newSocial = { ...settings.social_media, [platform]: e.target.value };
                          setSettings({ ...settings, social_media: newSocial });
                        }}
                        onBlur={() => updateSetting('social_media', settings.social_media)}
                        placeholder={`https://${platform}.com/...`}
                      />
                    </div>
                  ))}
                </div>
              </Card>
            </div>
          </TabsContent>

          <TabsContent value="payment-methods">
            <Card className="glass p-6">
              <div className="mb-6">
                <h2 className="text-2xl font-bold mb-4">Add Payment Method</h2>
                <div className="space-y-4">
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <Label>Payment Method Name</Label>
                      <Input
                        value={newPaymentMethod.name}
                        onChange={(e) => setNewPaymentMethod({ ...newPaymentMethod, name: e.target.value })}
                        placeholder="Bank Transfer or USDT"
                      />
                    </div>
                    <div>
                      <Label>Code (Unique Identifier)</Label>
                      <Input
                        value={newPaymentMethod.code}
                        onChange={(e) => setNewPaymentMethod({ ...newPaymentMethod, code: e.target.value })}
                        placeholder="BANK_TRANSFER or USDT"
                      />
                    </div>
                  </div>
                  <div className="bg-secondary/50 rounded-lg p-4 border border-border/50">
                    <Label className="text-sm text-muted-foreground mb-2 block">Crypto Address (Optional)</Label>
                    <p className="text-xs text-muted-foreground mb-3">If this is a cryptocurrency payment method, fill in below:</p>
                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <Label className="text-xs">Coin Symbol</Label>
                        <Input
                          value={newPaymentMethod.coin_symbol}
                          onChange={(e) => setNewPaymentMethod({ ...newPaymentMethod, coin_symbol: e.target.value })}
                          placeholder="USDT, BTC, ETH"
                        />
                      </div>
                      <div>
                        <Label className="text-xs">Wallet Address</Label>
                        <Input
                          value={newPaymentMethod.address}
                          onChange={(e) => setNewPaymentMethod({ ...newPaymentMethod, address: e.target.value })}
                          placeholder="0x... or 1A1zP1..."
                        />
                      </div>
                    </div>
                    {newPaymentMethod.address && newPaymentMethod.coin_symbol && (
                      <div className="mt-3 text-xs text-success">
                        ✓ QR code will be generated automatically for this crypto address
                      </div>
                    )}
                  </div>
                  <div className="flex items-center gap-2 mt-2">
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => setNewPaymentMethod({ name: 'ETH (ERC20)', code: 'ETH_ERC20', address: '', coin_symbol: 'ETH' })}
                    >
                      Use ETH (ERC20) template
                    </Button>
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => setNewPaymentMethod({ name: 'BTC (Bitcoin)', code: 'BTC', address: '', coin_symbol: 'BTC' })}
                    >
                      Use BTC (Bitcoin) template
                    </Button>
                  </div>
                </div>
                <Button onClick={addPaymentMethod} className="mt-4">Add Payment Method</Button>
              </div>

              <h2 className="text-2xl font-bold mb-4">Payment Methods</h2>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Name</TableHead>
                    <TableHead>Code</TableHead>
                    <TableHead>Crypto Address</TableHead>
                    <TableHead>QR Code</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {paymentMethods.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={6} className="text-center text-muted-foreground">
                        No payment methods found. Add one above.
                      </TableCell>
                    </TableRow>
                  ) : (
                    paymentMethods.map((method) => {
                      // Find associated deposit address if it's a crypto payment method
                      const cryptoAddress = depositAddresses.find(
                        addr => method.code && method.code.toUpperCase() === addr.coin_symbol.toUpperCase()
                      );
                      return (
                        <TableRow key={method.id}>
                          <TableCell className="font-bold">{method.name}</TableCell>
                          <TableCell className="font-mono text-sm">{method.code}</TableCell>
                          <TableCell>
                            {cryptoAddress ? (
                              <div className="font-mono text-xs break-all max-w-xs">
                                {cryptoAddress.address.substring(0, 20)}...
                              </div>
                            ) : (
                              <span className="text-muted-foreground">-</span>
                            )}
                          </TableCell>
                          <TableCell>
                            {cryptoAddress?.qr_code_url ? (
                              <img src={cryptoAddress.qr_code_url} alt="QR" className="w-16 h-16" />
                            ) : (
                              <span className="text-muted-foreground">-</span>
                            )}
                          </TableCell>
                          <TableCell>
                            <span className={method.is_active ? 'text-success' : 'text-muted-foreground'}>
                              {method.is_active ? 'Active' : 'Inactive'}
                            </span>
                          </TableCell>
                          <TableCell>
                            <Button
                              size="sm"
                              variant={method.is_active ? 'destructive' : 'default'}
                              onClick={() => togglePaymentMethodStatus(method.id, method.is_active)}
                            >
                              {method.is_active ? 'Deactivate' : 'Activate'}
                            </Button>
                          </TableCell>
                        </TableRow>
                      );
                    })
                  )}
                </TableBody>
              </Table>
            </Card>
          </TabsContent>

          <TabsContent value="deposits">
            <Card className="glass p-6">
              <div className="mb-6">
                <h2 className="text-2xl font-bold mb-4">Add Deposit Address</h2>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <Label>Coin Symbol</Label>
                    <Input
                      value={newAddress.coin_symbol}
                      onChange={(e) => setNewAddress({ ...newAddress, coin_symbol: e.target.value })}
                      placeholder="BTC, ETH, USDT"
                    />
                  </div>
                  <div>
                    <Label>Wallet Address</Label>
                    <Input
                      value={newAddress.address}
                      onChange={(e) => setNewAddress({ ...newAddress, address: e.target.value })}
                      placeholder="0x..."
                    />
                  </div>
                </div>
                <div className="flex items-center gap-2 mt-3">
                  <Button size="sm" variant="outline" onClick={() => setNewAddress({ ...newAddress, coin_symbol: 'BTC' })}>Use BTC</Button>
                  <Button size="sm" variant="outline" onClick={() => setNewAddress({ ...newAddress, coin_symbol: 'ETH' })}>Use ETH</Button>
                </div>
                <Button onClick={addDepositAddress} className="mt-4">Add Address</Button>
              </div>

              <h2 className="text-2xl font-bold mb-4">Active Deposit Addresses</h2>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Coin</TableHead>
                    <TableHead>Address</TableHead>
                    <TableHead>QR Code</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {depositAddresses.map((addr) => (
                    <TableRow key={addr.id}>
                      <TableCell className="font-bold">{addr.coin_symbol}</TableCell>
                      <TableCell className="font-mono text-sm">{addr.address}</TableCell>
                      <TableCell>
                        {addr.qr_code_url && (
                          <img src={addr.qr_code_url} alt="QR" className="w-16 h-16" />
                        )}
                      </TableCell>
                      <TableCell>{addr.is_active ? 'Active' : 'Inactive'}</TableCell>
                      <TableCell>
                        <Button
                          size="sm"
                          variant={addr.is_active ? 'destructive' : 'default'}
                          onClick={() => toggleAddressStatus(addr.id, addr.is_active)}
                        >
                          {addr.is_active ? 'Deactivate' : 'Activate'}
                        </Button>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </Card>
          </TabsContent>

          <TabsContent value="withdrawals">
            <Card className="glass p-6">
              <h2 className="text-2xl font-bold mb-4">Withdrawal Requirements</h2>
              <p className="text-muted-foreground mb-6">
                Configure minimum balance and requirements for withdrawals
              </p>
              {withdrawalReqs.length > 0 && (
                <div className="space-y-4">
                  <div>
                    <Label>Minimum Balance</Label>
                    <Input
                      type="number"
                      step="0.00000001"
                      defaultValue={withdrawalReqs[0].min_balance}
                      onBlur={(e) => {
                        supabase
                          .from('withdrawal_requirements')
                          .update({ min_balance: parseFloat(e.target.value) })
                          .eq('id', withdrawalReqs[0].id)
                          .then(() => toast.success("Updated"));
                      }}
                    />
                  </div>
                  <div>
                    <Label>Fee Percentage</Label>
                    <Input
                      type="number"
                      step="0.1"
                      defaultValue={withdrawalReqs[0].fee_percentage}
                      onBlur={(e) => {
                        supabase
                          .from('withdrawal_requirements')
                          .update({ fee_percentage: parseFloat(e.target.value) })
                          .eq('id', withdrawalReqs[0].id)
                          .then(() => toast.success("Updated"));
                      }}
                    />
                  </div>
                  <div>
                    <Label>Daily Limit</Label>
                    <Input
                      type="number"
                      defaultValue={withdrawalReqs[0].daily_limit || ""}
                      onBlur={(e) => {
                        supabase
                          .from('withdrawal_requirements')
                          .update({ daily_limit: e.target.value ? parseFloat(e.target.value) : null })
                          .eq('id', withdrawalReqs[0].id)
                          .then(() => toast.success("Updated"));
                      }}
                    />
                  </div>
                </div>
              )}
            </Card>
          </TabsContent>

          <TabsContent value="migrations">
            <Card className="glass p-6">
              <h2 className="text-2xl font-bold mb-4">Bonus Countdown Migration</h2>
              <p className="text-muted-foreground mb-6">
                Run this migration to add the bonus countdown feature to user profiles.
              </p>
              
              <div className="space-y-4">
                <Button 
                  onClick={async () => {
                    try {
                      toast.info("Running migration... This may take a moment.");
                      
                      // Check if column exists by trying to select it
                      const { error: checkError } = await supabase
                        .from('profiles')
                        .select('bonus_countdown_reset_at')
                        .limit(1);
                      
                      if (checkError && checkError.message.includes('column') && checkError.message.includes('does not exist')) {
                        toast.error("Migration requires database admin access. Please run the SQL in Supabase SQL Editor.");
                        toast.info("Open Supabase Dashboard -> SQL Editor and paste the migration SQL.");
                      } else {
                        // Try to initialize countdowns for existing users
                        const { data: profiles } = await supabase
                          .from('profiles')
                          .select('id, bonus_countdown_reset_at')
                          .is('bonus_countdown_reset_at', null);
                        
                        if (profiles && profiles.length > 0) {
                          const newResetTime = new Date();
                          newResetTime.setDate(newResetTime.getDate() + 5);
                          
                          const { error: updateError } = await supabase
                            .from('profiles')
                            .update({ bonus_countdown_reset_at: newResetTime.toISOString() })
                            .is('bonus_countdown_reset_at', null);
                          
                          if (updateError) {
                            toast.error("Partial migration completed. Some steps require SQL Editor.");
                          } else {
                            toast.success("Migration completed successfully!");
                          }
                        } else {
                          toast.success("Migration already applied!");
                        }
                      }
                    } catch (err: any) {
                      toast.error("Migration requires database admin access.");
                      console.error(err);
                    }
                  }}
                  className="bg-gradient-primary text-white"
                >
                  Run Migration
                </Button>

                <div className="mt-6 p-4 bg-muted rounded-lg">
                  <h3 className="font-bold mb-2">Manual Migration Instructions</h3>
                  <p className="text-sm text-muted-foreground mb-4">
                    If the button above doesn't work, you can run the migration manually:
                  </p>
                  <ol className="list-decimal list-inside space-y-2 text-sm text-muted-foreground mb-4">
                    <li>Go to your Supabase Dashboard</li>
                    <li>Navigate to SQL Editor</li>
                    <li>Click "New Query"</li>
                    <li>Copy and paste the SQL below</li>
                    <li>Click "Run" to execute</li>
                  </ol>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={async () => {
                      const sql = `-- Add bonus countdown reset timestamp to profiles table
ALTER TABLE public.profiles
ADD COLUMN IF NOT EXISTS bonus_countdown_reset_at timestamp with time zone;

-- Create function to initialize countdown for new users or reset expired countdowns
CREATE OR REPLACE FUNCTION public.initialize_bonus_countdown()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  -- If countdown_reset_at is NULL or has passed, set it to 5 days from now
  IF NEW.bonus_countdown_reset_at IS NULL OR NEW.bonus_countdown_reset_at < NOW() THEN
    NEW.bonus_countdown_reset_at := NOW() + INTERVAL '5 days';
  END IF;
  RETURN NEW;
END;
$$;

-- Create trigger to auto-initialize countdown on profile insert/update
DROP TRIGGER IF EXISTS trigger_initialize_bonus_countdown ON public.profiles;
CREATE TRIGGER trigger_initialize_bonus_countdown
  BEFORE INSERT OR UPDATE ON public.profiles
  FOR EACH ROW
  EXECUTE FUNCTION public.initialize_bonus_countdown();

-- Initialize countdown for existing users who don't have one
UPDATE public.profiles
SET bonus_countdown_reset_at = NOW() + INTERVAL '5 days'
WHERE bonus_countdown_reset_at IS NULL;`;
                      
                      try {
                        await navigator.clipboard.writeText(sql);
                        toast.success("SQL copied to clipboard! Paste it in Supabase SQL Editor.");
                      } catch (e) {
                        toast.error("Failed to copy. Please copy manually from the file: supabase/migrations/20250101000003_add_bonus_countdown.sql");
                      }
                    }}
                  >
                    Copy SQL to Clipboard
                  </Button>
                </div>
              </div>
            </Card>
          </TabsContent>
        </Tabs>
      </div>
    </div>
  );
};

export default AdminSettings;
