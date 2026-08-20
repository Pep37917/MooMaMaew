import { useEffect, lazy, Suspense } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "./context/AuthContext.jsx";
import { useUndo } from "./context/UndoContext.jsx";
import GlobalStyles from "./components/GlobalStyles.jsx";
import AuthModal from "./components/AuthModal.jsx";
import Navbar from "./components/Navbar.jsx";
import HeroSection from "./components/HeroSection.jsx";
import FeaturesSection from "./components/FeaturesSection.jsx";
import CTASection from "./components/CTASection.jsx";
import Footer from "./components/Footer.jsx";

// Lazy so a signed-out visitor landing on the marketing page doesn't download
// the entire authenticated app (dashboard + all its sub-page chunks) just to
// read the homepage.
const Dashboard = lazy(() => import("./pages/Dashboard.jsx"));

// Signed-in users land on the dashboard; everyone else sees the marketing page.
function AppRouter() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const { setBackFallback } = useUndo();

  // Registered once here (always-mounted, inside <BrowserRouter>) so Cmd+Z can fall
  // back to a real browser "back" once its own fine-grained undo stack is empty —
  // see UndoContext.jsx.
  useEffect(() => {
    setBackFallback(() => navigate(-1));
  }, [navigate, setBackFallback]);

  if (user) {
    return (
      <Suspense fallback={<div className="min-h-screen bg-[#FBFCF9] dark:bg-[#0A1424]" aria-busy="true" />}>
        <Dashboard/>
      </Suspense>
    );
  }
  return (
    <>
      <Navbar/>
      <main>
        <HeroSection/>
        <FeaturesSection/>
        <CTASection/>
      </main>
      <Footer/>
    </>
  );
}

export default function LandingPage() {
  return (
    <>
      <GlobalStyles/>
      <AuthModal/>
      <AppRouter/>
    </>
  );
}
