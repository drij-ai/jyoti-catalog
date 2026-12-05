import { useEffect, useState } from "react";
import QRCode from "qrcode";
import { api } from "./api";
import Owner from "./Owner";
import { Badge, Thumb, rs } from "./ui";

const loadEst = () => { try { return JSON.parse(localStorage.getItem("estimate") || "[]"); } catch { return []; } };
const icon = (n = "") => {
  n = n.toLowerCase();
  return /mcb|gear/.test(n) ? "⚡" : /wire|cable/.test(n) ? "🔌" : /switch|socket/.test(n) ? "🔘" : /led|light/.test(n) ? "💡" : /fan/.test(n) ? "🌀" : /conduit|pipe/.test(n) ? "🛠️" : "📦";
};

const QrIcon = () => (
  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <rect x="3" y="3" width="7" height="7" rx="1.5" /><rect x="14" y="3" width="7" height="7" rx="1.5" /><rect x="3" y="14" width="7" height="7" rx="1.5" />
    <path d="M14 14h3v3h-3zM21 14v.01M14 21h.01M17.5 21H21v-3.5" />
  </svg>
);
const LockIcon = () => (
  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#f97316" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <rect x="4" y="11" width="16" height="10" rx="2.5" /><path d="M8 11V7.5a4 4 0 0 1 8 0V11" />
  </svg>
);
const hbtn = "flex items-center gap-2 bg-slate-50 hover:bg-white border border-slate-200 text-ink text-[13px] font-bold rounded-xl px-3 py-2 active:scale-95 transition";

const Sheet = ({ onClose, children }) => (
  <div className="fixed inset-0 z-40 bg-ink/50 backdrop-blur-sm flex items-end a-fade" onClick={onClose}>
    <div className="bg-white w-full max-w-lg mx-auto rounded-t-3xl max-h-[92vh] overflow-y-auto a-up" onClick={(e) => e.stopPropagation()}>
      <div className="w-10 h-1 bg-gray-300 rounded-full mx-auto mt-2.5" />
      {children}
    </div>
  </div>
);

function Detail({ id, shop, onClose, add, toast }) {
  const [p, setP] = useState(null);
  useEffect(() => { api.get(`/products/${id}/`).then(setP); }, [id]);
  const msg = p ? `Hello ${shop.name}, I want to inquire about:\n${p.name}${p.brand ? " (" + p.brand + ")" : ""}\nPrice: ${rs(p.price)} / ${p.unit}` : "";
  const out = p && p.stock_quantity === 0;
  return (
    <Sheet onClose={onClose}>
      {!p ? (
        <div className="p-5 space-y-3"><div className="skeleton aspect-square rounded-2xl" /><div className="skeleton h-5 w-2/3 rounded" /><div className="skeleton h-5 w-1/3 rounded" /></div>
      ) : (
        <>
          <div className="relative mt-2">
            <div className="flex overflow-x-auto snap-x snap-mandatory no-scrollbar">
              {p.images.length
                ? p.images.map((i) => <img key={i.id} src={i.url} className="snap-center w-full shrink-0 aspect-square object-cover" />)
                : <Thumb className="w-full aspect-square shrink-0 text-6xl" />}
            </div>
            <button onClick={onClose} className="absolute top-2 right-3 w-9 h-9 rounded-full bg-white/90 shadow text-xl leading-none active:scale-90 transition">×</button>
          </div>
          <div className="p-4 space-y-4">
            <div>
              <p className="text-xs font-bold text-brand uppercase tracking-wide">{p.category}</p>
              <h2 className="text-xl font-extrabold leading-tight mt-0.5">{p.name}</h2>
              {p.brand && <p className="text-sm text-gray-500">by {p.brand}</p>}
            </div>
            <div className="flex items-end justify-between bg-gray-50 rounded-2xl p-3.5">
              <div>
                <p className="text-xs text-gray-500">Price</p>
                <p className="text-2xl font-extrabold text-brand">{rs(p.price)}<span className="text-sm font-medium text-gray-500"> / {p.unit}</span></p>
              </div>
              <div className="text-right space-y-1">
                <Badge s={p.stock_status} n={p.stock_quantity} />
                {!out && <p className="text-xs text-gray-500">{p.stock_quantity} {p.unit} available</p>}
              </div>
            </div>
            {p.materials_used && (
              <div className="rounded-2xl border p-3.5"><h3 className="text-xs font-bold text-gray-400 uppercase tracking-wide mb-1">Materials used</h3><p className="text-sm text-gray-700">{p.materials_used}</p></div>
            )}
            {Object.keys(p.specifications || {}).length > 0 && (
              <div className="rounded-2xl border overflow-hidden">
                <h3 className="text-xs font-bold text-gray-400 uppercase tracking-wide px-3.5 pt-3">Specifications</h3>
                <table className="w-full text-sm mt-1"><tbody>
                  {Object.entries(p.specifications).map(([k, v], i) => (
                    <tr key={k} className={i % 2 ? "bg-gray-50" : ""}><td className="py-2 px-3.5 text-gray-500">{k}</td><td className="py-2 px-3.5 text-right font-semibold">{String(v)}</td></tr>
                  ))}
                </tbody></table>
              </div>
            )}
          </div>
          <div className={`sticky bottom-0 bg-white/95 backdrop-blur border-t p-3 grid gap-2 ${out ? "" : "grid-cols-2"}`}>
            {!out && <button onClick={() => { add(p); toast("Added to estimate"); onClose(); }} className="border-2 border-brand text-brand font-bold rounded-xl py-3 active:scale-95 transition">+ Estimate</button>}
            <a href={`https://wa.me/${shop.whatsapp}?text=${encodeURIComponent(msg)}`} target="_blank" rel="noreferrer"
               className="text-center bg-[#25D366] text-white font-bold rounded-xl py-3 active:scale-95 transition">WhatsApp</a>
          </div>
        </>
      )}
    </Sheet>
  );
}

