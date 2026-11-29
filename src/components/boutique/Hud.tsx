import { useEffect, useRef, useState } from "react";
import { ShoppingBag, X, Minus, Plus, Link2, Move } from "lucide-react";
import { useServerFn } from "@tanstack/react-start";
import { useBoutique, type RoomId } from "@/lib/boutique-store";
import { cartCount, cartTotal, type Product } from "@/lib/boutique-types";
import { getPrintifyProducts, getPrintifyShops } from "@/lib/boutique-printify.functions";
import { ROOMS, camBus, input } from "./world";

const money = (n: number) => n.toLocaleString("en-US", { style: "currency", currency: "USD", maximumFractionDigits: n % 1 ? 2 : 0 });
const glass = "border border-primary/25 bg-background/70 backdrop-blur-xl";
const goldBtn = "rounded-sm bg-primary px-5 py-2.5 text-xs font-medium uppercase tracking-[0.2em] text-primary-foreground transition hover:brightness-110 disabled:opacity-40";
const ghostBtn = "rounded-sm border border-primary/40 px-3 py-2 text-[11px] uppercase tracking-[0.2em] text-foreground transition hover:bg-primary/10";

export function Hud({ products }: { products: Product[] }) {
  const entered = useBoutique((s) => s.entered);
  const room = useBoutique((s) => s.room);
  const selectedId = useBoutique((s) => s.selectedId);
  const hovered = useBoutique((s) => s.hovered);
  const cart = useBoutique((s) => s.cart);
  const [cartOpen, setCartOpen] = useState(false);
  const [pfOpen, setPfOpen] = useState(false);
  const [touch, setTouch] = useState(false);
  useEffect(() => setTouch(window.matchMedia("(pointer: coarse)").matches), []);
  const selected = products.find((p) => p.id === selectedId) ?? null;
  const hoveredP = products.find((p) => p.id === hovered);

  return (
    <div className="pointer-events-none absolute inset-0 font-sans text-foreground">
      {/* top bar */}
      <div className="pointer-events-auto absolute inset-x-0 top-0 flex items-center justify-between gap-3 bg-gradient-to-b from-background/80 to-transparent px-4 py-3 md:px-8">
        <div className="leading-none">
          <div className="font-display text-lg tracking-[0.3em] text-primary md:text-xl">ANOMALYXIS</div>
          <div className="mt-1 text-[9px] uppercase tracking-[0.45em] text-muted-foreground">Beyond fashion</div>
        </div>
        {entered && (
          <nav className="hidden gap-1 md:flex" aria-label="Rooms">
            {(Object.keys(ROOMS) as RoomId[]).map((r) => (
              <button key={r} onClick={() => camBus.flyTo(r)} className={`px-3 py-1.5 text-[11px] uppercase tracking-[0.25em] transition ${room === r ? "text-primary" : "text-muted-foreground hover:text-foreground"}`}>
                {ROOMS[r].label}
              </button>
            ))}
          </nav>
        )}
        <div className="flex items-center gap-2">
          <button onClick={() => setPfOpen(true)} className={ghostBtn} aria-label="Import from Printify">
            <Link2 className="mr-1 inline h-3.5 w-3.5" />
            <span className="hidden sm:inline">Printify</span>
          </button>
          <button onClick={() => setCartOpen(true)} className={`${ghostBtn} relative`} aria-label="Open cart">
            <ShoppingBag className="h-4 w-4" />
            {cartCount(cart) > 0 && <span className="absolute -right-1.5 -top-1.5 grid h-5 w-5 place-items-center rounded-full bg-primary text-[10px] text-primary-foreground">{cartCount(cart)}</span>}
          </button>
        </div>
      </div>

      {entered && (
        <nav className="pointer-events-auto absolute inset-x-0 top-16 flex justify-center gap-1 md:hidden" aria-label="Rooms">
          {(Object.keys(ROOMS) as RoomId[]).map((r) => (
            <button key={r} onClick={() => camBus.flyTo(r)} className={`rounded-sm px-2.5 py-1 text-[10px] uppercase tracking-[0.2em] ${room === r ? "bg-primary text-primary-foreground" : "bg-background/60 text-muted-foreground"}`}>
              {ROOMS[r].label}
            </button>
          ))}
        </nav>
      )}

      {!entered && <Intro />}

      {entered && !selected && !touch && (
        <>
          <div className="absolute left-1/2 top-1/2 h-1.5 w-1.5 -translate-x-1/2 -translate-y-1/2 rounded-full bg-primary/80" />
          {hoveredP && (
            <div className={`absolute left-1/2 top-[calc(50%+22px)] -translate-x-1/2 px-3 py-1.5 text-xs ${glass}`}>
              {hoveredP.name} · <span className="text-primary">{money(hoveredP.price)}</span> — click to inspect
            </div>
          )}
          <div className="absolute bottom-4 left-1/2 -translate-x-1/2 text-center text-[10px] uppercase tracking-[0.25em] text-muted-foreground">
            Click to look · WASD move · Shift sprint · Click a piece to inspect · Esc release
          </div>
        </>
      )}

      {entered && !selected && touch && <Joystick />}
      {entered && !selected && touch && (
        <div className="absolute bottom-6 right-4 max-w-[45%] text-right text-[10px] uppercase tracking-[0.2em] text-muted-foreground">Drag to look · Tap a piece</div>
      )}

      {selected && <ProductPanel product={selected} onCart={() => setCartOpen(true)} />}
      {cartOpen && <CartDrawer products={products} onClose={() => setCartOpen(false)} />}
      {pfOpen && <PrintifyDialog onClose={() => setPfOpen(false)} />}
    </div>
  );
}

