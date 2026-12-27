export type Kind = 'rings' | 'necklaces' | 'pendants' | 'bracelets' | 'earrings' | 'cufflinks';
export type MetalId = 'platinum' | 'yellow' | 'rose' | 'white';
export type Gem = 'diamond' | 'sapphire' | 'emerald' | 'ruby' | 'onyx';
export type CollectionId = 'accent' | 'serment' | 'lumiere' | 'jardin-mineral' | 'clair-obscur' | 'meridien';
export type Occasion = 'engagement' | 'wedding' | 'anniversary' | 'birthday' | 'evening' | 'every-day';

export interface Option { id: string; label: string }
export interface Product {
  id: string; name: string; kind: Kind; collection: CollectionId;
  /** One line, for cards and previews. */
  line: string;
  description: string;
  /** How it is built, as the drawing has it. */
  craft: string;
  /** The first metal is the one it is shown in. */
  metals: MetalId[];
  gems: Gem[];
  /** What each part of the drawing is set with, when it is not diamond. */
  set?: Record<string, Gem>;
  /** List price in cents for each metal. Null for pieces sold only in person. The database price wins once the API is connected. */
  price: Partial<Record<MetalId, number>> | null;
  options: Option[];
  occasions: Occasion[];
  /** Year and month it joined the collection. */
  released: string;
  limited?: boolean;
  men?: boolean;
  engagement?: boolean;
  wedding?: boolean;
  /** Letters that fit inside the band or on the back. */
  engraving?: number;
  goesWith: string[];
}
export interface Collection { id: CollectionId; name: string; kind: string; line: string; text: string[]; picture: { key: string; alt: string }; products: string[] }
/** Measured from the drawing by scripts/facts.mjs. Never typed in by hand. */
export interface Facts { stones: number; carats: number; groups: { cut: string; role: string; gem: Gem; count: number; carats: number; width: number }[]; size: [number, number, number]; triangles: number }
