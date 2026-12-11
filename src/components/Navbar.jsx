import { useEffect, useRef } from 'react';
import { Link, NavLink, useLocation } from 'react-router-dom';
import { Menu, X } from 'lucide-react';
import SearchBar from './SearchBar';

const NAV_ITEMS = [
  { label: 'Home', to: '/' },
  { label: 'All Tools', to: '/tools' },
  { label: 'How It Works', to: '/#how-it-works', isHash: true },
  { label: 'About', to: '/about' },
  { label: 'FAQ', to: '/faq' },
];

export default function Navbar() {
  const drawerRef = useRef(null);
  const location = useLocation();

  useEffect(() => {
    const dialog = drawerRef.current;
    if (dialog && dialog.open) {
      dialog.close();
    }
  }, [location.pathname, location.hash]);

  function openDrawer() {
    drawerRef.current?.showModal();
  }

  function closeDrawer() {
    drawerRef.current?.close();
  }

  function handleDialogClick(e) {
    const dialog = drawerRef.current;
    if (!dialog) return;
    const rect = dialog.getBoundingClientRect();
    if (
      e.clientX < rect.left ||
      e.clientX > rect.right ||
      e.clientY < rect.top ||
      e.clientY > rect.bottom
    ) {
      dialog.close();
    }
  }

  return (
    <header className="navbar">
      <div className="container navbar__inner">
        <Link to="/" className="navbar__brand" aria-label="iEditPDF Home">
          <img
            src="/ieditpdf-logo.jpg"
            alt="iEditPDF"
            className="navbar__logo-img"
          />
        </Link>

        <nav aria-label="Main navigation">
          <ul className="navbar__links">
            {NAV_ITEMS.map((item) => (
              <li key={item.label}>
                {item.isHash ? (
                  <Link to={item.to} className="navbar__link">
                    {item.label}
                  </Link>
                ) : (
                  <NavLink
                    to={item.to}
                    end={item.to === '/'}
                    className={({ isActive }) =>
                      `navbar__link ${isActive ? 'is-active' : ''}`
                    }
                  >
                    {item.label}
                  </NavLink>
                )}
              </li>
            ))}
          </ul>
        </nav>

        <div className="navbar__actions">
          <div className="navbar__search">
            <SearchBar placeholder="Search tools..." />
          </div>
          <button
            type="button"
            className="btn btn--outline btn--icon navbar__menu-btn"
            onClick={openDrawer}
            aria-label="Open navigation menu"
            aria-controls="mobile-nav-drawer"
          >
            <Menu size={20} />
          </button>
        </div>
      </div>

      <dialog
        id="mobile-nav-drawer"
        ref={drawerRef}
        className="drawer-dialog"
        aria-label="Mobile navigation"
        onClick={handleDialogClick}
      >
        <div className="drawer-dialog__header">
          <Link to="/" className="navbar__brand" onClick={closeDrawer} aria-label="iEditPDF Home">
            <img
              src="/ieditpdf-logo.jpg"
              alt="iEditPDF"
              className="navbar__logo-img"
              style={{ blockSize: '36px' }}
            />
          </Link>
          <button
            type="button"
            className="btn btn--ghost btn--icon"
            onClick={closeDrawer}
            aria-label="Close navigation menu"
            autoFocus
          >
            <X size={20} />
          </button>
        </div>

        <SearchBar placeholder="Search PDF tools..." />

        <nav className="drawer-dialog__nav" aria-label="Mobile navigation links">
          {NAV_ITEMS.map((item) => (
            <Link
              key={item.label}
              to={item.to}
              className="drawer-dialog__link"
              onClick={closeDrawer}
            >
              {item.label}
            </Link>
          ))}
        </nav>
      </dialog>
    </header>
  );
}
