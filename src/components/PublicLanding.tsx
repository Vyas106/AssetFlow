'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { 
  Sun, Moon, ArrowRight, ArrowUp, Check, CheckCircle2, AlertCircle, 
  Calendar, Kanban, ShieldCheck, Network, TrendingUp, Loader2,
  Users, Layers, Box, ChevronDown, Search, Activity, BookOpen, Settings,
  Database, Lock, Bell, Terminal, Cpu, CheckSquare, Plus, RefreshCw, Eye, Play
} from 'lucide-react';

export default function PublicLanding() {
  const [theme, setTheme] = useState<'dark' | 'light'>('dark');
  const [showLoader, setShowLoader] = useState(true);
  const [assetSearch, setAssetSearch] = useState('');
  const [faqOpen, setFaqOpen] = useState<number | null>(null);
  const [scrollProgress, setScrollProgress] = useState(0);
  const [showBackToTop, setShowBackToTop] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  // Counter States (animated count up/down)
  const [accuracy, setAccuracy] = useState(80.0);
  const [mttr, setMttr] = useState(24.0);
  const [savings, setSavings] = useState(0);
  const [assetsCount, setAssetsCount] = useState(10000);

  const [governanceLogs, setGovernanceLogs] = useState([
    { id: "L-1", time: "14:02:10", action: "Compliance", details: "Division compliance checklist generated for Q3", type: "success" },
    { id: "L-2", time: "13:58:45", action: "Asset Lock", details: "MacBook AST-1002 locked to Sarah Jenkins", type: "info" },
    { id: "L-3", time: "13:55:12", action: "Quota Override", details: "Operations authorized 4th item for Engineering Division", type: "warning" }
  ]);

  // Load theme and show loader
  useEffect(() => {
    const saved = localStorage.getItem('assetflow_landing_theme') as 'dark' | 'light' | null;
    if (saved) setTheme(saved);
  }, []);

  useEffect(() => {
    if (theme === 'light') {
      document.body.classList.add('light-theme');
    } else {
      document.body.classList.remove('light-theme');
    }
  }, [theme]);

  useEffect(() => {
    const timer = setTimeout(() => setShowLoader(false), 1500);
    return () => clearTimeout(timer);
  }, []);

  // Stats count up animation
  useEffect(() => {
    if (showLoader) return;
    let startTimestamp: number | null = null;
    const duration = 1800;
    const step = (timestamp: number) => {
      if (!startTimestamp) startTimestamp = timestamp;
      const progress = Math.min((timestamp - startTimestamp) / duration, 1);
      setAccuracy(parseFloat((80.0 + progress * 20.0).toFixed(1)));
      setMttr(parseFloat((24.0 - progress * 20.4).toFixed(1)));
      setSavings(Math.floor(progress * 30));
      setAssetsCount(Math.floor(10000 + progress * 5620));
      if (progress < 1) window.requestAnimationFrame(step);
    };
    window.requestAnimationFrame(step);
  }, [showLoader]);

  // Scroll Handler (for Navbar glass transition and progress bar)
  useEffect(() => {
    const handleScroll = () => {
      const totalScroll = document.documentElement.scrollHeight - window.innerHeight;
      setScrollProgress(totalScroll > 0 ? (window.scrollY / totalScroll) * 100 : 0);
      setShowBackToTop(window.scrollY > 400);
      setScrolled(window.scrollY > 20);
    };
    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  const scrollToTop = () => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const mockAssets = [
    { id: "AST-1001", name: "MacBook Pro 16\" M3 Max", category: "Hardware", location: "HQ - Floor 3", condition: "New", status: "Available" },
    { id: "AST-1002", name: "Dell UltraSharp 38\" Monitor", category: "Hardware", location: "HQ - Floor 2", condition: "Good", status: "Assigned" },
    { id: "AST-2001", name: "Ergonomic Aeron Chair", category: "Furniture", location: "HQ - Floor 4", condition: "Good", status: "Assigned" },
    { id: "AST-3001", name: "Tesla Model Y (Fleet #4)", category: "Vehicle", location: "HQ Parking Lot", condition: "Good", status: "Reserved" },
    { id: "AST-4001", name: "Boardroom Delta", category: "Space", location: "HQ - Floor 5", condition: "Good", status: "Available" }
  ];

  const filteredAssets = mockAssets.filter(asset => 
    asset.name.toLowerCase().includes(assetSearch.toLowerCase()) || 
    asset.id.toLowerCase().includes(assetSearch.toLowerCase()) ||
    asset.category.toLowerCase().includes(assetSearch.toLowerCase())
  );

  const modules = [
    { name: "Organization Setup", icon: Settings, desc: "Model multi-tier hierarchical branches and operational divisions." },
    { name: "Employee Directory", icon: Users, desc: "Manage operational teams, custodians, and security credentials." },
    { name: "Department Management", icon: Layers, desc: "Organize resource groups, quotas, and division heads." },
    { name: "Asset Categories", icon: Box, desc: "Define custom lifecycles, condition grids, and depreciation rates." },
    { name: "Asset Registration", icon: Plus, desc: "Log physical items, auto-generate tags, and barcode/QR mappings." },
    { name: "Asset Allocation", icon: Check, desc: "Log custody transfers, check limits, and request returns." },
    { name: "Transfers Ledger", icon: RefreshCw, desc: "Securely sign off custody transfers between division employees." },
    { name: "Bookings Engine", icon: Calendar, desc: "Reserve fleets, spaces, and equipment with overlap conflict validators." },
    { name: "Maintenance Kanban", icon: Kanban, desc: "Triage reported faults, estimate costs, and track repairs." },
    { name: "Audit Management", icon: CheckSquare, desc: "Issue audit sheets and track field verifications via QR scans." },
    { name: "Notifications Hub", icon: Bell, desc: "Broadcast quota alerts, maintenance tickets, and compliance notifications." },
    { name: "Reports Analytics", icon: TrendingUp, desc: "Monitor stock, track depreciation values, and budget capital spending." },
    { name: "Operations Dashboard", icon: Activity, desc: "Get real-time operational feeds and department compliance stats." }
  ];

  const roles = [
    {
      title: "Admin",
      desc: "Full system control, department management, role assignment, and system-wide audit reports.",
      accent: "#818cf8",
      features: ["Manage Org Hierarchy", "Override Quota Caps", "View Comprehensive Ledgers", "Assign Role Classes"],
      glow: "rgba(129, 140, 248, 0.15)"
    },
    {
      title: "Asset Manager",
      desc: "Register assets, approve maintenance tasks, handle custody transfers, and audit physical inventories.",
      accent: "#34d399",
      features: ["Register New Inventory", "Print QR & Barcodes", "Direct Kanban Triage", "Initiate Audits"],
      glow: "rgba(52, 211, 153, 0.15)"
    },
    {
      title: "Department Head",
      desc: "Approve reservation loops and custody transfers. Manage division quotas to prevent hoarding.",
      accent: "#fbbf24",
      features: ["Approve Quota Overrides", "View Department Inventory", "Reserve Division Spaces", "Approve Custody Transfers"],
      glow: "rgba(251, 191, 36, 0.15)"
    },
    {
      title: "Employee",
      desc: "Browse catalog, reserve meeting rooms and vehicles, report defect issues, and submit return claims.",
      accent: "#60a5fa",
      features: ["View Personal Allocations", "Book Available Resources", "File Defect Tickets", "Request Custody Claims"],
      glow: "rgba(96, 165, 250, 0.15)"
    }
  ];

  const techStack = [
    { category: "Frontend", tech: "Next.js • React 19 • TypeScript", desc: "High-performance interface rendering.", icon: Cpu },
    { category: "Backend", tech: "Next.js API Routes", desc: "Serverless edge ledger computation.", icon: Terminal },
    { category: "Database", tech: "Postgres", desc: "Real-time document synchronization database.", icon: Database },
    { category: "Authentication", tech: "Firebase Auth", desc: "Secure token sessions and role validation.", icon: Lock },
    { category: "UI & Layout", tech: "Custom CSS Modules", desc: "Pixel-perfect layouts with zero framework bloat.", icon: Layers },
    { category: "Architecture", tech: "Role-Based Access Control (RBAC)", desc: "Fine-grained operation and menu clearances.", icon: Box }
  ];
  

  return (
    <div className={`landing-wrapper ${theme === 'light' ? 'light-theme' : ''}`} style={landingStyles.wrapper}>
      {/* Scroll Progress Bar */}
      <div style={{ 
        position: 'fixed', top: 0, left: 0, 
        width: `${scrollProgress}%`, height: '4px', 
        background: 'linear-gradient(90deg, var(--primary), var(--secondary))', 
        zIndex: 99999, transition: 'width 0.1s ease', 
        boxShadow: '0 0 10px var(--primary)' 
      }} />

      {/* STICKY GLASS NAVBAR */}
      <header className={`sticky-nav ${scrolled ? 'scrolled' : ''}`}>
        <div className="nav-container">
          <Link href="/" style={landingStyles.logoGroup}>
            <div style={landingStyles.mockSidebarLogo}>A</div>
            <span style={{ fontSize: '1.25rem', fontWeight: '800', fontFamily: 'var(--font-display)', color: 'inherit' }}>
              Asset<span style={{ color: 'var(--primary)' }}>Flow</span>
            </span>
          </Link>

          {/* Desktop Navigation Links */}
          <nav className="desktop-menu">
            <a href="#home">Home</a>
            <a href="#features">Features</a>
            <a href="#modules">Modules</a>
            <a href="#roles">Roles</a>
            <a href="#tech-stack">Tech Stack</a>
          </nav>

          {/* Right Action buttons & Theme toggle */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.85rem' }}>
            <button
              onClick={() => {
                const nextTheme = theme === 'dark' ? 'light' : 'dark';
                setTheme(nextTheme);
                localStorage.setItem('assetflow_landing_theme', nextTheme);
              }}
              style={landingStyles.themeToggle}
              aria-label={theme === 'dark' ? 'Switch to Light Theme' : 'Switch to Dark Theme'}
            >
              {theme === 'dark' ? <Sun size={16} /> : <Moon size={16} />}
            </button>
            <Link href="/login" className="nav-login-btn">
              Login
            </Link>
            <Link href="/register" className="nav-get-started-btn">
              Get Started
            </Link>
            
            {/* Mobile menu toggle */}
            <button className="mobile-menu-toggle" onClick={() => setMobileMenuOpen(!mobileMenuOpen)}>
              <span className={`bar ${mobileMenuOpen ? 'open' : ''}`} />
              <span className={`bar ${mobileMenuOpen ? 'open' : ''}`} />
              <span className={`bar ${mobileMenuOpen ? 'open' : ''}`} />
            </button>
          </div>
        </div>

        {/* Mobile Navigation Drawer */}
        {mobileMenuOpen && (
          <div className="mobile-drawer">
            <a href="#home" onClick={() => setMobileMenuOpen(false)}>Home</a>
            <a href="#features" onClick={() => setMobileMenuOpen(false)}>Features</a>
            <a href="#modules" onClick={() => setMobileMenuOpen(false)}>Modules</a>
            <a href="#roles" onClick={() => setMobileMenuOpen(false)}>Roles</a>
            <a href="#tech-stack" onClick={() => setMobileMenuOpen(false)}>Tech Stack</a>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem', marginTop: '1.5rem', width: '100%', padding: '0 2rem' }}>
              <Link href="/login" onClick={() => setMobileMenuOpen(false)} style={{ ...landingStyles.secondaryCta, textAlign: 'center' }}>
                Login
              </Link>
              <Link href="/register" onClick={() => setMobileMenuOpen(false)} style={{ ...landingStyles.primaryCta, justifyContent: 'center' }}>
                Get Started
              </Link>
            </div>
          </div>
        )}
      </header>

      {/* Animated Loading Screen */}
      <div className={`loader-overlay ${!showLoader ? 'fade-out' : ''}`}>
        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '1.5rem' }}>
          <div className="loader-logo-stack">
            <div className="logo-layer layer-1" />
            <div className="logo-layer layer-2" />
            <div className="logo-layer layer-3" />
          </div>
          <div style={{ textAlign: 'center' }}>
            <span style={{ display: 'block', fontFamily: 'var(--font-display)', fontWeight: '800', fontSize: '1.8rem', color: '#fff', letterSpacing: '-0.02em' }}>Asset<span style={{ color: 'var(--primary)' }}>Flow</span></span>
            <span style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', fontFamily: 'monospace', letterSpacing: '0.05em', marginTop: '0.25rem', display: 'block' }}>SECURE ENTERPRISE RESOURCE REGISTER INITIALIZING...</span>
          </div>
          <div style={{ width: '160px', height: '3px', background: 'rgba(255,255,255,0.05)', borderRadius: '2px', overflow: 'hidden', position: 'relative' }}>
            <div className="loader-progress-bar" />
          </div>
        </div>
      </div>

      {/* Local Injected CSS Styles */}
      <style dangerouslySetInnerHTML={{ __html: `
        .landing-wrapper {
          --primary-color: #6366f1;
          --secondary-color: #a855f7;
          --accent-glow: rgba(99, 102, 241, 0.15);
          --text-primary: #f8fafc;
          --text-secondary: #94a3b8;
          --text-muted: #64748b;
          --border-glass: rgba(255, 255, 255, 0.04);
          --bg-card: rgba(15, 12, 30, 0.45);
          --bg-card-hover: rgba(20, 16, 40, 0.65);
          
          /* Mockup variables */
          --mockup-bg: #0e0b1c;
          --mockup-text: #ffffff;
          --mockup-text-secondary: rgba(255, 255, 255, 0.45);
          --mockup-card-bg: rgba(255, 255, 255, 0.02);
          --mockup-card-border: rgba(255, 255, 255, 0.04);
          --mockup-header-bg: rgba(255, 255, 255, 0.02);
          --mockup-header-border: rgba(255, 255, 255, 0.06);
          --mockup-url-bg: rgba(0, 0, 0, 0.3);
          --mockup-url-text: rgba(255, 255, 255, 0.5);
          --mockup-tab-active-bg: rgba(255, 255, 255, 0.04);
          --mockup-input-bg: rgba(255, 255, 255, 0.03);
          --mockup-input-border: rgba(255, 255, 255, 0.05);
          
          width: 100%;
          min-height: 100vh;
          position: relative;
          background-color: #070512;
          color: #f8fafc;
          overflow-x: hidden;
        }

        body {
          transition: background-color 0.4s ease, color 0.4s ease;
          background-color: #070512;
        }
        
        body.light-theme {
          background-color: #f8fafc;
        }

        .landing-wrapper.light-theme {
          --primary-color: #4f46e5;
          --secondary-color: #9333ea;
          --accent-glow: rgba(79, 70, 229, 0.08);
          --text-primary: #0f172a;
          --text-secondary: #475569;
          --text-muted: #64748b;
          --border-glass: rgba(0, 0, 0, 0.06);
          --bg-card: rgba(255, 255, 255, 0.7);
          --bg-card-hover: rgba(255, 255, 255, 0.95);
          
          /* Mockup variables */
          --mockup-bg: #f8fafc;
          --mockup-text: #0f172a;
          --mockup-text-secondary: #475569;
          --mockup-card-bg: #ffffff;
          --mockup-card-border: rgba(0, 0, 0, 0.06);
          --mockup-header-bg: rgba(0, 0, 0, 0.02);
          --mockup-header-border: rgba(0, 0, 0, 0.05);
          --mockup-url-bg: rgba(0, 0, 0, 0.04);
          --mockup-url-text: #475569;
          --mockup-tab-active-bg: rgba(0, 0, 0, 0.03);
          --mockup-input-bg: #ffffff;
          --mockup-input-border: rgba(0, 0, 0, 0.08);
          
          background-color: #f8fafc;
          color: #0f172a;
        }

        /* Sticky Navbar */
        .sticky-nav {
          position: fixed;
          top: 0;
          left: 0;
          right: 0;
          height: 72px;
          display: flex;
          align-items: center;
          z-index: 9999;
          background: rgba(7, 5, 18, 0.4);
          backdrop-filter: blur(12px);
          border-bottom: 1px solid rgba(255, 255, 255, 0.03);
          transition: all 0.3s cubic-bezier(0.16, 1, 0.3, 1);
        }
        .sticky-nav.scrolled {
          background: rgba(7, 5, 18, 0.85);
          border-bottom: 1px solid rgba(255, 255, 255, 0.07);
          height: 64px;
          box-shadow: 0 10px 30px rgba(0,0,0,0.3);
        }
        .landing-wrapper.light-theme .sticky-nav {
          background: rgba(248, 250, 252, 0.45);
          border-bottom: 1px solid rgba(0, 0, 0, 0.03);
        }
        .landing-wrapper.light-theme .sticky-nav.scrolled {
          background: rgba(255, 255, 255, 0.85);
          border-bottom: 1px solid rgba(0, 0, 0, 0.06);
          box-shadow: 0 10px 30px rgba(0,0,0,0.03);
        }

        .nav-container {
          width: 100%;
          max-width: 1200px;
          margin: 0 auto;
          padding: 0 1.5rem;
          display: flex;
          justify-content: space-between;
          align-items: center;
        }

        .desktop-menu {
          display: flex;
          gap: 1.75rem;
        }
        .desktop-menu a {
          color: rgba(255, 255, 255, 0.7);
          text-decoration: none;
          font-weight: 500;
          font-size: 0.9rem;
          transition: color 0.2s ease;
        }
        .desktop-menu a:hover {
          color: #fff;
        }
        .landing-wrapper.light-theme .desktop-menu a {
          color: #475569;
        }
        .landing-wrapper.light-theme .desktop-menu a:hover {
          color: #0f172a;
        }

        .nav-login-btn {
          color: #fff;
          text-decoration: none;
          font-size: 0.9rem;
          font-weight: 600;
          padding: 0.5rem 1rem;
          border-radius: 8px;
          transition: all 0.2s;
        }
        .nav-login-btn:hover {
          background: rgba(255,255,255,0.05);
        }
        .landing-wrapper.light-theme .nav-login-btn {
          color: #0f172a;
        }
        .landing-wrapper.light-theme .nav-login-btn:hover {
          background: rgba(0,0,0,0.03);
        }

        .nav-get-started-btn {
          background: linear-gradient(135deg, var(--primary-color), var(--secondary-color));
          color: #fff !important;
          text-decoration: none;
          font-size: 0.85rem;
          font-weight: 700;
          padding: 0.55rem 1.25rem;
          border-radius: 8px;
          box-shadow: 0 4px 15px rgba(99, 102, 241, 0.35);
          transition: all 0.2s;
        }
        .nav-get-started-btn:hover {
          transform: translateY(-1px);
          box-shadow: 0 6px 20px rgba(99, 102, 241, 0.45);
        }

        /* Mobile drawer toggle */
        .mobile-menu-toggle {
          display: none;
          flex-direction: column;
          gap: 5px;
          background: transparent;
          border: none;
          cursor: pointer;
          padding: 4px;
        }
        .mobile-menu-toggle .bar {
          width: 22px;
          height: 2px;
          background: #fff;
          transition: all 0.3s ease;
        }
        .landing-wrapper.light-theme .mobile-menu-toggle .bar {
          background: #0f172a;
        }
        .mobile-menu-toggle .bar.open:nth-child(1) {
          transform: translateY(7px) rotate(45deg);
        }
        .mobile-menu-toggle .bar.open:nth-child(2) {
          opacity: 0;
        }
        .mobile-menu-toggle .bar.open:nth-child(3) {
          transform: translateY(-7px) rotate(-45deg);
        }

        .mobile-drawer {
          position: fixed;
          top: 100%;
          left: 0;
          right: 0;
          background: #0a0817;
          border-bottom: 1px solid rgba(255,255,255,0.08);
          padding: 2rem 0;
          display: flex;
          flex-direction: column;
          align-items: center;
          gap: 1.25rem;
          z-index: 9998;
          box-shadow: 0 20px 40px rgba(0,0,0,0.5);
          animation: slideDown 0.3s cubic-bezier(0.16, 1, 0.3, 1);
        }
        .landing-wrapper.light-theme .mobile-drawer {
          background: #ffffff;
          border-bottom: 1px solid rgba(0,0,0,0.06);
          box-shadow: 0 20px 40px rgba(0,0,0,0.05);
        }
        .mobile-drawer a {
          color: inherit;
          text-decoration: none;
          font-weight: 600;
          font-size: 1rem;
        }

        @keyframes slideDown {
          from { transform: translateY(-10px); opacity: 0; }
          to { transform: translateY(0); opacity: 1; }
        }

        /* Floating Shapes & Backgrounds */
        .grid-bg {
          position: absolute;
          inset: 0;
          background-image: 
            linear-gradient(rgba(255, 255, 255, 0.012) 1px, transparent 1px),
            linear-gradient(90deg, rgba(255, 255, 255, 0.012) 1px, transparent 1px);
          background-size: 45px 45px;
          background-position: center top;
          mask-image: radial-gradient(ellipse 60% 65% at 50% 20%, #000 50%, transparent 100%);
          -webkit-mask-image: radial-gradient(ellipse 60% 65% at 50% 20%, #000 50%, transparent 100%);
          opacity: 0.8;
          pointer-events: none;
          z-index: 0;
        }

        .ambient-glow {
          position: absolute;
          top: -15%;
          left: 50%;
          transform: translateX(-50%);
          width: 900px;
          height: 600px;
          background: radial-gradient(circle, rgba(99, 102, 241, 0.14) 0%, rgba(168, 85, 247, 0.03) 60%, transparent 90%);
          filter: blur(120px);
          pointer-events: none;
          z-index: 0;
        }

        .floating-shape {
          position: absolute;
          border-radius: 50%;
          filter: blur(130px);
          opacity: 0.05;
          pointer-events: none;
          z-index: 0;
        }
        .shape-1 {
          width: 380px;
          height: 380px;
          background: var(--primary-color);
          top: 10%;
          left: 5%;
          animation: shape-float-1 25s infinite alternate ease-in-out;
        }
        .shape-2 {
          width: 320px;
          height: 320px;
          background: var(--secondary-color);
          top: 50%;
          right: 5%;
          animation: shape-float-2 30s infinite alternate ease-in-out;
        }
        .shape-3 {
          width: 250px;
          height: 250px;
          background: var(--primary-color);
          top: 85%;
          left: 10%;
          animation: shape-float-3 22s infinite alternate ease-in-out;
        }

        @keyframes shape-float-1 {
          0% { transform: translate(0, 0) scale(1); }
          100% { transform: translate(80px, 40px) scale(1.15); }
        }
        @keyframes shape-float-2 {
          0% { transform: translate(0, 0) scale(1); }
          100% { transform: translate(-60px, 80px) scale(0.9); }
        }
        @keyframes shape-float-3 {
          0% { transform: translate(0, 0) scale(1); }
          100% { transform: translate(40px, -40px) scale(1.1); }
        }

        .landing-wrapper.light-theme .grid-bg {
          background-image: 
            linear-gradient(rgba(0, 0, 0, 0.015) 1px, transparent 1px),
            linear-gradient(90deg, rgba(0, 0, 0, 0.015) 1px, transparent 1px);
          opacity: 0.45;
        }
        .landing-wrapper.light-theme .ambient-glow {
          background: radial-gradient(circle, rgba(79, 70, 229, 0.07) 0%, rgba(147, 51, 234, 0.02) 60%, transparent 90%);
        }
        .landing-wrapper.light-theme .floating-shape {
          opacity: 0.07;
        }

        /* Hero Text Styles & Badges */
        .hero-badge {
          background: rgba(255, 255, 255, 0.03);
          border: 1px solid rgba(255, 255, 255, 0.08);
          border-radius: 999px;
          padding: 0.5rem 1.25rem;
          font-size: 0.85rem;
          font-weight: 600;
          color: rgba(255, 255, 255, 0.85);
          display: inline-flex;
          align-items: center;
          gap: 0.6rem;
          box-shadow: 0 4px 20px rgba(0,0,0,0.2);
          transition: all 0.3s ease;
          cursor: pointer;
        }
        .hero-badge:hover {
          border-color: rgba(99, 102, 241, 0.35);
          background: rgba(255, 255, 255, 0.05);
          transform: translateY(-1px);
        }
        .pulse-dot {
          width: 8px;
          height: 8px;
          background: #10b981;
          border-radius: 50%;
          box-shadow: 0 0 10px #10b981;
          animation: dot-pulse 2s infinite;
        }
        @keyframes dot-pulse {
          0% { box-shadow: 0 0 0 0 rgba(16, 185, 129, 0.7); }
          70% { box-shadow: 0 0 0 6px rgba(16, 185, 129, 0); }
          100% { box-shadow: 0 0 0 0 rgba(16, 185, 129, 0); }
        }

        .landing-wrapper.light-theme .hero-badge {
          background: rgba(0, 0, 0, 0.02);
          border-color: rgba(0, 0, 0, 0.06);
          color: #334155;
          box-shadow: 0 4px 20px rgba(0,0,0,0.03);
        }
        .landing-wrapper.light-theme .hero-badge:hover {
          border-color: rgba(79, 70, 229, 0.3);
          background: rgba(0, 0, 0, 0.04);
        }

        /* Premium Mockup Browser Frame (Commercial SaaS style) */
        .browser-frame {
          position: relative;
          background: rgba(14, 11, 28, 0.7);
          border-radius: 12px;
          border: 1px solid rgba(255, 255, 255, 0.08);
          box-shadow: 0 25px 70px rgba(0,0,0,0.65);
          overflow: hidden;
          backdrop-filter: blur(20px);
        }
        .landing-wrapper.light-theme .browser-frame {
          background: rgba(255, 255, 255, 0.85);
          border-color: rgba(0, 0, 0, 0.06);
          box-shadow: 0 25px 70px rgba(0, 0, 0, 0.05);
        }
        
        .mockup-container {
          background: rgba(10, 8, 22, 0.75);
          overflow: hidden;
          transition: all 0.4s cubic-bezier(0.16, 1, 0.3, 1);
        }
        .mockup-header {
          background: var(--mockup-header-bg);
          border-bottom: 1px solid var(--mockup-header-border);
          padding: 0.6rem 1.25rem;
          display: flex;
          align-items: center;
          justify-content: space-between;
        }
        .window-dots {
          display: flex;
          gap: 6px;
        }
        .window-dot {
          width: 9px;
          height: 9px;
          border-radius: 50%;
        }
        .dot-red { background: #ff5f56; }
        .dot-yellow { background: #ffbd2e; }
        .dot-green { background: #27c93f; }
        
        .mockup-url {
          background: var(--mockup-url-bg);
          border: 1px solid var(--mockup-input-border);
          border-radius: 6px;
          padding: 0.2rem 2.5rem;
          font-size: 0.7rem;
          color: var(--mockup-url-text);
          font-family: monospace;
          letter-spacing: 0.02em;
        }

        /* Mockup Tabs inside laptop screen */
        .laptop-screen-tab-bar {
          display: flex;
          background: rgba(0, 0, 0, 0.1);
          border-bottom: 1px solid var(--mockup-header-border);
          overflow-x: auto;
          scrollbar-width: none; /* Hide scrollbar Firefox */
        }
        .landing-wrapper.light-theme .laptop-screen-tab-bar {
          background: rgba(0, 0, 0, 0.02);
        }
        .laptop-screen-tab-bar::-webkit-scrollbar {
          display: none; /* Hide scrollbar Webkit */
        }
        .laptop-screen-tab {
          background: transparent;
          border: none;
          color: var(--mockup-text-secondary);
          padding: 0.65rem 1rem;
          font-size: 0.75rem;
          font-weight: 600;
          cursor: pointer;
          display: flex;
          align-items: center;
          gap: 0.4rem;
          transition: all 0.2s ease;
          border-bottom: 2px solid transparent;
          white-space: nowrap;
        }
        .laptop-screen-tab:hover {
          color: var(--mockup-text);
          background: var(--mockup-tab-active-bg);
        }
        .laptop-screen-tab.active {
          color: var(--primary-color);
          border-bottom-color: var(--primary-color);
          background: var(--mockup-tab-active-bg);
        }

        /* Premium Feature Grid */
        .grid-cols-3 {
          display: grid;
          grid-template-columns: repeat(3, 1fr);
          gap: 1.5rem;
          width: 100%;
        }
        .feature-grid-card {
          background: rgba(15, 12, 30, 0.45);
          border: 1px solid rgba(255, 255, 255, 0.05);
          border-radius: 16px;
          padding: 2.25rem;
          transition: all 0.3s cubic-bezier(0.16, 1, 0.3, 1);
          position: relative;
          overflow: hidden;
        }
        .feature-grid-card:hover {
          background: rgba(20, 16, 40, 0.65);
          border-color: rgba(99, 102, 241, 0.25);
          transform: translateY(-4px);
          box-shadow: 0 12px 30px rgba(0, 0, 0, 0.4);
        }
        .feature-grid-card::before {
          content: '';
          position: absolute;
          top: 0;
          left: 0;
          right: 0;
          height: 2px;
          background: linear-gradient(90deg, transparent, rgba(99, 102, 241, 0.4), transparent);
          transform: translateX(-100%);
          transition: transform 0.5s ease;
        }
        .feature-grid-card:hover::before {
          transform: translateX(100%);
        }
        
        .icon-glow-container {
          background: rgba(99, 102, 241, 0.06);
          border: 1px solid rgba(99, 102, 241, 0.15);
          width: 52px;
          height: 52px;
          border-radius: 12px;
          display: flex;
          align-items: center;
          justify-content: center;
          color: #818cf8;
          margin-bottom: 1.5rem;
          box-shadow: 0 4px 20px rgba(99, 102, 241, 0.1);
          transition: all 0.3s ease;
        }
        .feature-grid-card:hover .icon-glow-container {
          background: rgba(99, 102, 241, 0.12);
          border-color: rgba(99, 102, 241, 0.4);
          color: #a5b4fc;
          box-shadow: 0 4px 25px rgba(99, 102, 241, 0.25);
          transform: scale(1.05);
        }

        .landing-wrapper.light-theme .feature-grid-card {
          background: rgba(255, 255, 255, 0.7);
          border-color: rgba(0, 0, 0, 0.05);
        }
        .landing-wrapper.light-theme .feature-grid-card:hover {
          background: #ffffff;
          border-color: rgba(79, 70, 229, 0.25);
          box-shadow: 0 12px 30px rgba(0, 0, 0, 0.03);
        }
        .landing-wrapper.light-theme .icon-glow-container {
          background: rgba(79, 70, 229, 0.04);
          border-color: rgba(79, 70, 229, 0.12);
          color: #4f46e5;
          box-shadow: 0 4px 20px rgba(79, 70, 229, 0.05);
        }

        /* Minimal Modules Directory */
        .modules-compact-grid {
          display: grid;
          grid-template-columns: repeat(auto-fill, minmax(220px, 1fr));
          gap: 0.85rem;
          width: 100%;
        }
        .module-compact-card {
          background: rgba(255, 255, 255, 0.015);
          border: 1px solid rgba(255, 255, 255, 0.04);
          border-radius: 8px;
          padding: 0.85rem 1.25rem;
          display: flex;
          align-items: center;
          gap: 0.75rem;
          transition: all 0.2s ease;
        }
        .module-compact-card:hover {
          background: rgba(255, 255, 255, 0.035);
          border-color: rgba(99, 102, 241, 0.2);
          transform: translateY(-1px);
        }
        .module-compact-icon {
          color: #818cf8;
          display: inline-flex;
          align-items: center;
          justify-content: center;
        }
        .module-compact-name {
          font-size: 0.85rem;
          font-weight: 600;
          color: rgba(255, 255, 255, 0.85);
        }
        .landing-wrapper.light-theme .module-compact-card {
          background: rgba(0, 0, 0, 0.01);
          border-color: rgba(0, 0, 0, 0.04);
        }
        .landing-wrapper.light-theme .module-compact-card:hover {
          background: #ffffff;
          border-color: rgba(79, 70, 229, 0.15);
          box-shadow: 0 4px 12px rgba(0, 0, 0, 0.02);
        }
        .landing-wrapper.light-theme .module-compact-name {
          color: #0f172a;
        }
        .landing-wrapper.light-theme .module-compact-icon {
          color: #4f46e5;
        }

        /* User Roles Accent Cards */
        .roles-grid {
          display: grid;
          grid-template-columns: repeat(4, 1fr);
          gap: 1.5rem;
          width: 100%;
        }
        .role-card {
          background: rgba(15, 12, 30, 0.45);
          border: 1px solid rgba(255, 255, 255, 0.04);
          border-radius: 16px;
          padding: 2rem 1.75rem;
          position: relative;
          overflow: hidden;
          transition: all 0.3s cubic-bezier(0.16, 1, 0.3, 1);
        }
        .role-card:hover {
          transform: translateY(-4px);
          box-shadow: 0 15px 35px rgba(0,0,0,0.3);
        }
        .role-card-accent-bar {
          position: absolute;
          top: 0;
          left: 0;
          right: 0;
          height: 4px;
        }
        .landing-wrapper.light-theme .role-card {
          background: rgba(255, 255, 255, 0.75);
          border-color: rgba(0, 0, 0, 0.05);
        }
        .landing-wrapper.light-theme .role-card:hover {
          background: #ffffff;
          box-shadow: 0 15px 35px rgba(0,0,0,0.03);
        }

        /* Why AssetFlow Stats Section */
        .why-stats-grid {
          display: grid;
          grid-template-columns: repeat(5, 1fr);
          gap: 1.5rem;
          width: 100%;
        }

        /* Tech Stack Grid */
        .tech-stack-section {
          width: 100%;
          max-width: 1200px;
          padding: 0 1.5rem;
        }
        .tech-stack-grid {
          display: grid;
          grid-template-columns: repeat(3, 1fr);
          gap: 1.5rem;
          width: 100%;
          margin-top: 3rem;
        }
        .tech-stack-card {
          background: rgba(255, 255, 255, 0.015);
          border: 1px solid rgba(255, 255, 255, 0.04);
          border-radius: 18px;
          padding: 2rem;
          transition: all 0.3s cubic-bezier(0.16, 1, 0.3, 1);
          box-shadow: 0 8px 30px rgba(0, 0, 0, 0.2);
          display: flex;
          flex-direction: column;
          gap: 1rem;
          position: relative;
          overflow: hidden;
        }
        .tech-stack-card:hover {
          transform: translateY(-4px);
          background: rgba(255, 255, 255, 0.03);
          border-color: rgba(99, 102, 241, 0.25);
          box-shadow: 0 12px 40px rgba(99, 102, 241, 0.08);
        }
        .tech-stack-icon-box {
          color: var(--primary-color);
          background: rgba(99, 102, 241, 0.08);
          border: 1px solid rgba(99, 102, 241, 0.15);
          width: 38px;
          height: 38px;
          border-radius: 10px;
          display: flex;
          align-items: center;
          justify-content: center;
          transition: all 0.3s ease;
        }
        .tech-stack-card:hover .tech-stack-icon-box {
          background: var(--primary-color);
          color: #fff;
          transform: scale(1.05);
        }
        .tech-stack-title {
          font-size: 1.2rem;
          font-weight: 700;
          color: inherit;
          margin: 0;
          font-family: var(--font-display);
        }
        .tech-stack-badges {
          font-size: 0.8rem;
          font-weight: 700;
          color: var(--primary-color);
          letter-spacing: 0.05em;
          text-transform: uppercase;
        }
        .tech-stack-desc {
          font-size: 0.85rem;
          color: var(--text-secondary);
          line-height: 1.5;
          margin: 0;
        }
        .landing-wrapper.light-theme .tech-stack-card {
          background: rgba(255, 255, 255, 0.8);
          border-color: rgba(0, 0, 0, 0.05);
          box-shadow: 0 8px 30px rgba(0, 0, 0, 0.02);
        }
        .landing-wrapper.light-theme .tech-stack-card:hover {
          background: #ffffff;
          border-color: rgba(79, 70, 229, 0.2);
          box-shadow: 0 12px 40px rgba(79, 70, 229, 0.06);
        }
        .landing-wrapper.light-theme .tech-stack-icon-box {
          background: rgba(79, 70, 229, 0.05);
          border-color: rgba(79, 70, 229, 0.1);
        }
        @media (max-width: 968px) {
          .tech-stack-grid {
            grid-template-columns: repeat(2, 1fr);
          }
        }
        @media (max-width: 640px) {
          .tech-stack-grid {
            grid-template-columns: 1fr;
          }
        }

        /* FAQ Accordion styles */
        .faq-item {
          border-bottom: 1px solid rgba(255, 255, 255, 0.06);
          padding: 1.25rem 0;
        }
        .faq-question {
          display: flex;
          justify-content: space-between;
          align-items: center;
          width: 100%;
          background: transparent;
          border: none;
          color: #fff;
          font-family: var(--font-display);
          font-size: 1.05rem;
          font-weight: 600;
          text-align: left;
          cursor: pointer;
          padding: 0.5rem 0;
          outline: none;
        }
        .faq-question:hover {
          color: #a5b4fc;
        }
        .faq-answer {
          color: var(--text-secondary);
          font-size: 0.95rem;
          line-height: 1.6;
          overflow: hidden;
          transition: max-height 0.3s cubic-bezier(0.16, 1, 0.3, 1), opacity 0.2s ease;
        }
        .landing-wrapper.light-theme .faq-item {
          border-bottom-color: rgba(0, 0, 0, 0.06);
        }
        .landing-wrapper.light-theme .faq-question {
          color: #0f172a;
        }
        .landing-wrapper.light-theme .faq-question:hover {
          color: #4f46e5;
        }

        /* Stat Card Gradient */
        .stat-card-gradient {
          background: linear-gradient(180deg, rgba(255, 255, 255, 0.03) 0%, rgba(255, 255, 255, 0) 100%);
          border: 1px solid rgba(255, 255, 255, 0.04);
          border-radius: 16px;
          padding: 2rem;
          text-align: center;
          transition: all 0.3s ease;
        }
        .stat-card-gradient:hover {
          border-color: rgba(255, 255, 255, 0.08);
          background: linear-gradient(180deg, rgba(255, 255, 255, 0.05) 0%, rgba(255, 255, 255, 0.01) 100%);
        }
        .landing-wrapper.light-theme .stat-card-gradient {
          background: linear-gradient(180deg, rgba(0, 0, 0, 0.01) 0%, rgba(0, 0, 0, 0.005) 100%);
          border-color: rgba(0, 0, 0, 0.05);
        }
        .landing-wrapper.light-theme .stat-card-gradient:hover {
          background: #ffffff;
          border-color: rgba(79, 70, 229, 0.15);
          box-shadow: 0 10px 30px rgba(0, 0, 0, 0.02);
        }
        .stat-number {
          font-size: 3rem;
          font-weight: 800;
          font-family: var(--font-display);
          background: linear-gradient(135deg, #fff 40%, rgba(255, 255, 255, 0.4));
          -webkit-background-clip: text;
          -webkit-text-fill-color: transparent;
          margin-bottom: 0.5rem;
        }
        .stat-number.indigo-purple {
          background: linear-gradient(135deg, #818cf8, #c084fc);
          -webkit-background-clip: text;
          -webkit-text-fill-color: transparent;
        }
        .landing-wrapper.light-theme .stat-card-gradient {
          border-color: rgba(0, 0, 0, 0.04);
        }
        .landing-wrapper.light-theme .stat-card-gradient h4 {
          color: #0f172a !important;
        }
        .landing-wrapper.light-theme .stat-number {
          background: linear-gradient(135deg, #0f172a 40%, #475569);
          -webkit-background-clip: text;
          -webkit-text-fill-color: transparent;
        }
        .landing-wrapper.light-theme .stat-number.indigo-purple {
          background: linear-gradient(135deg, #4f46e5, #9333ea);
          -webkit-background-clip: text;
          -webkit-text-fill-color: transparent;
        }

        .back-to-top {
          position: fixed;
          bottom: 2rem;
          right: 2rem;
          width: 48px;
          height: 48px;
          border-radius: 50%;
          background: rgba(18, 16, 35, 0.7);
          border: 1px solid rgba(255, 255, 255, 0.08);
          color: #fff;
          display: flex;
          align-items: center;
          justify-content: center;
          cursor: pointer;
          z-index: 999;
          box-shadow: 0 10px 25px rgba(0,0,0,0.5);
          opacity: 0;
          transform: translateY(20px);
          transition: all 0.3s cubic-bezier(0.16, 1, 0.3, 1);
          backdrop-filter: blur(10px);
          outline: none;
        }
        .back-to-top.visible {
          opacity: 1;
          transform: translateY(0);
        }
        .back-to-top:hover {
          background: rgba(99, 102, 241, 0.2);
          border-color: rgba(99, 102, 241, 0.4);
        }
        .landing-wrapper.light-theme .back-to-top {
          background: rgba(255, 255, 255, 0.8);
          border-color: rgba(0, 0, 0, 0.06);
          color: #0f172a;
          box-shadow: 0 10px 25px rgba(0, 0, 0, 0.08);
        }

        /* Loader Animation */
        .loader-overlay {
          position: fixed;
          inset: 0;
          background: #07060f;
          display: flex;
          flex-direction: column;
          align-items: center;
          justify-content: center;
          z-index: 99999;
          transition: opacity 0.6s cubic-bezier(0.16, 1, 0.3, 1), transform 0.6s cubic-bezier(0.16, 1, 0.3, 1);
        }
        .loader-overlay.fade-out {
          opacity: 0;
          transform: translateY(-30px);
          pointer-events: none;
        }
        .loader-logo-stack {
          width: 60px;
          height: 60px;
          position: relative;
          transform: rotateX(60deg) rotateZ(45deg);
          transform-style: preserve-3d;
        }
        .logo-layer {
          position: absolute;
          width: 100%;
          height: 100%;
          border: 2.5px solid var(--primary-color);
          border-radius: 12px;
          background: rgba(99, 102, 241, 0.15);
          box-shadow: 0 0 20px rgba(99,102,241,0.2);
        }
        .layer-1 {
          transform: translateZ(0px);
          animation: layer-anim-1 2s infinite alternate ease-in-out;
        }
        .layer-2 {
          transform: translateZ(12px);
          animation: layer-anim-2 2s infinite alternate ease-in-out;
        }
        .layer-3 {
          transform: translateZ(24px);
          animation: layer-anim-3 2s infinite alternate ease-in-out;
        }
        @keyframes layer-anim-1 {
          0% { transform: translateZ(0px) scale(0.9); opacity: 0.6; }
          100% { transform: translateZ(4px) scale(0.95); opacity: 0.8; }
        }
        @keyframes layer-anim-2 {
          0% { transform: translateZ(12px) scale(1); opacity: 0.8; }
          100% { transform: translateZ(16px) scale(1.02); opacity: 0.9; }
        }
        @keyframes layer-anim-3 {
          0% { transform: translateZ(24px) scale(1.1); opacity: 0.9; }
          100% { transform: translateZ(28px) scale(1.15); opacity: 1; }
        }
        .loader-progress-bar {
          position: absolute;
          top: 0;
          left: 0;
          height: 100%;
          background: linear-gradient(90deg, var(--primary-color), var(--secondary-color));
          animation: load-width 1.5s ease-in-out forwards;
        }
        @keyframes load-width {
          0% { width: 0%; }
          100% { width: 100%; }
        }

        /* Micro interactions & Animations */
        @keyframes float {
          0%, 100% { transform: translateY(0px); }
          50% { transform: translateY(-10px); }
        }
        .animate-float-slow {
          animation: float 8s ease-in-out infinite;
        }

        @keyframes pulse-slow {
          0%, 100% { opacity: 0.2; }
          50% { opacity: 0.45; }
        }
        .pulse-slow {
          animation: pulse-slow 6s ease-in-out infinite;
        }

        /* Responsive Layout queries */
        @media (max-width: 1024px) {
          .grid-cols-4 {
            grid-template-columns: repeat(2, 1fr);
          }
          .why-stats-grid {
            grid-template-columns: repeat(3, 1fr);
          }
          .tech-grid {
            grid-template-columns: repeat(2, 1fr);
          }
        }
        @media (max-width: 768px) {
          .desktop-menu {
            display: none;
          }
          .nav-login-btn, .nav-get-started-btn {
            display: none;
          }
          .mobile-menu-toggle {
            display: flex;
          }
          .grid-cols-3 {
            grid-template-columns: 1fr;
          }
          .why-stats-grid {
            grid-template-columns: repeat(2, 1fr);
          }
          .tech-grid {
            grid-template-columns: 1fr;
          }
          .hero-section-grid {
            grid-template-columns: 1fr !important;
            text-align: center;
          }
          .hero-left-col {
            align-items: center !important;
            padding-right: 0 !important;
          }
          .hero-title-main {
            font-size: 2.75rem !important;
          }
        }
        @media (max-width: 480px) {
          .grid-cols-4 {
            grid-template-columns: 1fr;
          }
          .why-stats-grid {
            grid-template-columns: 1fr;
          }
        }
      `}} />

      {/* Grid Canvas Background & Glowing blobs */}
      <div className="grid-bg" />
      <div className="ambient-glow" />
      <div className="floating-shape shape-1" />
      <div className="floating-shape shape-2" />
      <div className="floating-shape shape-3" />

      <div style={landingStyles.content}>
        {/* HERO SECTION */}
        <section id="home" className="hero-container-outer" style={landingStyles.heroSectionOuter}>
        <div className="hero-section-grid" style={landingStyles.heroGrid}>
          
          {/* Hero Left Side: Content */}
          <div className="hero-left-col" style={landingStyles.heroLeft}>
            <div style={{ marginBottom: '1.25rem' }}>
              <div className="hero-badge" onClick={() => window.open('/login', '_self')}>
                <span className="pulse-dot" />
                <span>AssetFlow v2.0 - Live Control Desk</span>
                <span style={{ color: 'var(--primary)', marginLeft: '0.25rem' }}><ArrowRight size={12} style={{ display: 'inline' }} /></span>
              </div>
            </div>

            <h1 className="hero-title-main" style={landingStyles.mainTitle}>
              Manage Every Asset. <br />
              <span style={landingStyles.gradientText}>Empower Every Team.</span>
            </h1>

            <p style={landingStyles.subTitle}>
              Simplify how your organization manages physical assets, shared resources, lifecycle maintenance, barcode audits, and team allocations through a secure, centralized ERP platform. Built to support schools, companies, hospitals, and factories.
            </p>

            <div style={landingStyles.heroCtaGroup}>
              <Link href="/register" style={landingStyles.primaryCta}>
                Start Managing
                <ArrowRight size={18} style={{ marginLeft: '8px' }} />
              </Link>
              <a href="#features" style={landingStyles.secondaryCta}>
                <Play size={16} style={{ marginRight: '8px', display: 'inline', fill: 'currentColor' }} />
                Explore Features
              </a>
            </div>

            {/* Hero Trust Badges */}
            <div style={landingStyles.trustBadgeGroup}>
              <div style={landingStyles.trustBadge}>
                <CheckCircle2 size={14} color="#10b981" />
                <span>Role Based ERP</span>
              </div>
              <div style={landingStyles.trustBadge}>
                <CheckCircle2 size={14} color="#10b981" />
                <span>Real-time Tracking</span>
              </div>
              <div style={landingStyles.trustBadge}>
                <CheckCircle2 size={14} color="#10b981" />
                <span>Secure Workflow</span>
              </div>
              <div style={landingStyles.trustBadge}>
                <CheckCircle2 size={14} color="#10b981" />
                <span>Smart Analytics</span>
              </div>
            </div>
          </div>

          {/* Hero Right Side: Animated Mockup Screen Preview */}
          <div style={landingStyles.heroRight}>
            <div className="browser-frame animate-float-slow">
              <div className="mockup-header">
                <div className="window-dots">
                  <span className="window-dot dot-red" />
                  <span className="window-dot dot-yellow" />
                  <span className="window-dot dot-green" />
                </div>
                <div className="mockup-url">assetflow.internal/dashboard</div>
                <div style={{ width: '40px' }} />
              </div>

              {/* Dynamic screen area */}
              <div style={{ background: 'var(--mockup-bg)', minHeight: '340px', padding: '1.25rem', color: 'var(--mockup-text)', fontSize: '0.8rem', transition: 'all 0.3s ease' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem', borderBottom: '1px solid var(--mockup-header-border)', paddingBottom: '0.5rem' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                    <div style={{ ...landingStyles.mockSidebarLogo, width: '24px', height: '24px', borderRadius: '5px', fontSize: '0.75rem' }}>A</div>
                    <span style={{ fontWeight: '700', fontSize: '0.85rem' }}>AssetFlow Control Center</span>
                  </div>
                  <span style={{ fontSize: '0.7rem', color: '#10b981', display: 'flex', alignItems: 'center', gap: '4px' }}>
                    <span style={{ width: '6px', height: '6px', borderRadius: '50%', background: '#10b981' }} />
                    Live Ledger Sync
                  </span>
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '0.75rem', marginBottom: '1rem' }}>
                  <div style={{ background: 'var(--mockup-card-bg)', padding: '0.75rem', borderRadius: '8px', border: '1px solid var(--mockup-card-border)', transition: 'all 0.3s ease' }}>
                    <span style={{ display: 'block', fontSize: '0.65rem', color: 'var(--mockup-text-secondary)', fontWeight: '600' }}>CATALOG COUNT</span>
                    <strong style={{ fontSize: '1.1rem', color: 'var(--mockup-text)' }}>{assetsCount.toLocaleString()}</strong>
                  </div>
                  <div style={{ background: 'var(--mockup-card-bg)', padding: '0.75rem', borderRadius: '8px', border: '1px solid var(--mockup-card-border)', transition: 'all 0.3s ease' }}>
                    <span style={{ display: 'block', fontSize: '0.65rem', color: 'var(--mockup-text-secondary)', fontWeight: '600' }}>ALLOCATED ACCURACY</span>
                    <strong style={{ fontSize: '1.1rem', color: 'var(--primary-color)' }}>{accuracy}%</strong>
                  </div>
                  <div style={{ background: 'var(--mockup-card-bg)', padding: '0.75rem', borderRadius: '8px', border: '1px solid var(--mockup-card-border)', transition: 'all 0.3s ease' }}>
                    <span style={{ display: 'block', fontSize: '0.65rem', color: 'var(--mockup-text-secondary)', fontWeight: '600' }}>ACTIVE TASKS</span>
                    <strong style={{ fontSize: '1.1rem', color: '#34d399' }}>14 Tickets</strong>
                  </div>
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: '1.2fr 0.8fr', gap: '0.75rem' }}>
                  <div style={{ background: 'var(--mockup-card-bg)', padding: '0.75rem', borderRadius: '8px', border: '1px solid var(--mockup-card-border)', transition: 'all 0.3s ease' }}>
                    <span style={{ fontSize: '0.7rem', color: 'var(--mockup-text-secondary)', fontWeight: '600', display: 'block', marginBottom: '0.5rem' }}>ALLOCATION HISTORY</span>
                    <svg width="100%" height="80" viewBox="0 0 100 40" preserveAspectRatio="none">
                      <path d="M0,40 Q20,25 40,30 T80,10 T100,5 L100,40 Z" fill="url(#heroChartGrad)" />
                      <path d="M0,40 Q20,25 40,30 T80,10 T100,5" fill="none" stroke="var(--primary-color)" strokeWidth="1.5" />
                      <defs>
                        <linearGradient id="heroChartGrad" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="0%" stopColor="var(--primary-color)" stopOpacity="0.25" />
                          <stop offset="100%" stopColor="var(--primary-color)" stopOpacity="0" />
                        </linearGradient>
                      </defs>
                    </svg>
                  </div>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '0.4rem' }}>
                    <span style={{ fontSize: '0.65rem', color: 'var(--mockup-text-secondary)', fontWeight: '600' }}>RECENT ACTIVITY</span>
                    {governanceLogs.slice(0, 2).map((log, index) => (
                      <div key={index} style={{ background: 'var(--mockup-card-bg)', padding: '0.4rem', borderRadius: '6px', fontSize: '0.65rem', border: '1px solid var(--mockup-card-border)', transition: 'all 0.3s ease' }}>
                        <span style={{ color: log.type === 'success' ? '#34d399' : '#60a5fa', fontWeight: '700' }}>[{log.action}]</span>
                        <p style={{ margin: '2px 0 0 0', color: 'var(--mockup-text)', opacity: 0.85, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{log.details}</p>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          </div>

        </div>
      </section>

      {/* FEATURE SECTION: 6 Premium Cards */}
      <section id="features" style={landingStyles.sectionWrapper}>
        <div style={landingStyles.sectionHeadingGroup}>
          <h2 style={landingStyles.sectionTitle}>High-Fidelity ERP Features</h2>
          <p style={landingStyles.sectionSub}>Enterprise grade mechanisms ensuring security, quota compliance, and asset reliability.</p>
        </div>

        <div className="grid-cols-3" style={{ marginTop: '3.5rem' }}>
          
          {/* Card 1 */}
          <div className="feature-grid-card">
            <div className="icon-glow-container">
              <Plus size={24} />
            </div>
            <h3 style={landingStyles.featureCardTitle}>Asset Registration</h3>
            <p style={landingStyles.featureCardDesc}>
              Log physical inventory quickly. Automatically issue distinct asset tag ledger entries and print-ready QR codes for hardware, vehicles, and furniture catalog verification.
            </p>
          </div>

          {/* Card 2 */}
          <div className="feature-grid-card">
            <div className="icon-glow-container">
              <Check size={24} />
            </div>
            <h3 style={landingStyles.featureCardTitle}>Asset Allocation</h3>
            <p style={landingStyles.featureCardDesc}>
              Track exact ownership transfers and custodians. Enforce strict division quotas to prevent stock hoarding, with single-click return processing.
            </p>
          </div>

          {/* Card 3 */}
          <div className="feature-grid-card">
            <div className="icon-glow-container">
              <Calendar size={24} />
            </div>
            <h3 style={landingStyles.featureCardTitle}>Resource Booking</h3>
            <p style={landingStyles.featureCardDesc}>
              Reserve conference rooms, shared vehicles, or lab equipment. The scheduling engine validates active requests on the fly to prevent booking overlap collisions.
            </p>
          </div>

          {/* Card 4 */}
          <div className="feature-grid-card">
            <div className="icon-glow-container">
              <Kanban size={24} />
            </div>
            <h3 style={landingStyles.featureCardTitle}>Maintenance Workflow</h3>
            <p style={landingStyles.featureCardDesc}>
              Log physical device malfunctions immediately. Route incidents to technicians through an active Kanban triage desk to minimize operational downtime.
            </p>
          </div>

          {/* Card 5 */}
          <div className="feature-grid-card">
            <div className="icon-glow-container">
              <CheckSquare size={24} />
            </div>
            <h3 style={landingStyles.featureCardTitle}>Audit Management</h3>
            <p style={landingStyles.featureCardDesc}>
              Create compliance checklist records. Scan QR codes on-site with any mobile phone to log physical conditions and auto-update verification hashes.
            </p>
          </div>

          {/* Card 6 */}
          <div className="feature-grid-card">
            <div className="icon-glow-container">
              <TrendingUp size={24} />
            </div>
            <h3 style={landingStyles.featureCardTitle}>Reports & Analytics</h3>
            <p style={landingStyles.featureCardDesc}>
              Analyze asset depreciation scales and MTTR curves. Produce clear division balance charts for asset utilization and cost planning audits.
            </p>
          </div>

        </div>
      </section>

      {/* ERP MODULES SECTION: Minimalist Badges Grid */}
      <section id="modules" style={landingStyles.sectionWrapper}>
        <div style={landingStyles.sectionHeadingGroup}>
          <h2 style={landingStyles.sectionTitle}>Centralized Modules</h2>
          <p style={landingStyles.sectionSub}>Everything required to scale inventory governance across multiple departments.</p>
        </div>

        <div className="modules-compact-grid" style={{ marginTop: '3rem' }}>
          {modules.map((m, idx) => {
            const IconComponent = m.icon;
            return (
              <div key={idx} className="module-compact-card">
                <span className="module-compact-icon">
                  <IconComponent size={16} />
                </span>
                <span className="module-compact-name">{m.name}</span>
              </div>
            );
          })}
        </div>
      </section>



      {/* USER ROLES SECTION: 4 accented cards */}
      <section id="roles" style={landingStyles.sectionWrapper}>
        <div style={landingStyles.sectionHeadingGroup}>
          <h2 style={landingStyles.sectionTitle}>Tailored User Permissions</h2>
          <p style={landingStyles.sectionSub}>Role-based security tags limiting checkout privileges and operations clearance.</p>
        </div>

        <div className="roles-grid" style={{ marginTop: '3rem' }}>
          {roles.map((role, idx) => (
            <div key={idx} className="role-card">
              <div className="role-card-accent-bar" style={{ background: role.accent }} />
              <h3 style={{ fontSize: '1.35rem', fontWeight: '800', margin: '0 0 0.5rem 0', color: 'inherit', fontFamily: 'var(--font-display)' }}>
                {role.title}
              </h3>
              <p style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', lineHeight: '1.5', margin: '0 0 1.25rem 0', minHeight: '60px' }}>
                {role.desc}
              </p>
              
              <span style={{ display: 'block', fontSize: '0.7rem', fontWeight: '700', color: role.accent, textTransform: 'uppercase', marginBottom: '0.75rem' }}>Core Cleared Scope</span>
              <ul style={{ paddingLeft: '1rem', margin: 0, display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                {role.features.map((feat, fIdx) => (
                  <li key={fIdx} style={{ fontSize: '0.75rem', color: 'var(--text-secondary)' }}>
                    {feat}
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </section>

      {/* WHY ASSETFLOW SECTION: Stats grid */}
      <section style={landingStyles.sectionWrapper}>
        <div style={landingStyles.sectionHeadingGroup}>
          <h2 style={landingStyles.sectionTitle}>Operational Benchmarks</h2>
          <p style={landingStyles.sectionSub}>Robust stats delivering clarity and security to organizational assets.</p>
        </div>

        <div className="why-stats-grid" style={{ marginTop: '3rem' }}>
          {[
            { metric: "100%", desc: "Centralized Management" },
            { metric: "24/7", desc: "Real Time Visibility" },
            { metric: "0", desc: "Double Allocations" },
            { metric: "Unlimited", desc: "Asset Tracking" },
            { metric: "Role Based", desc: "System Security" }
          ].map((stat, idx) => (
            <div key={idx} className="stat-card-gradient" style={{ padding: '1.5rem 1rem' }}>
              <div className="stat-number indigo-purple" style={{ fontSize: '2.25rem', marginBottom: '0.25rem' }}>{stat.metric}</div>
              <p style={{ fontSize: '0.8rem', fontWeight: '600', color: 'var(--text-secondary)', margin: 0 }}>{stat.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* TECH STACK SECTION */}
      <section id="tech-stack" className="tech-stack-section">
        <div style={landingStyles.sectionHeadingGroup}>
          <h2 style={landingStyles.sectionTitle}>Technology Stack</h2>
          <p style={landingStyles.sectionSub}>Built using modern web technologies for performance, scalability, and maintainability.</p>
        </div>

        <div className="tech-stack-grid">
          {techStack.map((item, idx) => {
            const IconComponent = item.icon;
            return (
              <div key={idx} className="tech-stack-card">
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.85rem' }}>
                  <div className="tech-stack-icon-box">
                    <IconComponent size={18} />
                  </div>
                  <h3 className="tech-stack-title">{item.category}</h3>
                </div>
                <div className="tech-stack-badges">{item.tech}</div>
                <p className="tech-stack-desc">{item.desc}</p>
              </div>
            );
          })}
        </div>
      </section>

      {/* CALL TO ACTION BANNER */}
      <section style={landingStyles.finalCtaSection}>
        <div style={landingStyles.finalCtaCard}>
          <div className="glow-accent-dot" style={{ top: '-40px', left: '-40px' }} />
          <div className="glow-accent-dot" style={{ bottom: '-40px', right: '-40px', background: 'var(--secondary-color)' }} />
          
          <h2 style={{ 
            fontSize: '2.25rem', color: '#fff', fontWeight: '800', 
            fontFamily: 'var(--font-display)', marginBottom: '0.75rem', lineHeight: '1.2' 
          }}>
            Ready to Modernize Your Asset Management?
          </h2>
          <p style={{ 
            fontSize: '1.05rem', color: 'rgba(255,255,255,0.7)', 
            maxWidth: '620px', margin: '0 auto 2.5rem', lineHeight: '1.6' 
          }}>
            Bring precision, speed, and real-time ledger auditing to your company, factory, school, or division. Get started for free today.
          </p>

          <div style={{ display: 'flex', justifyContent: 'center', gap: '1rem', flexWrap: 'wrap' }}>
            <Link href="/register" style={landingStyles.primaryCta}>
              Get Started
            </Link>
            <a href="mailto:support@assetflow.internal" style={{ ...landingStyles.secondaryCta, background: 'rgba(255,255,255,0.03)', color: '#fff' }}>
              Contact Team
            </a>
          </div>
        </div>
      </section>

      {/* BETTERED LANDING FOOTER */}
      <footer style={landingStyles.footer}>
        <div className="footer-grid" style={landingStyles.footerGrid}>
          
          {/* Brand Info */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem', maxWidth: '320px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <span style={{ fontSize: '1.3rem', fontWeight: '800', color: 'inherit', fontFamily: 'var(--font-display)' }}>
                Asset<span style={{ color: 'var(--primary-color)' }}>Flow</span>
              </span>
              <span style={{ fontSize: '0.65rem', color: 'var(--primary-color)', border: '1px solid var(--primary-color)', borderRadius: '4px', padding: '1px 5px', fontWeight: 'bold' }}>v2.0</span>
            </div>
            <p style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', lineHeight: '1.5', margin: 0 }}>
              Enterprise Asset & Resource Management System. Simplify how organizations manage inventory, maintenance tasks, shared resources, and role quotas.
            </p>
            <div style={{ display: 'flex', gap: '0.75rem', marginTop: '0.25rem' }}>
              <a href="https://github.com" aria-label="GitHub" style={{ color: 'var(--text-secondary)', transition: 'color 0.2s', display: 'inline-flex', alignItems: 'center' }}>
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M15 22v-4a4.8 4.8 0 0 0-1-3.5c3 0 6-2 6-5.5.08-1.25-.27-2.48-1-3.5.28-1.15.28-2.35 0-3.5 0 0-1 0-3 1.5-2.64-.5-5.36-.5-8 0C6 2 5 2 5 2c-.3 1.15-.3 2.35 0 3.5A5.403 5.403 0 0 0 4 9c0 3.5 3 5.5 6 5.5-.39.49-.68 1.05-.85 1.65-.17.6-.22 1.23-.15 1.85v4" /><path d="M9 18c-4.51 2-5-2-7-2" /></svg>
              </a>
              <a href="#home" aria-label="Documentation" style={{ color: 'var(--text-secondary)', transition: 'color 0.2s' }}>
                <BookOpen size={18} />
              </a>
            </div>
          </div>

          {/* Links Column 1: Links */}
          <div style={landingStyles.footerLinksCol}>
            <span style={landingStyles.footerColTitle}>Navigation</span>
            <a href="#home">Home</a>
            <a href="#features">Features</a>
            <a href="#modules">Modules</a>
            <a href="#roles">User Roles</a>
            <a href="#tech-stack">Tech Stack</a>
          </div>

          {/* Links Column 2: Supported Orgs */}
          <div style={landingStyles.footerLinksCol}>
            <span style={landingStyles.footerColTitle}>Supported Clients</span>
            <span>Companies</span>
            <span>Colleges & Schools</span>
            <span>Hospitals</span>
            <span>Government Offices</span>
            <span>Factories</span>
          </div>

          {/* Links Column 3: Contacts */}
          <div style={landingStyles.footerLinksCol}>
            <span style={landingStyles.footerColTitle}>Contact & Project</span>
            <a href="mailto:support@assetflow.internal" style={{ fontSize: '0.8rem' }}>support@assetflow.internal</a>
            <span style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>HQ Operations Center</span>
            {/* <span className="hackathon-badge" style={landingStyles.hackBadge}>
              🏆 Hackathon Project 2026
            </span> */}
          </div>

        </div>

        {/* Footer Bottom copyright & Status */}
        <div style={landingStyles.footerBottom}>
          <span style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>
            © {new Date().getFullYear()} AssetFlow Corp. Centralized Resource Ledger. All rights reserved.
          </span>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <span style={{ width: '8px', height: '8px', borderRadius: '50%', background: '#10b981' }} />
            <span style={{ fontSize: '0.75rem', color: '#10b981', fontWeight: '600' }}>All Decentralized Ledger Nodes Operational</span>
          </div>
        </div>
      </footer>
    </div>

      {/* Back to Top button */}
      <button 
        onClick={scrollToTop}
        className={`back-to-top ${showBackToTop ? 'visible' : ''}`}
        aria-label="Back to Top"
      >
        <ArrowUp size={20} />
      </button>

    </div>
  );
}

const landingStyles: Record<string, React.CSSProperties> = {
  wrapper: {
    width: '100%',
    position: 'relative',
  },
  content: {
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    gap: '7rem',
    width: '100%',
  },
  logoGroup: {
    display: 'flex',
    alignItems: 'center',
    gap: '0.5rem',
    textDecoration: 'none',
    color: 'inherit',
  },
  themeToggle: {
    background: 'rgba(255, 255, 255, 0.04)',
    border: '1px solid rgba(255, 255, 255, 0.08)',
    borderRadius: '50%',
    width: '36px',
    height: '36px',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    color: 'inherit',
    cursor: 'pointer',
    boxShadow: '0 4px 12px rgba(0,0,0,0.15)',
    transition: 'all 0.3s ease',
    outline: 'none',
  },
  heroSectionOuter: {
    width: '100%',
    maxWidth: '1200px',
    padding: '7.5rem 1.5rem 0',
    position: 'relative',
    zIndex: 1,
  },
  heroGrid: {
    display: 'grid',
    gridTemplateColumns: '1.05fr 0.95fr',
    gap: '3rem',
    alignItems: 'center',
    width: '100%',
  },
  heroLeft: {
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'flex-start',
    textAlign: 'left',
  },
  heroRight: {
    width: '100%',
    position: 'relative',
  },
  mainTitle: {
    fontSize: '3.75rem',
    fontWeight: '800',
    lineHeight: '1.15',
    color: 'inherit',
    fontFamily: 'var(--font-display)',
    letterSpacing: '-0.03em',
    marginBottom: '1.25rem',
  },
  gradientText: {
    background: 'linear-gradient(135deg, var(--primary), var(--secondary))',
    WebkitBackgroundClip: 'text',
    WebkitTextFillColor: 'transparent',
    color: 'var(--primary)',
  },
  subTitle: {
    fontSize: '1.1rem',
    color: 'var(--text-secondary)',
    lineHeight: '1.65',
    maxWidth: '560px',
    marginBottom: '2rem',
  },
  heroCtaGroup: {
    display: 'flex',
    gap: '1rem',
    alignItems: 'center',
    marginBottom: '2.5rem',
    flexWrap: 'wrap',
  },
  primaryCta: {
    background: 'linear-gradient(135deg, var(--primary), var(--secondary))',
    color: '#fff',
    padding: '0.8rem 1.75rem',
    borderRadius: '8px',
    fontWeight: '700',
    fontSize: '0.9rem',
    textDecoration: 'none',
    boxShadow: '0 4px 20px rgba(99, 102, 241, 0.45)',
    display: 'inline-flex',
    alignItems: 'center',
    transition: 'all 0.2s ease',
  },
  secondaryCta: {
    background: 'rgba(255, 255, 255, 0.04)',
    border: '1px solid rgba(255, 255, 255, 0.08)',
    color: 'inherit',
    padding: '0.8rem 1.75rem',
    borderRadius: '8px',
    fontWeight: '600',
    fontSize: '0.9rem',
    textDecoration: 'none',
    transition: 'all 0.2s ease',
    display: 'inline-flex',
    alignItems: 'center',
  },
  trustBadgeGroup: {
    display: 'flex',
    flexWrap: 'wrap',
    gap: '0.75rem 1.25rem',
    marginTop: '0.5rem',
  },
  trustBadge: {
    display: 'flex',
    alignItems: 'center',
    gap: '0.4rem',
    fontSize: '0.8rem',
    color: 'var(--text-secondary)',
    fontWeight: '500',
  },
  sectionWrapper: {
    width: '100%',
    maxWidth: '1200px',
    padding: '0 1.5rem',
    zIndex: 2,
    position: 'relative',
  },
  sectionHeadingGroup: {
    textAlign: 'center',
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    gap: '0.5rem',
  },
  sectionTitle: {
    fontSize: '2.25rem',
    fontWeight: '800',
    color: 'inherit',
    fontFamily: 'var(--font-display)',
    letterSpacing: '-0.02em',
    margin: 0,
  },
  sectionSub: {
    fontSize: '1rem',
    color: 'var(--text-secondary)',
    margin: 0,
    maxWidth: '600px',
    lineHeight: '1.5',
  },
  featureCardTitle: {
    fontSize: '1.2rem',
    fontWeight: '700',
    color: 'inherit',
    fontFamily: 'var(--font-display)',
    marginBottom: '0.75rem',
  },
  featureCardDesc: {
    fontSize: '0.85rem',
    color: 'var(--text-secondary)',
    lineHeight: '1.55',
    margin: 0,
  },
  mockSidebarLogo: {
    background: 'linear-gradient(135deg, var(--primary-color), var(--secondary-color))',
    color: '#fff',
    width: '28px',
    height: '28px',
    borderRadius: '6px',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    fontWeight: '800',
    fontSize: '0.9rem',
    boxShadow: '0 2px 8px rgba(99, 102, 241, 0.25)',
  },
  mockSearchInput: {
    width: '100%',
    background: 'rgba(255, 255, 255, 0.03)',
    border: '1px solid rgba(255, 255, 255, 0.05)',
    borderRadius: '6px',
    padding: '0.35rem 0.5rem',
    color: '#fff',
    fontSize: '0.75rem',
    outline: 'none',
    transition: 'all 0.2s',
  },
  finalCtaSection: {
    width: '100%',
    maxWidth: '1200px',
    padding: '0 1.5rem',
  },
finalCtaCard: {
    position: 'relative',
    background: 'radial-gradient(100% 100% at 50% 0%, rgba(99, 102, 241, 0.12) 0%, rgba(168, 85, 247, 0.02) 100%), #0B0A11',
    border: '1px solid rgba(255, 255, 255, 0.08)',
    borderRadius: '24px',
    padding: '4.5rem 2rem',
    textAlign: 'center',
    overflow: 'hidden',
    boxShadow: '0 20px 50px rgba(0, 0, 0, 0.7), inset 0 1px 1px rgba(255, 255, 255, 0.05)',
  },

  footer: {
    width: '100%',
    maxWidth: '1200px',
    padding: '4rem 1.5rem 2rem',
    borderTop: '1px solid rgba(255, 255, 255, 0.04)',
    marginTop: '2rem',
  },
  footerGrid: {
    display: 'grid',
    gridTemplateColumns: '1.2fr repeat(3, 0.9fr)',
    gap: '2.5rem',
    marginBottom: '3rem',
  },
  footerLinksCol: {
    display: 'flex',
    flexDirection: 'column',
    gap: '0.85rem',
  },
  footerColTitle: {
    fontSize: '0.8rem',
    fontWeight: '800',
    color: 'inherit',
    textTransform: 'uppercase',
    letterSpacing: '0.1em',
    marginBottom: '0.4rem',
  },
  footerBottom: {
    borderTop: '1px solid rgba(255, 255, 255, 0.04)',
    paddingTop: '1.5rem',
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: '1.5rem',
  },
  hackBadge: {
    alignSelf: 'flex-start',
    background: 'rgba(251, 191, 36, 0.1)',
    color: '#fbbf24',
    border: '1px solid rgba(251, 191, 36, 0.15)',
    padding: '4px 10px',
    borderRadius: '6px',
    fontSize: '0.75rem',
    fontWeight: 'bold',
  }
};
