import { useEffect, useState } from "react";
import { Navbar } from "@/components/Navbar";
import { Card } from "@/components/ui/card";
import { Users, Wallet, TrendingUp, Gift, DollarSign, Shield, Coins, ArrowUpRight, Award, CheckCircle2, Settings } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { Link } from "react-router-dom";

const AdminDashboard = () => {
  const [stats, setStats] = useState({
    totalUsers: 0,
    activeTradesCount: 0,
    totalInvestedCount: 0,
    pendingGiftCards: 0,
    pendingKYC: 0,
    pendingWithdrawals: 0,
    totalCoins: 0,
  });

  useEffect(() => {
    fetchStats();
  }, []);

  const fetchStats = async () => {
    const [users, trades, investments, giftCardSales, kycSubmissions, withdrawals, coins] = await Promise.all([
      supabase.from('profiles').select('id', { count: 'exact', head: true }),
      supabase.from('p2p_trades').select('id', { count: 'exact', head: true }).in('status', ['pending', 'paid']),
      supabase.from('user_investments').select('id', { count: 'exact', head: true }).eq('status', 'active'),
      supabase.from('gift_card_sales').select('id', { count: 'exact', head: true }).eq('status', 'pending'),
      supabase.from('kyc_submissions').select('id', { count: 'exact', head: true }).eq('status', 'pending'),
      supabase.from('withdrawal_requests').select('id', { count: 'exact', head: true }).eq('status', 'pending'),
      supabase.from('coins').select('id', { count: 'exact', head: true }),
    ]);

    setStats({
      totalUsers: users.count || 0,
      activeTradesCount: trades.count || 0,
      totalInvestedCount: investments.count || 0,
      pendingGiftCards: giftCardSales.count || 0,
      pendingKYC: kycSubmissions.count || 0,
      pendingWithdrawals: withdrawals.count || 0,
      totalCoins: coins.count || 0,
    });
  };

  const adminCards = [
    { title: "User Management", icon: <Users />, link: "/admin/users", count: stats.totalUsers },
    { title: "Wallet Management", icon: <Wallet />, link: "/admin/wallets", count: null },
    { title: "P2P Management", icon: <TrendingUp />, link: "/admin/p2p", count: stats.activeTradesCount },
    { title: "Investment Pools", icon: <DollarSign />, link: "/admin/investments", count: stats.totalInvestedCount },
    { title: "Gift Cards", icon: <Gift />, link: "/admin/gift-cards", count: stats.pendingGiftCards },
    { title: "KYC Management", icon: <Shield />, link: "/admin/kyc", count: stats.pendingKYC },
    { title: "Withdrawals", icon: <ArrowUpRight />, link: "/admin/withdrawals", count: stats.pendingWithdrawals },
    { title: "Bonuses", icon: <Award />, link: "/admin/bonuses", count: null },
    { title: "Coins", icon: <Coins />, link: "/admin/coins", count: stats.totalCoins },
    { title: "Verifications", icon: <CheckCircle2 />, link: "/admin/verifications", count: null },
    { title: "Settings", icon: <Settings />, link: "/admin/settings", count: null },
  ];

  return (
    <div className="min-h-screen dark bg-background">
      <Navbar />
      
      <div className="container mx-auto px-4 pt-24 pb-12">
        <div className="mb-8">
          <h1 className="text-4xl font-bold mb-2">Admin Dashboard</h1>
          <p className="text-muted-foreground">Manage and monitor platform operations</p>
        </div>

        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6 mb-12">
          {adminCards.map((card, i) => (
            <Link key={i} to={card.link}>
              <Card className="glass p-6 hover:shadow-glow transition-all cursor-pointer group">
                <div className="flex items-center justify-between mb-4">
                  <div className="w-14 h-14 rounded-xl bg-gradient-primary flex items-center justify-center text-primary-foreground group-hover:scale-110 transition-transform">
                    {card.icon}
                  </div>
                  {card.count !== null && (
                    <div className="text-right">
                      <div className="text-3xl font-bold">{card.count}</div>
                    </div>
                  )}
                </div>
                <h3 className="text-xl font-bold">{card.title}</h3>
              </Card>
            </Link>
          ))}
        </div>

        <div className="grid md:grid-cols-2 gap-6">
          <Card className="glass p-6">
            <h2 className="text-2xl font-bold mb-6">Recent Activity</h2>
            <div className="space-y-4 text-sm">
              <div className="flex items-center justify-between py-2 border-b border-border">
                <span className="text-muted-foreground">New user registration</span>
                <span className="font-semibold">2 mins ago</span>
              </div>
              <div className="flex items-center justify-between py-2 border-b border-border">
                <span className="text-muted-foreground">P2P trade completed</span>
                <span className="font-semibold">15 mins ago</span>
              </div>
              <div className="flex items-center justify-between py-2 border-b border-border">
                <span className="text-muted-foreground">Gift card submission</span>
                <span className="font-semibold">1 hour ago</span>
              </div>
            </div>
          </Card>

          <Card className="glass p-6">
            <h2 className="text-2xl font-bold mb-6">Quick Actions</h2>
            <div className="space-y-3">
              <Link to="/admin/users">
                <div className="p-3 rounded-lg bg-secondary/50 hover:bg-secondary cursor-pointer transition-colors">
                  Manage Users
                </div>
              </Link>
              <Link to="/admin/settings">
                <div className="p-3 rounded-lg bg-secondary/50 hover:bg-secondary cursor-pointer transition-colors">
                  Platform Settings
                </div>
              </Link>
              <Link to="/admin/kyc">
                <div className="p-3 rounded-lg bg-secondary/50 hover:bg-secondary cursor-pointer transition-colors">
                  Review KYC Submissions
                </div>
              </Link>
            </div>
          </Card>
        </div>
      </div>
    </div>
  );
};

export default AdminDashboard;
