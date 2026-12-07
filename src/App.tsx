import { useEffect } from "react";
import { BrowserRouter, Navigate, Route, Routes, useLocation } from "react-router-dom";
import { AdminGuard } from "./components/AdminGuard";
import { SiteLayout } from "./components/SiteLayout";
import { SiteSettingsProvider } from "./context/SiteSettingsContext";
import { registerPwaServiceWorkers } from "./lib/pwa";
import {
  AboutPage,
  CmsPage,
  ContactPage,
  FaqPage,
  MyBookingsPage,
  NotFoundPage,
  ShopPage,
  ServiceDetailPage,
  ServicesPage,
} from "./pages/PublicPages";
import HomePage from "./pages/HomePage";
import AdminLoginPage from "./pages/AdminLoginPage";
import {
  AdminDashboard,
  AdminLayout,
  FaqManager,
  MediaLibrary,
  MessagesManager,
  PagesManager,
  StoreProductsManager,
  ServicesManager,
  SettingsManager,
  TestimonialsManager,
} from "./admin/AdminPanel";

function PwaRuntime() {
  const { pathname } = useLocation();

  useEffect(() => {
    const isAdmin = /^\/admin(?:\/|$)/.test(pathname);
    const manifest = document.querySelector<HTMLLinkElement>('link[rel="manifest"]');
    const favicon = document.querySelector<HTMLLinkElement>("#app-favicon");

    if (manifest) {
      manifest.href = isAdmin
        ? "/manifests/admin.webmanifest"
        : "/manifests/client.webmanifest";
    }
    if (favicon) {
      favicon.href = isAdmin ? "/admin/pwa/admin-192.svg" : "/brand.svg";
    }
    if (isAdmin) {
      document.title = "Barbearia Admin";
      document
        .querySelector('meta[name="theme-color"]')
        ?.setAttribute("content", "#102019");
    }

    void registerPwaServiceWorkers(isAdmin);
  }, [pathname]);

  return null;
}

export default function App() {
  return (
    <SiteSettingsProvider>
      <BrowserRouter>
        <PwaRuntime />
        <Routes>
          <Route element={<SiteLayout />}>
            <Route index element={<HomePage />} />
            <Route path="sobre" element={<AboutPage />} />
            <Route path="servicos" element={<ServicesPage />} />
            <Route path="servicos/:slug" element={<ServiceDetailPage />} />
            <Route path="loja" element={<ShopPage />} />
            <Route path="faq" element={<FaqPage />} />
            <Route path="agendamento" element={<ContactPage />} />
            <Route path="meushorarios" element={<MyBookingsPage />} />
            <Route path="contato" element={<Navigate to="/agendamento" replace />} />
            <Route path="pagina/:slug" element={<CmsPage />} />
            <Route path=":slug" element={<CmsPage />} />
          </Route>
          <Route path="/login" element={<Navigate to="/admin/login" replace />} />
          <Route path="/admin/login" element={<AdminLoginPage />} />
          <Route
            path="/admin"
            element={
              <AdminGuard>
                <AdminLayout />
              </AdminGuard>
            }
          >
            <Route index element={<AdminDashboard />} />
            <Route path="pages" element={<PagesManager />} />
            <Route path="services" element={<ServicesManager />} />
            <Route path="loja" element={<StoreProductsManager />} />
            <Route path="faqs" element={<FaqManager />} />
            <Route path="testimonials" element={<TestimonialsManager />} />
            <Route path="agendamento" element={<MessagesManager />} />
            <Route path="media" element={<MediaLibrary />} />
            <Route path="settings" element={<SettingsManager />} />
          </Route>
          <Route path="*" element={<NotFoundPage />} />
        </Routes>
      </BrowserRouter>
    </SiteSettingsProvider>
  );
}