function Estimate({ est, setEst, shop, onClose }) {
  const total = est.reduce((s, x) => s + x.price * x.qty, 0);
  const setQty = (id, d) => setEst((l) => l.map((x) => (x.id === id ? { ...x, qty: Math.max(1, Math.min(x.stock, x.qty + d)) } : x)));
  const msg = `Hello ${shop.name}, please confirm this estimate:\n` +
    est.map((x, i) => `${i + 1}. ${x.name}${x.brand ? " (" + x.brand + ")" : ""} - ${x.qty} ${x.unit} x ${rs(x.price)} = ${rs(x.price * x.qty)}`).join("\n") +
    `\n\nApprox. Total: ${rs(total)}`;
  return (
    <Sheet onClose={onClose}>
      <div className="p-4 space-y-3">
        <div className="flex justify-between items-center">
          <h2 className="font-extrabold text-xl">My Estimate</h2>
          <button onClick={onClose} className="w-9 h-9 rounded-full bg-gray-100 text-xl leading-none">×</button>
        </div>
        {est.length === 0 && <p className="text-center text-gray-400 py-10">No items added yet</p>}
        {est.map((x) => (
          <div key={x.id} className="flex items-center gap-2.5 bg-gray-50 rounded-2xl p-3">
            <div className="flex-1 min-w-0">
              <p className="text-sm font-bold leading-tight">{x.name}</p>
              <p className="text-xs text-gray-500 mt-0.5">{rs(x.price)} / {x.unit}</p>
              <p className="font-extrabold text-brand text-sm mt-1">{rs(x.price * x.qty)}</p>
            </div>
            <div className="flex items-center bg-white rounded-xl border">
              <button onClick={() => setQty(x.id, -1)} className="w-9 h-9 text-lg active:bg-gray-100 rounded-l-xl">−</button>
              <span className="w-8 text-center font-bold text-sm">{x.qty}</span>
              <button onClick={() => setQty(x.id, 1)} disabled={x.qty >= x.stock} className="w-9 h-9 text-lg disabled:opacity-30 active:bg-gray-100 rounded-r-xl">+</button>
            </div>
            <button onClick={() => setEst((l) => l.filter((y) => y.id !== x.id))} className="text-gray-300 text-lg px-1">🗑</button>
          </div>
        ))}
        {est.length > 0 && (
          <>
            <div className="flex justify-between items-center border-t pt-3">
              <span className="font-semibold text-gray-600">Approx. total</span>
              <span className="text-2xl font-extrabold text-brand">{rs(total)}</span>
            </div>
            <p className="text-xs text-gray-400">Approximate estimate. Final price and availability are confirmed by the shop.</p>
            <a href={`https://wa.me/${shop.whatsapp}?text=${encodeURIComponent(msg)}`} target="_blank" rel="noreferrer"
               className="block text-center bg-[#25D366] text-white font-bold rounded-xl py-3.5 active:scale-95 transition">Send Estimate on WhatsApp</a>
            <button onClick={() => setEst([])} className="w-full text-sm text-gray-400 py-1">Clear all</button>
          </>
        )}
      </div>
    </Sheet>
  );
}

