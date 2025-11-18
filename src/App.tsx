import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import ExchangeNameUpdater from "@/components/ExchangeNameUpdater";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import { AuthProvider } from "@/contexts/AuthContext";
import { ProtectedRoute } from "@/components/ProtectedRoute";
import Home from "./pages/Home";
import Login from "./pages/Login";
import Signup from "./pages/Signup";
import Dashboard from "./pages/Dashboard";
import Wallets from "./pages/user/Wallets";
import P2P from "./pages/user/P2P";
import Investments from "./pages/user/Investments";
import GiftCards from "./pages/user/GiftCards";
import Profile from "./pages/user/Profile";
import Settings from "./pages/user/Settings";
import KYCSubmission from "./pages/user/KYCSubmission";
import Withdraw from "./pages/user/Withdraw";
import AdminDashboard from "./pages/admin/AdminDashboard";
import AdminUsers from "./pages/admin/AdminUsers";
import AdminWallets from "./pages/admin/AdminWallets";
import AdminP2P from "./pages/admin/AdminP2P";
import AdminInvestments from "./pages/admin/AdminInvestments";
import AdminGiftCards from "./pages/admin/AdminGiftCards";
import AdminKYC from "./pages/admin/AdminKYC";
import AdminBonuses from "./pages/admin/AdminBonuses";
import AdminSettings from "./pages/admin/AdminSettings";
import AdminCoins from "./pages/admin/AdminCoins";
import AdminWithdrawals from "./pages/admin/AdminWithdrawals";
import AdminVerifications from "./pages/admin/AdminVerifications";
import AdminLayout from "@/components/admin/AdminLayout";
import NotFound from "./pages/NotFound";

const queryClient = new QueryClient();

const App = () => (
  <QueryClientProvider client={queryClient}>
    <TooltipProvider>
      <ExchangeNameUpdater />
      <Toaster />
      <Sonner />
      <BrowserRouter>
        <AuthProvider>
          <Routes>
            <Route path="/" element={<Home />} />
            <Route path="/login" element={<Login />} />
            <Route path="/signup" element={<Signup />} />
            
            {/* Protected User Routes */}
            <Route path="/dashboard" element={<ProtectedRoute><Dashboard /></ProtectedRoute>} />
            <Route path="/wallets" element={<ProtectedRoute><Wallets /></ProtectedRoute>} />
            <Route path="/p2p" element={<ProtectedRoute><P2P /></ProtectedRoute>} />
            <Route path="/investments" element={<ProtectedRoute><Investments /></ProtectedRoute>} />
            <Route path="/gift-cards" element={<ProtectedRoute><GiftCards /></ProtectedRoute>} />
            <Route path="/profile" element={<ProtectedRoute><Profile /></ProtectedRoute>} />
            <Route path="/settings" element={<ProtectedRoute><Settings /></ProtectedRoute>} />
            <Route path="/kyc" element={<ProtectedRoute><KYCSubmission /></ProtectedRoute>} />
            <Route path="/withdraw" element={<ProtectedRoute><Withdraw /></ProtectedRoute>} />
            
            {/* Protected Admin Routes (nested under a persistent layout) */}
            <Route path="/admin" element={<ProtectedRoute adminOnly><AdminLayout /></ProtectedRoute>}>
              <Route index element={<AdminDashboard />} />
              <Route path="users" element={<AdminUsers />} />
              <Route path="wallets" element={<AdminWallets />} />
              <Route path="p2p" element={<AdminP2P />} />
              <Route path="investments" element={<AdminInvestments />} />
              <Route path="gift-cards" element={<AdminGiftCards />} />
              <Route path="kyc" element={<AdminKYC />} />
              <Route path="bonuses" element={<AdminBonuses />} />
              <Route path="settings" element={<AdminSettings />} />
              <Route path="coins" element={<AdminCoins />} />
              <Route path="withdrawals" element={<AdminWithdrawals />} />
              <Route path="verifications" element={<AdminVerifications />} />
            </Route>
            
            {/* Catch-all */}
            <Route path="*" element={<NotFound />} />
          </Routes>
        </AuthProvider>
      </BrowserRouter>
    </TooltipProvider>
  </QueryClientProvider>
);

export default App;
