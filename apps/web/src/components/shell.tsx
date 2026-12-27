'use client';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useEffect, useState } from 'react';
import { ROOMS } from '@eleve/shared';
import { hasApi } from '@/lib/api';
import { boot, set, useStore } from '@/lib/store';
import { BagDrawer } from './bag';
import { Modal } from './dialog';
import { Icon, Wordmark } from './icons';
import { SearchDialog } from './search';

const Count = ({ n }: { n: number }) => (n ? <span className="count num" aria-hidden="true">{n}</span> : null), named = (name: string, n: number, what: string) => (n ? `${name}, ${n} ${what}` : name);
const LINKS = [['/jewelry/', 'Jewelry'], ['/collections/', 'Collections'], ['/atelier/', 'Ring atelier'], ['/bespoke/', 'Bespoke'], ['/maison/', 'The maison']] as const;

export function Header() {
  const [moved, setMoved] = useState(false), [menu, setMenu] = useState(false), path = usePathname();
  const items = useStore((s) => s.cart.reduce((n, l) => n + l.qty, 0)), wishes = useStore((s) => s.wishlist.length), unread = useStore((s) => s.me?.unread ?? 0), user = useStore((s) => s.me?.user);
  // These pages open with a picture or a dark room, so the header lies over it.
  const dark = path === '/' || path === '/atelier/' || path === '/stones/' || /^\/collections\/[^/]+\/$/.test(path);
  useEffect(() => { const f = () => setMoved(scrollY > (path === '/' ? innerHeight * .5 : 8)); f(); addEventListener('scroll', f, { passive: true }); return () => removeEventListener('scroll', f); }, [path]);
  useEffect(() => setMenu(false), [path]);
  return (
    <header className={`bar${dark ? ' night' : ''}${moved ? ' solid' : ''}`}><div className="wrap">
      <div><button type="button" className="menubtn" aria-haspopup="dialog" onClick={() => setMenu(true)}><i />Menu</button><nav aria-label="Main">{LINKS.map(([href, name]) => <Link key={href} href={href} aria-current={path.startsWith(href) ? 'page' : undefined}>{name}</Link>)}</nav></div>
      <Link href="/" aria-label="ÉLÉVÉ, home"><Wordmark /></Link>
      <div className="tools"><button type="button" className="icon" aria-label="Search" onClick={() => set({ searchOpen: true })}><Icon name="search" /></button>
        <Link className="icon hide-s" href="/wishlist/" aria-label={named('Wishlist', wishes, 'saved')}><Icon name="heart" /><Count n={wishes} /></Link>
        {hasApi && <Link className="icon hide-s" href="/account/" aria-label={named(user ? 'Your account' : 'Sign in', unread, 'new messages')}><Icon name="user" /><Count n={unread} /></Link>}
        <button type="button" className="icon" aria-label={named('Bag', items, 'inside')} onClick={() => set({ bagOpen: true })}><Icon name="bag" /><Count n={items} /></button></div></div>
      <Modal open={menu} onClose={() => setMenu(false)} label="Menu" className="atlas night"><header><Wordmark /><button type="button" className="icon" aria-label="Close menu" onClick={() => setMenu(false)}><Icon name="close" /></button></header>
        <nav aria-label="Menu" onClick={(e) => { if ((e.target as HTMLElement).closest('a')) setMenu(false); }}><ul className="big">{LINKS.map(([href, name]) => <li key={href}><Link href={href}>{name}</Link></li>)}</ul>
          <ul className="rest">{ROOMS.slice(0, 13).map((r) => <li key={r.id}><Link href={`/jewelry/${r.id}/`}>{r.name}</Link></li>)}<li><Link href="/stones/">The stones</Link></li><li><Link href="/gifts/">Gifts</Link></li></ul>
          <ul className="rest quiet"><li><Link href="/wishlist/">Wishlist{wishes ? ` (${wishes})` : ''}</Link></li>{hasApi && <li><Link href="/account/">{user ? 'Your account' : 'Sign in'}</Link></li>}<li><Link href="/help/">Delivery and care</Link></li><li><Link href="/contact/">Contact</Link></li></ul></nav></Modal>
    </header>
  );
}
function Tray() {
  const n = useStore((s) => s.compare.length), path = usePathname(); if (!n || path === '/compare/' || path === '/checkout/' || path === '/atelier/') return null;
  return <div className="tray" role="region" aria-label="Comparison"><span className="small">{n === 1 ? 'One piece to compare' : `${n} pieces to compare`}</span><Link className="btn slim night" href="/compare/">Compare</Link><button type="button" className="icon" aria-label="Clear comparison" onClick={() => set({ compare: [] })}><Icon name="close" /></button></div>;
}
function Toast() { const t = useStore((s) => s.toast); return <div role="status">{t && <p className="toast" key={t.id}>{t.text}</p>}</div>; }
export function Shell() {
  const path = usePathname(); useEffect(boot, []);
  // Eased wheel scrolling, only for a mouse and only for people who haven't asked for less motion.
  useEffect(() => {
    if (!matchMedia('(pointer: fine) and (prefers-reduced-motion: no-preference)').matches) return; let stop = () => {}, gone = false;
    void import('lenis').then(({ default: Lenis }) => { if (gone) return; const l = new Lenis({ autoRaf: true, lerp: .1, anchors: true }); stop = () => l.destroy(); }); return () => { gone = true; stop(); };
  }, [path]);
  return <><Tray /><BagDrawer /><SearchDialog /><Toast /></>;
}
