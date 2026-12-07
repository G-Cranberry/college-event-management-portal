import { useEffect } from "react";
import { BrowserRouter, Navigate, Route, Routes, useLocation } from "react-router-dom";
import { AmbientBackground } from "./components/AmbientBackground";
import { Footer } from "./components/Footer";
import { LoadingSplash } from "./components/LoadingSplash";
import { ModalHost } from "./components/ModalHost";
import { Navbar } from "./components/Navbar";
import { RadialNav } from "./components/RadialNav";
import { AuthProvider, useAuth } from "./context/AuthContext";
import { PortalProvider } from "./context/PortalContext";
import { CertificatesPage } from "./pages/CertificatesPage";
import { CreateEventPage } from "./pages/CreateEventPage";
import { EventsPage } from "./pages/EventsPage";
import { GalleryPage } from "./pages/GalleryPage";
import { HomePage } from "./pages/HomePage";
import { ManagePage } from "./pages/ManagePage";
import { ProfilePage } from "./pages/ProfilePage";
import { RegistrationsPage } from "./pages/RegistrationsPage";
import { ScannerPage } from "./pages/ScannerPage";
import { SignInPage } from "./pages/SignInPage";
import { SignUpPage } from "./pages/SignUpPage";
import { TransportPage } from "./pages/TransportPage";
import { WalletPage } from "./pages/WalletPage";

function ScrollToTop() {
  const { pathname } = useLocation();
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: "smooth" });
  }, [pathname]);
  return null;
}

function RequireAuth({ children, allowRole }) {
  const { user, authReady, role } = useAuth();
  if (!authReady) return null;
  if (!user) return <Navigate to="/signup" replace />;
  if (allowRole && role !== allowRole) {
    return <Navigate to="/home" replace />;
  }
  return children;
}

function PublicOnly({ children }) {
  const { user, authReady } = useAuth();
  if (!authReady) return null;
  if (user) return <Navigate to="/home" replace />;
  return children;
}

function PortalShell({ children }) {
  return (
    <div id="app" className="app">
      <Navbar />
      <main id="pageContent">{children}</main>
      <Footer />
      <RadialNav />
    </div>
  );
}

function AppRoutes() {
  return (
    <>
      <ScrollToTop />
      <AmbientBackground />
      <LoadingSplash />
      <Routes>
        <Route
          path="/"
          element={
            <PublicOnly>
              <SignUpPage />
            </PublicOnly>
          }
        />
        <Route
          path="/signup"
          element={
            <PublicOnly>
              <SignUpPage />
            </PublicOnly>
          }
        />
        <Route
          path="/signin"
          element={
            <PublicOnly>
              <SignInPage />
            </PublicOnly>
          }
        />

        <Route
          path="/home"
          element={
            <RequireAuth>
              <PortalShell>
                <HomePage />
              </PortalShell>
            </RequireAuth>
          }
        />
        <Route
          path="/events"
          element={
            <RequireAuth>
              <PortalShell>
                <EventsPage />
              </PortalShell>
            </RequireAuth>
          }
        />
        <Route
          path="/transport"
          element={
            <RequireAuth>
              <PortalShell>
                <TransportPage />
              </PortalShell>
            </RequireAuth>
          }
        />
        <Route
          path="/gallery"
          element={
            <RequireAuth>
              <PortalShell>
                <GalleryPage />
              </PortalShell>
            </RequireAuth>
          }
        />
        <Route
          path="/profile"
          element={
            <RequireAuth>
              <PortalShell>
                <ProfilePage />
              </PortalShell>
            </RequireAuth>
          }
        />

        {/* Attendee routes */}
        <Route
          path="/wallet"
          element={
            <RequireAuth allowRole="attendee">
              <PortalShell>
                <WalletPage />
              </PortalShell>
            </RequireAuth>
          }
        />
        <Route
          path="/registrations"
          element={
            <RequireAuth allowRole="attendee">
              <PortalShell>
                <RegistrationsPage />
              </PortalShell>
            </RequireAuth>
          }
        />
        <Route
          path="/certificates"
          element={
            <RequireAuth allowRole="attendee">
              <PortalShell>
                <CertificatesPage />
              </PortalShell>
            </RequireAuth>
          }
        />

        {/* Organiser routes */}
        <Route
          path="/create"
          element={
            <RequireAuth allowRole="organiser">
              <PortalShell>
                <CreateEventPage />
              </PortalShell>
            </RequireAuth>
          }
        />
        <Route
          path="/manage"
          element={
            <RequireAuth allowRole="organiser">
              <PortalShell>
                <ManagePage />
              </PortalShell>
            </RequireAuth>
          }
        />
        <Route
          path="/scanner"
          element={
            <RequireAuth allowRole="organiser">
              <PortalShell>
                <ScannerPage />
              </PortalShell>
            </RequireAuth>
          }
        />

        {/* Legacy HTML path redirects so bookmarks keep working */}
        <Route path="/index.html" element={<Navigate to="/" replace />} />
        <Route path="/signin.html" element={<Navigate to="/signin" replace />} />
        <Route path="/signup.html" element={<Navigate to="/signup" replace />} />
        <Route path="/home.html" element={<Navigate to="/home" replace />} />
        <Route path="/events.html" element={<Navigate to="/events" replace />} />
        <Route path="/transport.html" element={<Navigate to="/transport" replace />} />
        <Route path="/wallet.html" element={<Navigate to="/wallet" replace />} />
        <Route path="/gallery.html" element={<Navigate to="/gallery" replace />} />
        <Route path="/registrations.html" element={<Navigate to="/registrations" replace />} />
        <Route path="/certificates.html" element={<Navigate to="/certificates" replace />} />
        <Route path="/create.html" element={<Navigate to="/create" replace />} />
        <Route path="/manage.html" element={<Navigate to="/manage" replace />} />
        <Route path="/scanner.html" element={<Navigate to="/scanner" replace />} />
        <Route path="/profile.html" element={<Navigate to="/profile" replace />} />

        <Route path="*" element={<Navigate to="/home" replace />} />
      </Routes>
      <ModalHost />
    </>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <PortalProvider>
          <AppRoutes />
        </PortalProvider>
      </AuthProvider>
    </BrowserRouter>
  );
}
