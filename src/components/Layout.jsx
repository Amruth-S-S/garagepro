import { useEffect, useRef, useState } from 'react';
import { Link, NavLink, useLocation } from 'react-router-dom';
import { ADMIN_MENU, LEAVES, MENU } from '../menus.js';
import Icon from './Icon.jsx';

const initials = (name = '') => name.split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0].toUpperCase()).join('') || 'U';

function Item({ to, icon, label, end }) {
  return (
    <NavLink to={to} end={end} className="nav-link" title={label}>
      <Icon name={icon} size={19} /><span>{label}</span>
    </NavLink>
  );
}

function Group({ group, items }) {
  const { pathname } = useLocation();
  const active = items.some((i) => pathname.startsWith(i.path));
  const [open, setOpen] = useState(active || group.label === 'Masters');
  useEffect(() => { if (active) setOpen(true); }, [active]);
  return (
    <div className={`nav-group${active ? ' has-active' : ''}`}>
      <button type="button" className="nav-link" title={group.label} aria-expanded={open} onClick={() => setOpen(!open)}>
        <Icon name={group.icon} size={19} /><span>{group.label}</span>
        <Icon name="chevron" size={16} className={open ? 'chev open' : 'chev'} />
      </button>
      {open && <div className="nav-sub">{items.map((i) => <Item key={i.path} to={i.path} icon={i.icon} label={i.label} />)}</div>}
    </div>
  );
}

function UserMenu({ user, onLogout }) {
  const [open, setOpen] = useState(false);
  const ref = useRef(null);
  const { pathname } = useLocation();
  useEffect(() => setOpen(false), [pathname]);
  useEffect(() => {
    if (!open) return undefined;
    const away = (e) => { if (!ref.current?.contains(e.target)) setOpen(false); };
    const esc = (e) => { if (e.key === 'Escape') setOpen(false); };
    document.addEventListener('mousedown', away);
    document.addEventListener('keydown', esc);
    return () => { document.removeEventListener('mousedown', away); document.removeEventListener('keydown', esc); };
  }, [open]);
  return (
    <div className="user-menu" ref={ref}>
      <button type="button" className="user-btn" aria-haspopup="menu" aria-expanded={open} onClick={() => setOpen(!open)}>
        <span className="avatar sm">{initials(user.fullName)}</span>
        <span className="user-name">{user.fullName}</span>
        <Icon name="chevron" size={16} className={open ? 'chev open' : 'chev'} />
      </button>
      {open && (
        <div className="dropdown" role="menu">
          <div className="dropdown-head">
            <span className="avatar">{initials(user.fullName)}</span>
            <span><strong>{user.fullName}</strong><small>{user.role === 'admin' ? 'Administrator' : 'Staff'}</small></span>
          </div>
          <Link to="/password" role="menuitem" className="dropdown-item"><Icon name="lock" size={18} />Change password</Link>
          <button type="button" role="menuitem" className="dropdown-item danger" onClick={() => { setOpen(false); onLogout(); }}><Icon name="logout" size={18} />Logout</button>
        </div>
      )}
    </div>
  );
}

const pageTitle = (pathname) => {
  if (pathname === '/') return 'Home';
  if (pathname === '/password') return 'Change password';
  if (pathname === ADMIN_MENU.path) return ADMIN_MENU.label;
  return LEAVES.find((l) => pathname.startsWith(l.path))?.label || 'GaragePro';
};

export default function Layout({ user, onLogout, children }) {
  const [drawer, setDrawer] = useState(false);
  const [collapsed, setCollapsed] = useState(() => localStorage.getItem('gp_sidebar') === 'collapsed');
  const toggleCollapsed = () => setCollapsed((c) => {
    localStorage.setItem('gp_sidebar', c ? 'open' : 'collapsed');
    return !c;
  });
  const { pathname } = useLocation();
  useEffect(() => { setDrawer(false); window.scrollTo(0, 0); }, [pathname]);
  const can = (i) => user.menus.includes(i.key);
  const quick = ['jobcard', 'estimate', 'invoice'].map((k) => LEAVES.find((l) => l.key === k)).filter(can);
  const today = new Date().toLocaleDateString('en-IN', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });

  return (
    <div className={collapsed ? 'shell collapsed' : 'shell'}>
      {drawer && <div className="scrim no-print" onClick={() => setDrawer(false)} />}
      <aside className={drawer ? 'sidebar open no-print' : 'sidebar no-print'}>
        <div className="brand-row">
          <Link to="/" className="brand" title="GaragePro">
            <span className="logo"><Icon name="wrench" size={22} /></span>
            <span className="brand-text"><strong>GaragePro</strong><small>Workshop manager</small></span>
          </Link>
          <button type="button" className="collapse-btn" onClick={toggleCollapsed} aria-expanded={!collapsed}
            aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'} title={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}>
            <Icon name="left" size={18} />
          </button>
        </div>
        <nav aria-label="Main">
          <p className="nav-caption">Menu</p>
          <Item to="/" end icon="home" label="Home" />
          {MENU.map((m) => {
            if (!m.children) return can(m) && <Item key={m.key} to={m.path} icon={m.icon} label={m.label} />;
            const items = m.children.filter(can);
            return items.length > 0 && <Group key={m.label} group={m} items={items} />;
          })}
          {user.role === 'admin' && (
            <>
              <p className="nav-caption">Admin</p>
              <Item to={ADMIN_MENU.path} icon={ADMIN_MENU.icon} label={ADMIN_MENU.label} />
            </>
          )}
        </nav>
        <div className="side-foot">
          <div className="me" title={user.fullName}>
            <span className="avatar">{initials(user.fullName)}</span>
            <span className="me-text"><strong>{user.fullName}</strong><small>{user.role === 'admin' ? 'Administrator' : 'Staff'}</small></span>
          </div>
        </div>
      </aside>

      <div className="content">
        <header className="topbar no-print">
          <button type="button" className="icon-btn menu-btn" aria-label="Open menu" onClick={() => setDrawer(true)}><Icon name="menu" size={22} /></button>
          <div className="top-title"><strong>{pageTitle(pathname)}</strong><small>{today}</small></div>
          <div className="top-actions">
            {can({ key: 'notification' }) && (
              <NavLink to="/notifications" className="icon-btn" aria-label="Notifications"><Icon name="notification" size={20} /></NavLink>
            )}
            <UserMenu user={user} onLogout={onLogout} />
          </div>
        </header>
        <main>{children}</main>
      </div>

      <nav className="bottom-bar no-print" aria-label="Quick">
        <NavLink to="/" end><Icon name="home" size={21} /><span>Home</span></NavLink>
        {quick.map((i) => <NavLink key={i.path} to={i.path}><Icon name={i.icon} size={21} /><span>{i.label}</span></NavLink>)}
        <button type="button" onClick={() => setDrawer(true)}><Icon name="menu" size={21} /><span>Menu</span></button>
      </nav>
    </div>
  );
}
