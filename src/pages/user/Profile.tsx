import { useState, useEffect } from "react";
import { Navbar } from "@/components/Navbar";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { toast } from "sonner";
import { User, Mail, Phone, MapPin, Shield, Gift } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { BonusCountdown } from "@/components/BonusCountdown";

const Profile = () => {
  const { user } = useAuth();
  const [profile, setProfile] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [formData, setFormData] = useState({
    full_name: "",
    phone: "",
    country: ""
  });

  useEffect(() => {
    if (user) {
      fetchProfile();
    }
  }, [user]);

  const fetchProfile = async () => {
    const { data } = await supabase
      .from('profiles')
      .select('*, user_roles(role)')
      .eq('id', user!.id)
      .single();
    
    if (data) {
      setProfile(data);
      setFormData({
        full_name: data.full_name || "",
        phone: data.phone || "",
        country: data.country || ""
      });
      
      // Check if countdown has expired and reset if needed
      if (data.bonus_countdown_reset_at) {
        const resetTime = new Date(data.bonus_countdown_reset_at).getTime();
        const now = new Date().getTime();
        if (resetTime <= now) {
          await resetCountdown();
        }
      } else {
        // Initialize countdown if it doesn't exist
        await resetCountdown();
      }
    }
    setLoading(false);
  };

  const resetCountdown = async () => {
    if (!user) return;
    try {
      const newResetTime = new Date();
      newResetTime.setDate(newResetTime.getDate() + 5); // 5 days from now
      
      const { error } = await supabase
        .from('profiles')
        .update({ bonus_countdown_reset_at: newResetTime.toISOString() })
        .eq('id', user.id);

      if (error) {
        console.error('Failed to reset countdown', error);
      } else {
        // Refresh profile to get updated countdown
        await fetchProfile();
        toast.success('Bonus countdown updated!');
      }
    } catch (e) {
      console.error('Failed to reset countdown', e);
    }
  };

  const updateProfile = async () => {
    const { error } = await supabase
      .from('profiles')
      .update(formData)
      .eq('id', user!.id);

    if (error) {
      toast.error("Failed to update profile");
    } else {
      toast.success("Profile updated successfully");
      fetchProfile();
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
        <h1 className="text-4xl font-bold mb-8">My Profile</h1>

        <div className="grid gap-6">
          {/* Profile Overview */}
          <Card className="glass p-6">
            <div className="flex items-center gap-6 mb-6">
              <div className="w-20 h-20 rounded-full bg-gradient-primary flex items-center justify-center">
                <span className="text-3xl font-bold text-primary-foreground">
                  {formData.full_name.charAt(0).toUpperCase()}
                </span>
              </div>
              <div>
                <h2 className="text-2xl font-bold">{formData.full_name}</h2>
                <div className="flex items-center gap-2 mt-2">
                  <Badge variant="outline">
                    {profile?.user_roles?.[0]?.role || 'user'}
                  </Badge>
                  <Badge variant="outline" className={
                    profile?.kyc_status === 'approved' ? 'border-success text-success' :
                    profile?.kyc_status === 'rejected' ? 'border-destructive text-destructive' :
                    'border-warning text-warning'
                  }>
                    KYC: {profile?.kyc_status}
                  </Badge>
                </div>
              </div>
            </div>
          </Card>

          {/* Account Information */}
          <Card className="glass p-6">
            <h3 className="text-xl font-bold mb-4 flex items-center gap-2">
              <User className="w-5 h-5" />
              Account Information
            </h3>
            
            <div className="space-y-4">
              <div>
                <Label>Email</Label>
                <div className="flex items-center gap-2 mt-1">
                  <Mail className="w-4 h-4 text-muted-foreground" />
                  <span className="text-muted-foreground">{user?.email}</span>
                </div>
              </div>

              <div>
                <Label>Full Name</Label>
                <Input
                  value={formData.full_name}
                  onChange={(e) => setFormData({ ...formData, full_name: e.target.value })}
                  placeholder="Enter your full name"
                />
              </div>

              <div>
                <Label>Phone Number</Label>
                <div className="flex items-center gap-2">
                  <Phone className="w-4 h-4 text-muted-foreground" />
                  <Input
                    value={formData.phone}
                    onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                    placeholder="+1234567890"
                  />
                </div>
              </div>

              <div>
                <Label>Country</Label>
                <div className="flex items-center gap-2">
                  <MapPin className="w-4 h-4 text-muted-foreground" />
                  <Input
                    value={formData.country}
                    onChange={(e) => setFormData({ ...formData, country: e.target.value })}
                    placeholder="United States"
                  />
                </div>
              </div>

              <Button onClick={updateProfile} className="bg-gradient-primary">
                Update Profile
              </Button>
            </div>
          </Card>

          {/* Bonus Countdown */}
          {profile?.bonus_countdown_reset_at && (
            <Card className="glass p-6">
              <h3 className="text-xl font-bold mb-4 flex items-center gap-2">
                <Gift className="w-5 h-5" />
                Bonus Countdown
              </h3>
              <BonusCountdown 
                resetAt={profile.bonus_countdown_reset_at} 
                onReset={resetCountdown}
              />
            </Card>
          )}

          {/* Security */}
          <Card className="glass p-6">
            <h3 className="text-xl font-bold mb-4 flex items-center gap-2">
              <Shield className="w-5 h-5" />
              Security Settings
            </h3>
            
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <div className="font-semibold">Two-Factor Authentication</div>
                  <div className="text-sm text-muted-foreground">
                    {profile?.two_fa_enabled ? 'Enabled' : 'Not enabled'}
                  </div>
                </div>
                <Badge variant={profile?.two_fa_enabled ? 'default' : 'secondary'}>
                  {profile?.two_fa_enabled ? 'Active' : 'Inactive'}
                </Badge>
              </div>
            </div>
          </Card>
        </div>
      </div>
    </div>
  );
};

export default Profile;