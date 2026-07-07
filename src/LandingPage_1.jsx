import { AuthProvider, useAuth } from "./context/AuthContext.jsx";
import GlobalStyles from "./components/GlobalStyles.jsx";
import AuthModal from "./components/AuthModal.jsx";
import Navbar from "./components/Navbar.jsx";
import HeroSection from "./components/HeroSection.jsx";
import FeaturesSection from "./components/FeaturesSection.jsx";
import CTASection from "./components/CTASection.jsx";
import Footer from "./components/Footer.jsx";
import Dashboard from "./pages/Dashboard.jsx";

// Signed-in users land on the dashboard; everyone else sees the marketing page.
function AppRouter() {
  const { user } = useAuth();
  if (user) return <Dashboard/>;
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
    <AuthProvider>
      <GlobalStyles/>
      <AuthModal/>
      <AppRouter/>
    </AuthProvider>
  );
}