function QR({ shop, onClose }) {
  const url = import.meta.env.VITE_PUBLIC_URL || window.location.origin;
  const [img, setImg] = useState("");
  const [ok, setOk] = useState(false);
  useEffect(() => { QRCode.toDataURL(url, { width: 700, margin: 2 }).then(setImg); }, [url]);
  return (
    <div className="fixed inset-0 z-50 bg-ink/60 backdrop-blur-sm flex items-center justify-center p-4 a-fade" onClick={onClose}>
      <div className="bg-white rounded-3xl p-5 w-full max-w-sm text-center space-y-3 a-pop" onClick={(e) => e.stopPropagation()}>
        <img src="/logo.png" className="h-10 mx-auto object-contain" />
        <p className="text-sm font-bold">Scan to open our catalog</p>
        {img && <img src={img} className="w-60 h-60 mx-auto rounded-2xl border p-2" />}
        <p className="text-xs text-gray-400 break-all">{url}</p>
        <div className="grid grid-cols-3 gap-2 text-xs font-bold">
          <a href={img} download="jyoti-electricals-qr.png" className="border rounded-xl py-2.5 active:scale-95 transition">Download</a>
          <button onClick={() => { navigator.clipboard?.writeText(url); setOk(true); }} className="border rounded-xl py-2.5 active:scale-95 transition">{ok ? "Copied ✓" : "Copy link"}</button>
          <a href={`https://wa.me/?text=${encodeURIComponent(`${shop.name} catalog: ${url}`)}`} target="_blank" rel="noreferrer" className="border rounded-xl py-2.5 active:scale-95 transition">Share</a>
        </div>
        <button onClick={onClose} className="text-sm text-gray-400">Close</button>
      </div>
    </div>
  );
}

