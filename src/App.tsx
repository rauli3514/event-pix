import { Toaster } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route, Navigate, Outlet } from "react-router-dom";
import { Capacitor } from "@capacitor/core";
import Index from "./pages/Index";
import Admin from "./pages/Admin";
import AdminDashboard from "./pages/AdminDashboard";
import ProvidersList from "./pages/ProvidersList";
import KioskManager from "./pages/KioskManager";
import KioskAI from "./pages/KioskAI";
import KioskBox from "./pages/kiosk-box/KioskBox";
import KioskBoxSettings from "./pages/kiosk-box/KioskBoxSettings";
import KioskGallery from "./pages/kiosk-box/KioskGallery";
import KioskVip from "./pages/kiosk-box/KioskVip";
import GuestVideo from "./pages/GuestVideo";
import VideoGallery from "./pages/VideoGallery";
import VideoBoothAdmin from "./pages/admin/VideoBoothAdmin";
import RemoteHost from "./components/kiosk/RemoteHost";
import KioskAdmin from "./pages/admin/KioskAdmin";
import KioskScreensaver from "./components/kiosk/KioskScreensaver";
import RotatedScreen from "./components/kiosk/RotatedScreen";
import GuestPhoto from "./pages/GuestPhoto";
import DemoDisplay from "./pages/DemoDisplay";
import DemoUpload from "./pages/DemoUpload";
import Display from "./pages/Display";
import Login from "./pages/Login";
import DisplayUserLogin from "./pages/DisplayUserLogin";
import TrialSignup from "./pages/TrialSignup";
import Register from "./pages/Register";
import NotFound from "./pages/NotFound";

/** Abre una página estática de public/ (la app no la dibuja). */
const StaticPage = ({ href }: { href: string }) => {
  window.location.replace(href + window.location.search + window.location.hash);
  return null;
};
import DisplayHubMain from "./pages/display-hub/DisplayHubMain";
import DisplayHubList from "./pages/display-hub/DisplayHubList";
import DisplayDeviceDetail from "./pages/display-hub/DisplayDeviceDetail";
import DisplayPlaylists from "./pages/display-hub/DisplayPlaylists";
import PlaylistBuilder from "./pages/display-hub/PlaylistBuilder";
import TvPlayer from "./pages/display-hub/TvPlayer";
import TvBootScreen from "./pages/display-hub/TvBootScreen";
import DisplayWorkspaceLayout from "./pages/display-hub/DisplayWorkspaceLayout";
import WorkspaceLabels from "./pages/display-hub/WorkspaceLabels";
import WorkspacePriceLists from "./pages/display-hub/WorkspacePriceLists";
import WorkspacePosters from "./pages/display-hub/WorkspacePosters";
import WorkspaceDashboard from "./pages/display-hub/WorkspaceDashboard";
import { 
  WorkspaceAnalytics, 
  WorkspaceSettings 
} from "./pages/display-hub/WorkspacePlaceholders";
import { WorkspaceMedia } from "./pages/display-hub/WorkspaceMedia";
import WorkspaceSchedule from "./pages/display-hub/WorkspaceSchedule";
import AIKnowledgeManager from "@/pages/display-hub/AIKnowledgeManager";
import WorkspaceTemplates from "./pages/display-hub/WorkspaceTemplates";
import { StickerEditor } from "./components/stickers/StickerEditor";
import { ProtectedRoute } from "./components/ProtectedRoute";
import { EventProvider } from "./context/EventContext";
import { ErrorBoundary } from "./components/ErrorBoundary";

import { IntelligenceCanvasPage } from "./pages/intelligence/IntelligenceCanvasPage";
import IntelligenceLogin from "./pages/intelligence/IntelligenceLogin";
import { ThemeProvider, ForceDark } from "./components/theme-provider";

const queryClient = new QueryClient();