function Intro() {
  return (
    <div className="pointer-events-auto absolute inset-0 grid place-items-center bg-gradient-to-t from-background via-background/40 to-transparent">
      <div className="mt-40 px-6 text-center">
        <p className="text-[10px] uppercase tracking-[0.6em] text-primary">The flagship</p>
        <h1 className="mt-4 font-display text-4xl tracking-[0.25em] md:text-6xl">ANOMALYXIS</h1>
        <p className="mx-auto mt-4 max-w-md text-sm text-muted-foreground">Step inside a black marble atrium. Walk the collections, inspect each piece, and shop the floor.</p>
        <button onClick={() => camBus.enter()} className={`${goldBtn} mt-8`}>Enter the boutique</button>
      </div>
    </div>
  );
}

function ProductPanel({ product, onCart }: { product: Product; onCart: () => void }) {
  const select = useBoutique((s) => s.select);
  const add = useBoutique((s) => s.addToCart);
  const [size, setSize] = useState<string | null>(product.sizes.length === 1 ? (product.sizes[0] ?? null) : null);
  const [added, setAdded] = useState(false);
  useEffect(() => {
    setSize(product.sizes.length === 1 ? (product.sizes[0] ?? null) : null);
    setAdded(false);
  }, [product]);
  return (
    <aside className={`pointer-events-auto absolute bottom-0 right-0 max-h-[60vh] w-full overflow-y-auto p-6 md:bottom-6 md:right-6 md:top-24 md:max-h-none md:w-96 ${glass} animate-in slide-in-from-right-8 fade-in duration-500`}>
      <button onClick={() => select(null)} className="absolute right-3 top-3 p-1 text-muted-foreground hover:text-foreground" aria-label="Close">
        <X className="h-5 w-5" />
      </button>
      <p className="text-[10px] uppercase tracking-[0.4em] text-primary">{product.collection === "atrium" ? "Runway" : product.collection} {product.source === "printify" && "· Printify"}</p>
      <h2 className="mt-2 font-display text-2xl leading-tight">{product.name}</h2>
      <p className="mt-2 text-lg text-primary">{money(product.price)}</p>
      {product.image && <img src={product.image} alt={product.name} className="mt-4 aspect-square w-full rounded-sm object-cover" loading="lazy" />}
      {product.description && <p className="mt-4 text-sm leading-relaxed text-muted-foreground">{product.description}</p>}
      <p className="mt-5 text-[10px] uppercase tracking-[0.3em] text-muted-foreground">Size</p>
      <div className="mt-2 flex flex-wrap gap-2">
        {product.sizes.map((s) => (
          <button key={s} onClick={() => setSize(s)} className={`min-w-11 rounded-sm border px-3 py-2 text-xs ${size === s ? "border-primary bg-primary text-primary-foreground" : "border-border hover:border-primary/60"}`}>
            {s}
          </button>
        ))}
      </div>
      <button
        disabled={!size}
        onClick={() => {
          if (!size) return;
          add(product.id, size);
          setAdded(true);
        }}
        className={`${goldBtn} mt-6 w-full`}
      >
        {size ? "Add to cart" : "Select a size"}
      </button>
      {added && (
        <button onClick={onCart} className="mt-3 w-full text-xs text-primary underline-offset-4 hover:underline">
          Added — view cart
        </button>
      )}
      <p className="mt-4 text-center text-[10px] uppercase tracking-[0.25em] text-muted-foreground">Esc or × to return to the floor</p>
    </aside>
  );
}

