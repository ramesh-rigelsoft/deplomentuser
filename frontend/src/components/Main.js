import React, { Suspense, lazy, useEffect } from 'react';
import { Routes, Route, Navigate, useLocation, useNavigate } from 'react-router-dom';
import { setNavigate } from './navigationService';

import LoginForm from './LoginForm';
import SignupForm from './SignupForm';
import ProtectedRoute from '../security/ProtectedRoute';
import SubscriptionFeatureRoute from '../security/SubscriptionFeatureRoute';
import Dashboards from './Dashboards';
import EditProfile from './EditProfile';
import ResetPassword from './ResetPassword';
import RolePermissionManager from './RolePermissionManager';
import AddSubUser from './AddSubUser';
import OfficeBranch from './OfficeBranch';
import InventoryDashboardAdvanced from './branchLive/InventoryDashboardAdvanced';
import LiveInventory from './branchLive/LiveInventory';
import BranchSalesReport from './branchLive/BranchSalesReport';
import BranchEntryReport from './branchLive/BranchEntryReport';
import ShopExpense from './branchLive/ShopExpense';
import GarbageList from './branchLive/GarbageList';
import RepairDeviceList from './branchLive/RepairDeviceList';
import BranchDashboard from '../pages/BranchDashboard';
import LowStockAlert from '../pages/LowStockAlert';
import SubscriptionPlanList from './SubscriptionList';
import Home from './Home';
import OnlineOrderPage from '../pages/OnlineOrderPage';
import DemoBookingModal from './DemoBookingModal';
import SeoHead from './SeoHead';
import { SOLUTION_PAGES } from '../seo/seoHelpers';

// Super Admin Module
import SuperAdminLogin from '../superadmin/SuperAdminLogin';
import SuperAdminProtectedRoute from '../superadmin/SuperAdminProtectedRoute';
import SuperAdminDashboard from '../superadmin/SuperAdminDashboard';
import SubscriptionPlans from '../superadmin/SubscriptionPlans';
import DiscountCoupons from '../superadmin/DiscountCoupons';
import CustomOffers from '../superadmin/CustomOffers';
import SubscriptionSalesReport from '../superadmin/SubscriptionSalesReport';
import OwnersManagement from '../superadmin/OwnersManagement';
import SuperAdminSubscriptions from '../superadmin/SuperAdminSubscriptions';
import SuperAdminPayments from '../superadmin/SuperAdminPayments';
import SuperAdminInvoices from '../superadmin/SuperAdminInvoices';
import SuperAdminLanguages from '../superadmin/SuperAdminLanguages';
import SuperAdminOnline from '../superadmin/SuperAdminOnline';

// Lazy-loaded Public SEO Pages for optimal Core Web Vitals & code splitting
const SolutionLandingPage = lazy(() => import('../pages/SolutionLandingPage'));
const AboutPage = lazy(() => import('../pages/AboutPage'));
const ContactPage = lazy(() => import('../pages/ContactPage'));
const BlogIndexPage = lazy(() => import('../pages/BlogIndexPage'));
const BlogArticlePage = lazy(() => import('../pages/BlogArticlePage'));

const PUBLIC_SEO_PATHS = new Set([
  '/',
  '/book-order',
  '/about',
  '/contact',
  '/blog',
  ...SOLUTION_PAGES.map((p) => p.slug),
]);

function PrivateRouteSeoGuard() {
  const { pathname } = useLocation();
  const isPublicSeoRoute =
    PUBLIC_SEO_PATHS.has(pathname) || pathname.startsWith('/blog/');

  if (isPublicSeoRoute) {
    return null;
  }

  return (
    <SeoHead
      title="QunicApp Workspace"
      description="QunicApp cloud mobile shop management and billing workspace."
      canonicalPath={pathname}
      noIndex={true}
    />
  );
}

const PageLoader = () => (
  <div className="d-flex align-items-center justify-content-center" style={{ minHeight: '60vh' }}>
    <div className="spinner-border text-primary" role="status">
      <span className="visually-hidden">Loading...</span>
    </div>
  </div>
);

