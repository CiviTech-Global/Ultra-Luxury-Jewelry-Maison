'use client';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useDeferredValue, useEffect, useRef, useState } from 'react';
import { KINDS, productById } from '@eleve/shared';
import { search } from '@/lib/browse';
import { set, useStore } from '@/lib/store';
import { Modal } from './dialog';
import { Icon } from './icons';
import { Shot } from './pic';
import { Price } from './piece';

const START = ['accent-ring', 'nuit-ring', 'verger-earrings', 'serment-band', 'lumiere-line', 'sceau-signet'].map((id) => productById(id)!);
const TRY = ['Emerald', 'Engagement ring', 'Rose gold', 'Pear', 'Wedding band'];
export function SearchDialog() {
  const open = useStore((s) => s.searchOpen), [q, setQ] = useState(''), [at, setAt] = useState(-1), input = useRef<HTMLInputElement>(null), router = useRouter();
  const typed = useDeferredValue(q).trim(), hits = typed ? search(typed) : START, shown = hits.slice(0, 9), close = () => set({ searchOpen: false }), go = (href: string) => { close(); router.push(href); };
  useEffect(() => { if (open) { input.current?.focus(); input.current?.select(); } }, [open]);
  return (
    <Modal open={open} onClose={close} label="Search" className="seek day"><div className="wrap">
      <form role="search" onSubmit={(e) => { e.preventDefault(); const h = shown[at]; go(h ? `/piece/${h.id}/` : `/jewelry/?q=${encodeURIComponent(q.trim())}`); }}>
        <input ref={input} type="search" value={q} placeholder="What are you looking for?" aria-label="Search the jewelry" maxLength={80} autoComplete="off" spellCheck={false} role="combobox" aria-expanded={shown.length > 0} aria-controls="hits" aria-activedescendant={at >= 0 && shown[at] ? `hit-${at}` : undefined} onChange={(e) => { setQ(e.target.value); setAt(-1); }}
          onKeyDown={(e) => { if (e.key === 'ArrowDown') { e.preventDefault(); setAt((i) => Math.min(i + 1, shown.length - 1)); } if (e.key === 'ArrowUp') { e.preventDefault(); setAt((i) => Math.max(i - 1, -1)); } }} />
        <button type="button" className="icon" aria-label="Close search" onClick={close}><Icon name="close" /></button></form>
      <div className="chips" style={{ paddingTop: '1.25rem' }}>{!typed && TRY.map((w) => <button type="button" className="chip" key={w} onClick={() => { setQ(w); input.current?.focus(); }}>{w}</button>)}<p className={typed ? 'small quiet' : 'sr'} role="status">{!typed ? '' : hits.length ? `${hits.length} ${hits.length === 1 ? 'piece' : 'pieces'}` : `Nothing matches “${typed}”. Try a stone, a metal or a kind of jewelry.`}</p></div>
      <div className="hits" id="hits" role="listbox" aria-label="Suggestions">{shown.map((p, i) => <Link key={p.id} className="hit" role="option" aria-selected={i === at} id={`hit-${i}`} href={`/piece/${p.id}/`} onClick={close}><span className="plate"><Shot p={p} sizes="72px" decorative /></span><span><b>{p.name}</b><br /><span className="small quiet">{KINDS[p.kind]}</span></span><span className="small"><Price p={p} /></span></Link>)}</div>
      {hits.length > shown.length && <p style={{ paddingBottom: '2rem' }}><Link className="link" href={`/jewelry/?q=${encodeURIComponent(typed)}`} onClick={close}>See all {hits.length}</Link></p>}</div></Modal>
  );
}