function CartDrawer({ products, onClose }: { products: Product[]; onClose: () => void }) {
  const cart = useBoutique((s) => s.cart);
  const setQty = useBoutique((s) => s.setQty);
  const [note, setNote] = useState(false);
  return (
    <div className="pointer-events-auto absolute inset-0 flex justify-end bg-background/50" onClick={onClose}>
      <aside onClick={(e) => e.stopPropagation()} className={`flex h-full w-full max-w-md flex-col p-6 ${glass} animate-in slide-in-from-right fade-in duration-300`}>
        <div className="flex items-center justify-between">
          <h2 className="font-display text-xl tracking-[0.2em]">YOUR BAG</h2>
          <button onClick={onClose} aria-label="Close cart"><X className="h-5 w-5" /></button>
        </div>
        <div className="mt-6 flex-1 space-y-4 overflow-y-auto">
          {cart.length === 0 && <p className="text-sm text-muted-foreground">Your bag is empty. Pick a piece on the floor to begin.</p>}
          {cart.map((c) => {
            const p = products.find((x) => x.id === c.productId);
            if (!p) return null;
            return (
              <div key={`${c.productId}-${c.size}`} className="flex gap-3 border-b border-border pb-4">
                <div className="h-16 w-14 shrink-0 rounded-sm border border-border" style={{ background: p.image ? `center/cover url(${p.image})` : p.color }} />
                <div className="flex-1">
                  <p className="text-sm">{p.name}</p>
                  <p className="text-xs text-muted-foreground">Size {c.size}</p>
                  <div className="mt-2 flex items-center gap-2">
                    <button onClick={() => setQty(c.productId, c.size, c.qty - 1)} aria-label="Decrease"><Minus className="h-3.5 w-3.5" /></button>
                    <span className="w-5 text-center text-sm">{c.qty}</span>
                    <button onClick={() => setQty(c.productId, c.size, c.qty + 1)} aria-label="Increase"><Plus className="h-3.5 w-3.5" /></button>
                  </div>
                </div>
                <p className="text-sm text-primary">{money(p.price * c.qty)}</p>
              </div>
            );
          })}
        </div>
        <div className="border-t border-border pt-4">
          <div className="flex justify-between text-sm"><span>Total</span><span className="text-primary">{money(cartTotal(cart, products))}</span></div>
          <button disabled={!cart.length} onClick={() => setNote(true)} className={`${goldBtn} mt-4 w-full`}>Checkout</button>
          {note && <p className="mt-3 text-xs text-muted-foreground">Payments aren't connected yet — your bag is saved on this device.</p>}
        </div>
      </aside>
    </div>
  );
}

function PrintifyDialog({ onClose }: { onClose: () => void }) {
  const st = useBoutique();
  const fetchShops = useServerFn(getPrintifyShops);
  const fetchProducts = useServerFn(getPrintifyProducts);
  const [token, setToken] = useState(st.printifyToken);
  const [shops, setShops] = useState<{ id: string; title: string }[]>([]);
  const [shopId, setShopId] = useState(st.printifyShopId);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);

  const loadShops = async () => {
    setBusy(true);
    setMsg(null);
    const r = await fetchShops({ data: { token } }).catch(() => ({ shops: [], error: "Check the token and try again." }));
    setBusy(false);
    if (r.error) return setMsg({ ok: false, text: r.error });
    setShops(r.shops);
    if (r.shops[0] && !r.shops.some((s) => s.id === shopId)) setShopId(r.shops[0].id);
    setMsg({ ok: true, text: r.shops.length ? `Found ${r.shops.length} shop(s).` : "No shops on this account." });
  };
  const importProducts = async () => {
    setBusy(true);
    setMsg(null);
    const r = await fetchProducts({ data: { token, shopId } }).catch(() => ({ products: [], error: "Import failed. Try again." }));
    setBusy(false);
    if (r.error) return setMsg({ ok: false, text: r.error });
    st.setImported(r.products);
    st.setPrintify(token, shopId);
    setMsg({ ok: true, text: `Imported ${r.products.length} products onto the boutique floor.` });
  };

  return (
    <div className="pointer-events-auto absolute inset-0 grid place-items-center bg-background/60 p-4" onClick={onClose}>
      <form onClick={(e) => e.stopPropagation()} onSubmit={(e) => { e.preventDefault(); void (shops.length ? importProducts() : loadShops()); }} className={`w-full max-w-md p-6 ${glass} animate-in zoom-in-95 fade-in duration-300`}>
        <div className="flex items-center justify-between">
          <h2 className="font-display text-xl tracking-[0.2em]">PRINTIFY</h2>
          <button type="button" onClick={onClose} aria-label="Close"><X className="h-5 w-5" /></button>
        </div>
        <p className="mt-2 text-xs text-muted-foreground">Paste your Printify API token (Printify → My Profile → Connections). It stays in this browser and is only sent to load your products.</p>
        <label className="mt-5 block text-[10px] uppercase tracking-[0.3em] text-muted-foreground" htmlFor="pf-token">API token</label>
        <input id="pf-token" type="password" autoComplete="off" value={token} onChange={(e) => { setToken(e.target.value); setShops([]); }} className="mt-2 w-full rounded-sm border border-border bg-background/60 px-3 py-2 text-sm outline-none focus:border-primary" placeholder="eyJ0eXAiOiJKV1Qi…" />
        {shops.length > 0 && (
          <>
            <label className="mt-4 block text-[10px] uppercase tracking-[0.3em] text-muted-foreground" htmlFor="pf-shop">Shop</label>
            <select id="pf-shop" value={shopId} onChange={(e) => setShopId(e.target.value)} className="mt-2 w-full rounded-sm border border-border bg-background px-3 py-2 text-sm">
              {shops.map((s) => <option key={s.id} value={s.id}>{s.title}</option>)}
            </select>
          </>
        )}
        {msg && <p className={`mt-4 text-xs ${msg.ok ? "text-primary" : "text-destructive"}`}>{msg.text}</p>}
        <div className="mt-6 flex gap-2">
          <button type="submit" disabled={busy || token.trim().length < 20} className={`${goldBtn} flex-1`}>
            {busy ? "Working…" : shops.length ? "Import products" : "Connect"}
          </button>
          {st.imported.length > 0 && <button type="button" onClick={() => { st.clearImported(); setMsg({ ok: true, text: "Back to the house collection." }); }} className={ghostBtn}>Clear</button>}
        </div>
        {st.imported.length > 0 && <p className="mt-3 text-[11px] text-muted-foreground">{st.imported.length} Printify products on display.</p>}
      </form>
    </div>
  );
}

