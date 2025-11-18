import { Link, Outlet, useNavigate } from "react-router-dom";
import { LogOut, Users, Settings, Home, CreditCard, Box, FileText, PieChart } from "lucide-react";
import { useAuth } from "@/contexts/AuthContext";

const NavLink = ({ to, children }: { to: string; children: React.ReactNode }) => (
  <Link to={to} className="block px-4 py-2 rounded-md hover:bg-muted transition-colors">
    {children}
  </Link>
);

export const AdminLayout = () => {
  const { signOut } = useAuth();
  const navigate = useNavigate();

  const handleSignOut = async () => {
    await signOut();
    navigate('/login');
  };

  return (
    <div className="min-h-screen bg-background text-foreground">
      <div className="max-w-[1400px] mx-auto px-4">
        <div className="flex items-center justify-between py-4">
          <div className="flex items-center gap-3">
            <Link to="/admin" className="text-xl font-semibold">Admin Panel</Link>
            <span className="text-sm text-muted-foreground">Control center</span>
          </div>
          <div className="flex items-center gap-3">
            <button onClick={handleSignOut} className="btn btn-ghost flex items-center gap-2">
              <LogOut size={16} /> Sign out
            </button>
          </div>
        </div>
      </div>

      <div className="max-w-[1400px] mx-auto px-4 grid grid-cols-12 gap-6">
        <aside className="col-span-12 md:col-span-3 lg:col-span-2 bg-card p-4 rounded-md sticky top-6 h-[calc(100vh-4rem)] overflow-auto">
          <nav className="flex flex-col gap-2">
            <NavLink to="/admin"><Home size={14} className="inline mr-2" /> Dashboard</NavLink>
            <NavLink to="/admin/users"><Users size={14} className="inline mr-2" /> Users</NavLink>
            <NavLink to="/admin/wallets"><CreditCard size={14} className="inline mr-2" /> Wallets</NavLink>
            <NavLink to="/admin/p2p"><Box size={14} className="inline mr-2" /> P2P</NavLink>
            <NavLink to="/admin/gift-cards"><FileText size={14} className="inline mr-2" /> Gift Cards</NavLink>
            <NavLink to="/admin/kyc"><PieChart size={14} className="inline mr-2" /> KYC</NavLink>
            <NavLink to="/admin/settings"><Settings size={14} className="inline mr-2" /> Settings</NavLink>
          </nav>
        </aside>

        <main className="col-span-12 md:col-span-9 lg:col-span-10 py-6">
          <div className="bg-card p-6 rounded-md shadow-sm">
            <Outlet />
          </div>
        </main>
      </div>
    </div>
  );
};

export default AdminLayout;
