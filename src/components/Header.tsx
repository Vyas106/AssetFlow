'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { getUserRole, saveUserRole, UserRole, initializeDatabase } from '@/lib/MockData';

export default function Header() {
  const pathname = usePathname();
  const [role, setRole] = useState<UserRole>('Admin');
  const [isDropdownOpen, setIsDropdownOpen] = useState(false);

  useEffect(() => {
    initializeDatabase();
    setRole(getUserRole());
  }, []);

  const handleRoleChange = (newRole: UserRole) => {
    saveUserRole(newRole);
    setRole(newRole);
    setIsDropdownOpen(false);
    // Reload page to propagate localstorage changes instantly across tabs and components
    window.location.reload();
  };

  return (
    <header style={styles.header}>
      <div style={styles.headerInner}>
        {/* Logo */}
        <Link href="/" style={styles.logoGroup}>
          <div style={styles.logoIcon}>
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
              <path d="M12 2L2 7l10 5 10-5-10-5zM2 17l10 5 10-5M2 12l10 5 10-5" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </div>
          <span style={styles.logoText}>Asset<span style={styles.logoAccent}>Flow</span></span>
        </Link>

        {/* Navigation */}
        <nav style={styles.nav}>
          <Link href="/" style={pathname === '/' ? { ...styles.navLink, ...styles.navLinkActive } : styles.navLink}>
            Dashboard
          </Link>
          <Link href="/assets" style={pathname.startsWith('/assets') ? { ...styles.navLink, ...styles.navLinkActive } : styles.navLink}>
            Assets
          </Link>
          <Link href="/bookings" style={pathname.startsWith('/bookings') ? { ...styles.navLink, ...styles.navLinkActive } : styles.navLink}>
            Bookings
          </Link>
          <Link href="/maintenance" style={pathname.startsWith('/maintenance') ? { ...styles.navLink, ...styles.navLinkActive } : styles.navLink}>
            Maintenance
          </Link>
        </nav>

        {/* Right side: Role Switcher & Profile */}
        <div style={styles.rightSection}>
          <div style={styles.roleContainer}>
            <span style={styles.roleLabel}>Access Level:</span>
            <div style={styles.dropdownWrapper}>
              <button 
                onClick={() => setIsDropdownOpen(!isDropdownOpen)} 
                style={{
                  ...styles.roleButton,
                  borderColor: role === 'Admin' ? 'var(--danger)' : role === 'Operations' ? 'var(--info)' : 'var(--success)'
                }}
              >
                <span 
                  style={{
                    ...styles.roleIndicator, 
                    backgroundColor: role === 'Admin' ? 'var(--danger)' : role === 'Operations' ? 'var(--info)' : 'var(--success)'
                  }} 
                />
                {role}
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" style={{ transform: isDropdownOpen ? 'rotate(180deg)' : 'none', transition: 'var(--transition-fast)' }}>
                  <path d="M6 9l6 6 6-6" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
              </button>

              {isDropdownOpen && (
                <div style={styles.dropdownMenu}>
                  <button onClick={() => handleRoleChange('Employee')} style={styles.dropdownItem}>
                    <span style={{ ...styles.roleIndicator, backgroundColor: 'var(--success)' }} />
                    Employee
                  </button>
                  <button onClick={() => handleRoleChange('Operations')} style={styles.dropdownItem}>
                    <span style={{ ...styles.roleIndicator, backgroundColor: 'var(--info)' }} />
                    Operations Manager
                  </button>
                  <button onClick={() => handleRoleChange('Admin')} style={styles.dropdownItem}>
                    <span style={{ ...styles.roleIndicator, backgroundColor: 'var(--danger)' }} />
                    Administrator
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </header>
  );
}

const styles: Record<string, React.CSSProperties> = {
  header: {
    background: 'rgba(8, 7, 16, 0.75)',
    backdropFilter: 'blur(16px)',
    WebkitBackdropFilter: 'blur(16px)',
    borderBottom: '1px solid var(--border-glass)',
    position: 'sticky',
    top: 0,
    zIndex: 1000,
    width: '100%',
  },
  headerInner: {
    maxWidth: '1400px',
    margin: '0 auto',
    padding: '1rem 1.5rem',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: '2rem',
  },
  logoGroup: {
    display: 'flex',
    alignItems: 'center',
    gap: '0.75rem',
    cursor: 'pointer',
  },
  logoIcon: {
    background: 'linear-gradient(135deg, var(--primary), var(--secondary))',
    color: '#fff',
    borderRadius: '10px',
    width: '38px',
    height: '38px',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    boxShadow: '0 4px 12px var(--primary-glow)',
  },
  logoText: {
    fontFamily: 'var(--font-display)',
    fontWeight: '800',
    fontSize: '1.4rem',
    letterSpacing: '-0.03em',
    color: '#fff',
  },
  logoAccent: {
    background: 'linear-gradient(135deg, var(--primary), var(--secondary))',
    WebkitBackgroundClip: 'text',
    WebkitTextFillColor: 'transparent',
    // Fallback if clip fails
    color: 'var(--primary)',
  },
  nav: {
    display: 'flex',
    alignItems: 'center',
    gap: '1.5rem',
  },
  navLink: {
    fontSize: '0.95rem',
    fontWeight: '500',
    color: 'var(--text-secondary)',
    padding: '0.5rem 0.75rem',
    borderRadius: '8px',
    transition: 'var(--transition-fast)',
  },
  navLinkActive: {
    color: 'var(--text-primary)',
    background: 'rgba(255, 255, 255, 0.05)',
    border: '1px solid var(--border-glass)',
  },
  rightSection: {
    display: 'flex',
    alignItems: 'center',
    gap: '1rem',
  },
  roleContainer: {
    display: 'flex',
    alignItems: 'center',
    gap: '0.75rem',
  },
  roleLabel: {
    fontSize: '0.85rem',
    color: 'var(--text-muted)',
    fontFamily: 'var(--font-display)',
    fontWeight: '500',
  },
  dropdownWrapper: {
    position: 'relative',
  },
  roleButton: {
    background: 'rgba(255, 255, 255, 0.05)',
    border: '1px solid',
    borderRadius: '8px',
    color: 'var(--text-primary)',
    padding: '0.5rem 1rem',
    fontSize: '0.9rem',
    fontWeight: '600',
    cursor: 'pointer',
    display: 'flex',
    alignItems: 'center',
    gap: '0.5rem',
    transition: 'var(--transition-smooth)',
  },
  roleIndicator: {
    width: '8px',
    height: '8px',
    borderRadius: '50%',
    display: 'inline-block',
  },
  dropdownMenu: {
    position: 'absolute',
    right: 0,
    top: 'calc(100% + 8px)',
    background: '#121023',
    border: '1px solid var(--border-glass)',
    borderRadius: '12px',
    padding: '0.5rem',
    width: '180px',
    boxShadow: '0 10px 25px rgba(0, 0, 0, 0.5)',
    display: 'flex',
    flexDirection: 'column',
    gap: '0.25rem',
  },
  dropdownItem: {
    background: 'transparent',
    border: 'none',
    color: 'var(--text-primary)',
    padding: '0.6rem 0.8rem',
    fontSize: '0.85rem',
    fontWeight: '500',
    borderRadius: '6px',
    cursor: 'pointer',
    display: 'flex',
    alignItems: 'center',
    gap: '0.75rem',
    textAlign: 'left',
    width: '100%',
    transition: 'var(--transition-fast)',
  },
};