function Joystick() {
  const base = useRef<HTMLDivElement>(null);
  const [knob, setKnob] = useState({ x: 0, y: 0 });
  const id = useRef<number | null>(null);
  const R = 48;
  const update = (e: React.PointerEvent) => {
    const r = base.current?.getBoundingClientRect();
    if (!r) return;
    let x = e.clientX - (r.left + r.width / 2), y = e.clientY - (r.top + r.height / 2);
    const l = Math.hypot(x, y);
    if (l > R) { x = (x / l) * R; y = (y / l) * R; }
    setKnob({ x, y });
    input.right = x / R;
    input.forward = -y / R;
  };
  const end = () => { id.current = null; setKnob({ x: 0, y: 0 }); input.right = 0; input.forward = 0; };
  useEffect(() => end, []);
  return (
    <div
      ref={base}
      className="pointer-events-auto absolute bottom-8 left-8 grid h-28 w-28 touch-none place-items-center rounded-full border border-primary/40 bg-background/40 backdrop-blur"
      onPointerDown={(e) => { id.current = e.pointerId; e.currentTarget.setPointerCapture(e.pointerId); update(e); }}
      onPointerMove={(e) => { if (e.pointerId === id.current) update(e); }}
      onPointerUp={end}
      onPointerCancel={end}
      aria-label="Move"
    >
      <div className="grid h-12 w-12 place-items-center rounded-full bg-primary/80 text-primary-foreground" style={{ transform: `translate(${knob.x}px, ${knob.y}px)` }}>
        <Move className="h-4 w-4" />
      </div>
    </div>
  );
}
