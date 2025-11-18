import { Button } from "@/components/ui/button";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "@/contexts/AuthContext";
import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { User, Settings, LogOut, Shield, FileText, ArrowUpRight } from "lucide-react";
import { useExchangeName } from "@/hooks/useExchangeName";

export const Navbar = () => {
  const { user, isAdmin, signOut } = useAuth();
  const navigate = useNavigate();
  const exchangeName = useExchangeName();
  const [logoUrl, setLogoUrl] = useState<string | null>(null);

  useEffect(() => {
    const fetchLogo = async () => {
      const { data } = await supabase
        .from('platform_settings')
        .select('value')
        .eq('key', 'logo_url')
        .maybeSingle();

      if (data && data.value) {
        if (typeof data.value === 'string') {
          setLogoUrl(data.value);
        } else if (typeof data.value === 'object') {
          const maybeUrl = (data.value as any).url ?? null;
          setLogoUrl(typeof maybeUrl === 'string' ? maybeUrl : null);
        }
      }
    };

    fetchLogo();

    const subscription = supabase
      .channel('platform_settings_logo')
      .on('postgres_changes', {
        event: '*',
        schema: 'public',
        table: 'platform_settings',
        filter: 'key=eq.logo_url'
      }, () => {
        fetchLogo();
      })
      .subscribe();

    return () => { subscription.unsubscribe(); };
  }, []);

  return (
    <nav className="fixed top-0 left-0 right-0 z-50 glass border-b border-border">
      <div className="container mx-auto px-4 py-4">
        <div className="flex items-center justify-between">
          <Link to={user ? "/dashboard" : "/"} className="flex items-center gap-2">
            {logoUrl ? (
              <img src={logoUrl} alt={exchangeName ?? "Logo"} className="w-10 h-10 rounded-lg object-cover" />
            ) : (
              <div className="w-10 h-10 rounded-lg bg-gradient-primary flex items-center justify-center">
                <span className="text-2xl font-bold text-primary-foreground">{exchangeName?.charAt(0)?.toUpperCase() || 'C'}</span>
              </div>
            )}
            {/* Hide full site name on small screens and show only the logo; show full name on sm+ */}
            <span className="hidden sm:inline-block text-2xl font-bold gradient-text ml-2">{exchangeName}</span>
          </Link>
          
          <div className="hidden md:flex items-center gap-6">
            {user ? (
              <>
                <Link to="/dashboard" className="text-muted-foreground hover:text-primary transition-colors">Dashboard</Link>
                <Link to="/wallets" className="text-muted-foreground hover:text-primary transition-colors">Wallets</Link>
                <Link to="/p2p" className="text-muted-foreground hover:text-primary transition-colors">Arbitrage Selling</Link>
                <Link to="/investments" className="text-muted-foreground hover:text-primary transition-colors">Invest</Link>
                <Link to="/gift-cards" className="text-muted-foreground hover:text-primary transition-colors">Gift Cards</Link>
              </>
            ) : (
              <>
                <Link to="/login" className="text-muted-foreground hover:text-primary transition-colors">Trade</Link>
                <Link to="/login" className="text-muted-foreground hover:text-primary transition-colors">Arbitrage Selling</Link>
                <Link to="/login" className="text-muted-foreground hover:text-primary transition-colors">Invest</Link>
                <Link to="/login" className="text-muted-foreground hover:text-primary transition-colors">Gift Cards</Link>
              </>
            )}
          </div>

          <div className="flex items-center gap-3">
            {user ? (
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button variant="ghost" size="icon" className="rounded-full">
                    <div className="w-10 h-10 rounded-full bg-gradient-primary flex items-center justify-center">
                      <User className="w-5 h-5 text-primary-foreground" />
                    </div>
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="w-56">
                  <div className="px-2 py-1.5 text-sm font-semibold">{user.email}</div>
                  <DropdownMenuSeparator className="bg-border" />
                  {isAdmin && (
                    <>
                      <DropdownMenuItem onClick={() => navigate("/admin")} className="cursor-pointer">
                        <Shield className="mr-2 h-4 w-4" />
                        Admin Panel
                      </DropdownMenuItem>
                      <DropdownMenuSeparator className="bg-border" />
                    </>
                  )}
                  <DropdownMenuItem onClick={() => navigate("/profile")} className="cursor-pointer">
                    <User className="mr-2 h-4 w-4" />
                    Profile
                  </DropdownMenuItem>
                  <DropdownMenuItem onClick={() => navigate("/kyc")} className="cursor-pointer">
                    <FileText className="mr-2 h-4 w-4" />
                    KYC Verification
                  </DropdownMenuItem>
                  <DropdownMenuItem onClick={() => navigate("/withdraw")} className="cursor-pointer">
                    <ArrowUpRight className="mr-2 h-4 w-4" />
                    Withdraw
                  </DropdownMenuItem>
                  <DropdownMenuItem onClick={() => navigate("/settings")} className="cursor-pointer">
                    <Settings className="mr-2 h-4 w-4" />
                    Settings
                  </DropdownMenuItem>
                  <DropdownMenuSeparator className="bg-border" />
                  <DropdownMenuItem onClick={signOut} className="cursor-pointer text-destructive">
                    <LogOut className="mr-2 h-4 w-4" />
                    Log Out
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            ) : (
              <>
                <Link to="/login">
                  <Button variant="ghost">Log In</Button>
                </Link>
                <Link to="/signup">
                  <Button className="bg-gradient-primary hover:opacity-90">Sign Up</Button>
                </Link>
              </>
            )}
          </div>
        </div>
      </div>
    </nav>
  );
};