export default function App() {
  const [view, setView] = useState("catalog");
  const [shop, setShop] = useState({});
  const [cats, setCats] = useState([]);
  const [cat, setCat] = useState("");
  const [q, setQ] = useState("");
  const [items, setItems] = useState([]);
  const [next, setNext] = useState(null);
  const [loading, setLoading] = useState(true);
  const [sel, setSel] = useState(null);
  const [est, setEst] = useState(loadEst);
  const [showEst, setShowEst] = useState(false);
  const [showQR, setShowQR] = useState(false);
  const [msg, setMsg] = useState("");

  const toast = (t) => { setMsg(t); setTimeout(() => setMsg(""), 1600); };
  useEffect(() => { try { localStorage.setItem("estimate", JSON.stringify(est)); } catch {} }, [est]);
  useEffect(() => { api.get("/shop/").then(setShop); }, []);
  useEffect(() => { if (view === "catalog") api.get("/categories/").then(setCats); }, [view]);
  useEffect(() => {
    if (view !== "catalog") return;
    setLoading(true);
    const t = setTimeout(() => {
      api.get(`/products/?search=${encodeURIComponent(q)}&category=${cat}`)
        .then((d) => { setItems(d.results); setNext(d.next); })
        .finally(() => setLoading(false));
    }, 300);
    return () => clearTimeout(t);
  }, [q, cat, view]);

  const add = (p) => setEst((l) => {
    const cap = p.stock_quantity;
    if (l.some((x) => x.id === p.id)) return l.map((x) => (x.id === p.id ? { ...x, stock: cap, qty: Math.min(cap, x.qty + 1) } : x));
    return [...l, { id: p.id, name: p.name, brand: p.brand, price: +p.price, unit: p.unit, stock: cap, qty: 1 }];
  });
  const dec = (id) => setEst((l) => l.flatMap((x) => (x.id === id ? (x.qty <= 1 ? [] : [{ ...x, qty: x.qty - 1 }]) : [x])));
  const total = est.reduce((s, x) => s + x.price * x.qty, 0);
  const inEst = (id) => est.find((x) => x.id === id);

  if (view === "owner") return <Owner cats={cats} onExit={() => setView("catalog")} />;

  return (
    <div className="max-w-2xl mx-auto min-h-screen bg-[#f6f4f1] font-sans">
      <header className="sticky top-0 z-30 bg-white/90 backdrop-blur-md border-b">
        <div className="flex items-center justify-between px-4 pt-3">
          <img src="/logo.png" alt="Jyoti Electricals" className="h-9 object-contain" />
          <div className="flex gap-2">
            <button onClick={() => setShowQR(true)} className={hbtn}><QrIcon />QR Code</button>
            <button onClick={() => setView("owner")} className={hbtn}><LockIcon />Owner Login</button>
          </div>
        </div>
        <div className="px-4 pt-3 relative">
          <span className="absolute left-7 top-1/2 mt-1 -translate-y-1/2 text-gray-400 text-sm">🔍</span>
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search wires, switches, brands…"
                 className="w-full bg-gray-100 focus:bg-white focus:ring-2 ring-brand/30 transition rounded-2xl pl-10 pr-4 py-3 text-sm outline-none" />
        </div>
        <div className="flex gap-2 overflow-x-auto no-scrollbar px-4 py-3">
          {[{ slug: "", name: "All" }, ...cats].map((c) => (
            <button key={c.slug} onClick={() => setCat(c.slug)}
              className={`whitespace-nowrap text-[13px] font-semibold px-3.5 py-2 rounded-full transition active:scale-95 ${cat === c.slug ? "bg-brand text-white shadow-md shadow-brand/30" : "bg-white border text-gray-700"}`}>
              {c.slug ? icon(c.name) + " " : ""}{c.name}
            </button>
          ))}
        </div>
      </header>

      {!q && !cat && (
        <section className="mx-4 mt-4 rounded-3xl bg-gradient-to-br from-brand to-[#8f0606] text-white p-5 a-pop relative overflow-hidden">
          <div className="absolute -right-6 -top-6 w-32 h-32 rounded-full bg-white/10" />
          <p className="text-xs font-semibold opacity-80">Welcome to {shop.name || "Jyoti Electricals"}</p>
          <h1 className="text-xl font-extrabold leading-snug mt-1">Check live stock & prices<br />before you visit</h1>
          <div className="flex gap-2 mt-3 flex-wrap">
            {["Live stock", "Latest prices", "Order on WhatsApp"].map((t) => (
              <span key={t} className="text-[11px] font-semibold bg-white/20 rounded-full px-2.5 py-1">✓ {t}</span>
            ))}
          </div>
        </section>
      )}

      <main className={`p-4 ${est.length ? "pb-28" : ""}`}>
        {loading ? (
          <div className="grid grid-cols-2 gap-3">
            {[...Array(6)].map((_, i) => (
              <div key={i} className="bg-white rounded-2xl p-2.5 space-y-2"><div className="skeleton aspect-square rounded-xl" /><div className="skeleton h-3 rounded w-4/5" /><div className="skeleton h-3 rounded w-1/2" /></div>
            ))}
          </div>
        ) : items.length === 0 ? (
          <div className="text-center py-16 space-y-2"><p className="text-4xl">🔎</p><p className="font-semibold">No products found</p>
            <button onClick={() => { setQ(""); setCat(""); }} className="text-sm text-brand font-semibold">Clear filters</button></div>
        ) : (
          <div className="grid grid-cols-2 gap-3">
            {items.map((p, i) => {
              const e = inEst(p.id), out = p.stock_quantity === 0;
              return (
                <div key={p.id} role="button" onClick={() => setSel(p.id)} style={{ animationDelay: `${(i % 8) * 40}ms` }}
                     className="group bg-white rounded-2xl shadow-sm hover:shadow-lg transition-all duration-300 overflow-hidden cursor-pointer active:scale-[.98] a-pop flex flex-col">
                  <div className="aspect-square overflow-hidden bg-gray-50">
                    <Thumb src={p.thumbnail} className={`w-full h-full group-hover:scale-105 transition-transform duration-500 ${out ? "grayscale opacity-60" : ""}`} />
                  </div>
                  <div className="p-3 flex-1 flex flex-col gap-1">
                    <p className="text-[13px] font-bold leading-tight line-clamp-2 min-h-[2.1rem]">{p.name}</p>
                    <p className="text-[11px] text-gray-400 font-medium">{p.brand || "\u00A0"}</p>
                    <p className="text-lg font-extrabold text-brand leading-none mt-1">{rs(p.price)}<span className="text-[11px] font-medium text-gray-400"> / {p.unit}</span></p>
                    <div className="mt-1"><Badge s={p.stock_status} n={p.stock_quantity} /></div>
                    {!out && (
                      <div className="mt-auto pt-2" onClick={(ev) => ev.stopPropagation()}>
                        {e ? (
                          <div className="flex items-center justify-between bg-brand/10 rounded-xl">
                            <button onClick={() => dec(p.id)} className="w-10 h-9 text-brand text-lg font-bold">−</button>
                            <span className="font-bold text-sm text-brand">{e.qty}</span>
                            <button onClick={() => add(p)} disabled={e.qty >= p.stock_quantity} className="w-10 h-9 text-brand text-lg font-bold disabled:opacity-30">+</button>
                          </div>
                        ) : (
                          <button onClick={() => add(p)} className="w-full text-xs font-bold border-2 border-brand/20 text-brand rounded-xl py-2 active:scale-95 hover:bg-brand/5 transition">+ Estimate</button>
                        )}
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
        {next && (
          <button onClick={() => api.get(next).then((d) => { setItems((x) => [...x, ...d.results]); setNext(d.next); })}
                  className="block mx-auto mt-5 bg-white border rounded-full px-7 py-2.5 text-sm font-bold shadow-sm active:scale-95 transition">Load more</button>
        )}
      </main>

      <footer className="bg-ink text-white text-center px-6 py-8 space-y-2">
        <img src="/logo.png" className="h-9 mx-auto object-contain rounded" />
        <p className="text-xs opacity-70">{shop.address}</p>
        {shop.whatsapp && <a href={`https://wa.me/${shop.whatsapp}`} target="_blank" rel="noreferrer" className="inline-block text-xs font-bold bg-[#25D366] rounded-full px-5 py-2 mt-1">Chat on WhatsApp</a>}
      </footer>

      {est.length > 0 && (
        <button onClick={() => setShowEst(true)} className="fixed bottom-4 inset-x-4 max-w-md mx-auto z-30 bg-ink text-white rounded-2xl py-3.5 px-4 flex items-center justify-between font-bold shadow-2xl shadow-ink/40 a-pop active:scale-[.98] transition">
          <span className="flex items-center gap-2.5"><span className="bg-brand rounded-full min-w-6 h-6 px-1.5 text-xs flex items-center justify-center">{est.length}</span>View Estimate</span>
          <span>{rs(total)} ›</span>
        </button>
      )}
      {msg && <div className="fixed top-20 inset-x-0 flex justify-center z-50 pointer-events-none"><div className="bg-ink text-white text-sm font-semibold rounded-full px-4 py-2 shadow-lg a-pop">✓ {msg}</div></div>}
      {sel && <Detail id={sel} shop={shop} add={add} toast={toast} onClose={() => setSel(null)} />}
      {showEst && <Estimate est={est} setEst={setEst} shop={shop} onClose={() => setShowEst(false)} />}
      {showQR && <QR shop={shop} onClose={() => setShowQR(false)} />}
    </div>
  );
}
