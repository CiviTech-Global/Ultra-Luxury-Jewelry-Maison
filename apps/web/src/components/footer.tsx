import Link from 'next/link';
import { Wordmark } from './icons';
const COLS: [string, [string, string][]][] = [
  ['Jewelry', [['/jewelry/high-jewelry/', 'High jewelry'], ['/jewelry/engagement-rings/', 'Engagement rings'], ['/jewelry/wedding-bands/', 'Wedding bands'], ['/jewelry/diamonds/', 'Diamonds'], ['/jewelry/gemstones/', 'Gemstones'], ['/jewelry/mens/', 'Men’s jewelry'], ['/gifts/', 'Gifts']]],
  ['The maison', [['/maison/', 'What élevé means'], ['/stones/', 'The stones'], ['/collections/', 'Collections'], ['/atelier/', 'Ring atelier'], ['/bespoke/', 'Bespoke']]],
  ['Help', [['/help/#delivery', 'Delivery'], ['/help/#returns', 'Returns'], ['/help/#sizes', 'Finding your size'], ['/help/#care', 'Care and warranty'], ['/help/#privacy', 'Privacy'], ['/contact/', 'Contact']]],
];
export const Footer = () => (
  <footer className="foot night"><div className="wrap"><div className="cols"><div style={{ display: 'grid', gap: '1.25rem', justifyItems: 'start', alignContent: 'start' }}><p className="t2">Sit down with us.</p><p className="quiet" style={{ maxWidth: '24rem' }}>Bring a stone, a sketch, or nothing but an occasion. The first conversation commits you to nothing.</p><Link className="btn line" href="/bespoke/#ask">Ask for an appointment</Link></div>
    {COLS.map(([name, links]) => <nav key={name} aria-label={name}><h2 className="lab" style={{ fontFamily: 'var(--sans)', letterSpacing: 0 }}>{name}</h2><ul className="quiet">{links.map(([href, n]) => <li key={href}><Link href={href}>{n}</Link></li>)}</ul></nav>)}</div>
    <Wordmark className="mark giant" /><p className="small quiet">The pictures on this site are rendered from our own drawings, facet by facet. They are not photographs of finished pieces.</p></div></footer>
);