export default function Main() {
  const navigate = useNavigate();

  useEffect(() => {
    setNavigate(navigate);
  }, [navigate]);

  return (
    <>
      <PrivateRouteSeoGuard />
      <Suspense fallback={<PageLoader />}>
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/book-order" element={<OnlineOrderPage />} />
          <Route path="/book-demo" element={<DemoBookingModal asPage={true} open={true} />} />

          {/* Public SEO Landing Pages (Keyword-to-Page Mapped) */}
          {SOLUTION_PAGES.map((sol) => (
            <Route
              key={sol.slug}
              path={sol.slug}
              element={<SolutionLandingPage slug={sol.slug} />}
            />
          ))}

          {/* Public Company & Blog SEO Pages */}
          <Route path="/about" element={<AboutPage />} />
          <Route path="/contact" element={<ContactPage />} />
          <Route path="/blog" element={<BlogIndexPage />} />
          <Route path="/blog/:slug" element={<BlogArticlePage />} />

          {/* Application & Private Auth Routes */}
          <Route path="/login" element={<LoginForm />} />
          <Route path="/signup" element={<SignupForm />} />
          <Route path="/dashboard" element={<ProtectedRoute><Dashboards /></ProtectedRoute>} />

          <Route path="/editProfile" element={<ProtectedRoute><EditProfile /></ProtectedRoute>} />
          <Route path="/profile" element={<ProtectedRoute><EditProfile /></ProtectedRoute>} />
          <Route path="/resetPassword" element={<ProtectedRoute><ResetPassword /></ProtectedRoute>} />

          <Route path="/rolesPermission" element={<ProtectedRoute><RolePermissionManager /></ProtectedRoute>} />
          <Route path="/addSubUser" element={<ProtectedRoute><AddSubUser /></ProtectedRoute>} />
          <Route path="/officeLocation" element={<ProtectedRoute><OfficeBranch /></ProtectedRoute>} />
          <Route
            path="/branchs"
            element={
              <ProtectedRoute>
                <SubscriptionFeatureRoute feature="multipleBranch" featureLabel="Branch Management" requiredPlanHint="Enterprise">
                  <BranchDashboard />
                </SubscriptionFeatureRoute>
              </ProtectedRoute>
            }
          />
          <Route path="/subscriptionPlanList" element={<ProtectedRoute><SubscriptionPlanList /></ProtectedRoute>} />
          <Route
            path="/lowStockAlert"
            element={
              <ProtectedRoute>
                <SubscriptionFeatureRoute feature="allowLowStockAlert" featureLabel="Low Stock Alert" requiredPlanHint="Pro or higher">
                  <LowStockAlert />
                </SubscriptionFeatureRoute>
              </ProtectedRoute>
            }
          />

          {/* Branch Routes */}
          <Route
            path="/branchDashboard"
            element={
              <ProtectedRoute>
                <SubscriptionFeatureRoute feature="multipleBranch" featureLabel="Branch Management" requiredPlanHint="Enterprise">
                  <InventoryDashboardAdvanced />
                </SubscriptionFeatureRoute>
              </ProtectedRoute>
            }
          />
          <Route
            path="/branchInventory"
            element={
              <ProtectedRoute>
                <SubscriptionFeatureRoute feature="multipleBranch" featureLabel="Branch Management" requiredPlanHint="Enterprise">
                  <LiveInventory />
                </SubscriptionFeatureRoute>
              </ProtectedRoute>
            }
          />
          <Route
            path="/branchSalesReport"
            element={
              <ProtectedRoute>
                <SubscriptionFeatureRoute feature="multipleBranch" featureLabel="Branch Management" requiredPlanHint="Enterprise">
                  <BranchSalesReport />
                </SubscriptionFeatureRoute>
              </ProtectedRoute>
            }
          />
          <Route
            path="/branchEntryReport"
            element={
              <ProtectedRoute>
                <SubscriptionFeatureRoute feature="multipleBranch" featureLabel="Branch Management" requiredPlanHint="Enterprise">
                  <BranchEntryReport />
                </SubscriptionFeatureRoute>
              </ProtectedRoute>
            }
          />
          <Route
            path="/branchExpense"
            element={
              <ProtectedRoute>
                <SubscriptionFeatureRoute feature="multipleBranch" featureLabel="Branch Management" requiredPlanHint="Enterprise">
                  <ShopExpense />
                </SubscriptionFeatureRoute>
              </ProtectedRoute>
            }
          />
          <Route
            path="/branchGarbage"
            element={
              <ProtectedRoute>
                <SubscriptionFeatureRoute feature="multipleBranch" featureLabel="Branch Management" requiredPlanHint="Enterprise">
                  <GarbageList />
                </SubscriptionFeatureRoute>
              </ProtectedRoute>
            }
          />
          <Route
            path="/branchRepair"
            element={
              <ProtectedRoute>
                <SubscriptionFeatureRoute feature="multipleBranch" featureLabel="Branch Management" requiredPlanHint="Enterprise">
                  <RepairDeviceList />
                </SubscriptionFeatureRoute>
              </ProtectedRoute>
            }
          />

          {/* Super Admin Routes */}
          <Route path="/superadmin/login" element={<SuperAdminLogin />} />
          <Route path="/superadmin" element={<Navigate to="/superadmin/dashboard" replace />} />
          <Route path="/superadmin/dashboard" element={<SuperAdminProtectedRoute><SuperAdminDashboard /></SuperAdminProtectedRoute>} />
          <Route path="/superadmin/subscription-plans" element={<SuperAdminProtectedRoute><SubscriptionPlans /></SuperAdminProtectedRoute>} />
          <Route path="/superadmin/coupons" element={<SuperAdminProtectedRoute><DiscountCoupons /></SuperAdminProtectedRoute>} />
          <Route path="/superadmin/custom-offers" element={<SuperAdminProtectedRoute><CustomOffers /></SuperAdminProtectedRoute>} />
          <Route path="/superadmin/reports" element={<SuperAdminProtectedRoute><SubscriptionSalesReport /></SuperAdminProtectedRoute>} />
          <Route path="/superadmin/owners" element={<SuperAdminProtectedRoute><OwnersManagement /></SuperAdminProtectedRoute>} />
          <Route path="/superadmin/languages" element={<SuperAdminProtectedRoute><SuperAdminLanguages /></SuperAdminProtectedRoute>} />
          <Route path="/superadmin/subscriptions" element={<SuperAdminProtectedRoute><SuperAdminSubscriptions /></SuperAdminProtectedRoute>} />
          <Route path="/superadmin/payments" element={<SuperAdminProtectedRoute><SuperAdminPayments /></SuperAdminProtectedRoute>} />
          <Route path="/superadmin/invoices" element={<SuperAdminProtectedRoute><SuperAdminInvoices /></SuperAdminProtectedRoute>} />
          <Route path="/superadmin/online" element={<SuperAdminProtectedRoute><SuperAdminOnline /></SuperAdminProtectedRoute>} />
        </Routes>
      </Suspense>
    </>
  );
}