const App = () => (
  <ThemeProvider defaultTheme="system" storageKey="vite-ui-theme">
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <Toaster />
        <BrowserRouter>
          <RotatedScreen>
          <KioskScreensaver />
          <RemoteHost />
          <Routes>
            <Route path="/login" element={<Login />} />
            <Route path="/usuarios" element={<DisplayUserLogin />} />
            {/* "Probalo": registro para probar 7 días (ver docs/pruebas.md) */}
            <Route path="/probar" element={<TrialSignup />} />
            <Route path="/register" element={<Register />} />
            <Route path="/intelligence/login" element={<IntelligenceLogin />} />

            <Route path="/kiosco" element={<KioskAI />} />
            {/* Landing del espejo mágico: es una página aparte (public/espejo-magico/index.html).
                Si igual llega acá (caché de la app o el servidor), se la abre directo */}
            <Route path="/espejo-magico" element={<StaticPage href="/espejo-magico/index.html" />} />
            <Route path="/espejo" element={<StaticPage href="/espejo-magico/index.html" />} />
            {/* Manual de usuario del kiosco: página aparte (public/manual/index.html) */}
            <Route path="/manual" element={<StaticPage href="/manual/index.html" />} />
            {/* App dedicada de la TV box (sin login; ajustes con PIN en el equipo) */}
            <Route path="/box" element={<KioskBox />} />
            <Route path="/box/ajustes" element={<KioskBoxSettings />} />
            <Route path="/box/galeria" element={<KioskGallery />} />
            <Route path="/box/vip" element={<KioskVip />} />
            {/* Cabina de video (app EventPix Video): páginas del invitado */}
            <Route path="/clip" element={<GuestVideo />} />
            <Route path="/galeria-video/:code" element={<VideoGallery />} />
            {/* Tablet que maneja la pantalla del kiosco por Bluetooth */}
            {/* Página pública del QR del kiosco: el invitado baja o comparte su foto */}
            <Route path="/foto" element={<GuestPhoto />} />
            {/* Demo personal de la landing ("Probalo gratis") */}
            <Route path="/demo" element={<ForceDark><DemoDisplay /></ForceDark>} />
            <Route path="/demo/:session" element={<ForceDark><DemoUpload /></ForceDark>} />
            {/* Atajo al panel de kioscos */}
            <Route path="/kioscos" element={<Navigate to="/admin/kioscos" replace />} />
            <Route path="/sticker-test" element={<div className="min-h-screen bg-zinc-950 pt-10"><StickerEditor userPhotoUrl="/placeholder-user.jpg" onSave={(url) => console.log(url)} onCancel={() => console.log("cancel")} /></div>} />

            <Route element={<EventProvider><Outlet /></EventProvider>}>
              <Route element={<ProtectedRoute />}>
                <Route path="/admin" element={<ForceDark><AdminDashboard /></ForceDark>} />
                <Route path="/admin/providers" element={<ProvidersList />} />
                {/* El kiosco viejo (Kiosco IA Global) se reemplazó por el panel de kioscos */}
                <Route path="/admin/kiosco-manager" element={<Navigate to="/admin/kioscos" replace />} />
                <Route path="/admin/kiosco-anterior" element={<KioskManager />} />
                <Route path="/admin/kioscos" element={<KioskAdmin />} />
                <Route path="/admin/cabina-video" element={<VideoBoothAdmin />} />
                <Route path="/admin/display" element={<DisplayHubMain />} />
                <Route path="/intelligence" element={<ErrorBoundary><IntelligenceCanvasPage /></ErrorBoundary>} />
                <Route path="/admin/intelligence" element={<ErrorBoundary><IntelligenceCanvasPage /></ErrorBoundary>} />

                {/* Rutas del Display Workspace */}
                <Route path="/admin/display/commerce/:commerceId/workspace" element={<DisplayWorkspaceLayout />}>
                  <Route index element={<Navigate to="dashboard" replace />} />
                  <Route path="dashboard" element={<WorkspaceDashboard />} />
                  <Route path="screens" element={<DisplayHubList />} />
                  <Route path="library" element={<WorkspaceMedia />} />
                  <Route path="playlists" element={<DisplayPlaylists />} />
                  <Route path="apps" element={<WorkspaceMedia initialCategory="apps" />} />
                  <Route path="labels" element={<WorkspaceLabels />} />
                  <Route path="price-lists" element={<WorkspacePriceLists />} />
                  <Route path="posters" element={<WorkspacePosters />} />
                  <Route path="templates" element={<WorkspaceTemplates />} />
                  <Route path="schedule" element={<WorkspaceSchedule />} />
                  <Route path="ai-knowledge" element={<AIKnowledgeManager />} />
                  <Route path="analytics" element={<WorkspaceAnalytics />} />
                  <Route path="settings" element={<WorkspaceSettings />} />
                </Route>
                
                <Route path="/admin/display/commerce/:commerceId/playlists/:playlistId" element={<PlaylistBuilder />} />
                <Route path="/admin/display/:id" element={<DisplayDeviceDetail />} />
                
                <Route path="/admin/:slug" element={
                  <ErrorBoundary>
                    <ForceDark><Admin /></ForceDark>
                  </ErrorBoundary>
                } />
              </Route>

              {/* TV Player Route (No Layout, Fullscreen) */}
              <Route path="/tv-boot" element={<TvBootScreen />} />
              <Route path="/tv/:deviceCode" element={<TvPlayer />} />

              <Route path="/:slug" element={<ForceDark><Index /></ForceDark>} />
              <Route path="/:slug/display" element={<ForceDark><Display /></ForceDark>} />
            </Route>

            {/* 
              VITE_APP_FLAVOR=mobile → celular (va a /usuarios)
              VITE_APP_FLAVOR=kiosk → app dedicada del kiosco (va a /box)
              VITE_APP_FLAVOR=tv (default) → Tanix (va al /tv-boot)
            */}
            <Route path="/" element={<Navigate to={
              Capacitor.isNativePlatform() && import.meta.env.VITE_APP_FLAVOR === 'mobile'
                ? "/usuarios"
                : Capacitor.isNativePlatform() && import.meta.env.VITE_APP_FLAVOR === 'kiosk'
                ? "/box"
                : Capacitor.isNativePlatform()
                  ? "/tv-boot"
                  : "/usuarios"
            } replace />} />

            <Route path="*" element={<NotFound />} />
          </Routes>
          </RotatedScreen>
        </BrowserRouter>
      </TooltipProvider>
    </QueryClientProvider>
  </ThemeProvider>
);

export default App;
// Trigger deploy
