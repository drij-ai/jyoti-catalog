import { useEffect, useMemo, useState } from "react";
import { api, getToken } from "./api";
import { Badge, Thumb, rs } from "./ui";

const inp = "w-full bg-gray-50 border border-gray-200 focus:bg-white focus:ring-2 ring-brand/30 rounded-xl px-3.5 py-2.5 text-sm outline-none transition";
const Field = ({ label, children }) => (
  <label className="block space-y-1"><span className="text-xs font-bold text-gray-500">{label}</span>{children}</label>
);
const Card = ({ title, children }) => (
  <section className="bg-white rounded-2xl shadow-sm p-4 space-y-3">
    <h3 className="text-[11px] font-extrabold text-gray-400 uppercase tracking-wider">{title}</h3>{children}
  </section>
);
const parseSpecs = (t) => Object.fromEntries(
  t.split("\n").map((l) => l.split(/:(.+)/)).filter((a) => a[0].trim() && a[1]).map((a) => [a[0].trim(), a[1].trim()])
);
const specText = (o) => Object.entries(o || {}).map(([k, v]) => `${k}: ${v}`).join("\n");

function Login({ onDone, onExit }) {
  const [u, setU] = useState("");
  const [p, setP] = useState("");
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);
  const go = async () => {
    setErr(""); setBusy(true);
    try {
      const d = await api.post("/owner/login/", { username: u, password: p });
      localStorage.setItem("owner_token", d.token);
      onDone();
    } catch (e) {
      setErr(!e.status ? "Cannot reach server." : e.status === 400 ? "Wrong username or password."
        : e.status === 403 ? "This account is not allowed." : e.status === 429 ? "Too many tries. Wait a minute." : `Server error ${e.status}.`);
    } finally { setBusy(false); }
  };
  return (
    <div className="min-h-screen bg-gradient-to-b from-brand to-[#8f0606] flex flex-col font-sans">
      <button onClick={onExit} className="text-white/90 text-sm font-semibold p-5 text-left">← Back to catalog</button>
      <div className="flex-1 flex items-center justify-center p-5 pb-16">
        <div className="bg-white w-full max-w-sm rounded-3xl shadow-2xl p-6 space-y-4 a-pop">
          <img src="/logo.png" className="h-12 object-contain" />
          <div><h1 className="font-extrabold text-xl">Owner Login</h1><p className="text-sm text-gray-500">Manage products, stock and prices</p></div>
          <Field label="Username"><input className={inp} value={u} onChange={(e) => setU(e.target.value)} autoCapitalize="none" /></Field>
          <Field label="Password"><input className={inp} type="password" value={p} onChange={(e) => setP(e.target.value)} onKeyDown={(e) => e.key === "Enter" && go()} /></Field>
          {err && <p className="text-sm text-red-600 bg-red-50 rounded-xl px-3 py-2">{err}</p>}
          <button disabled={busy} onClick={go} className="w-full bg-brand text-white font-bold rounded-xl py-3 active:scale-95 transition disabled:opacity-60">{busy ? "Signing in…" : "Login"}</button>
        </div>
      </div>
    </div>
  );
}

function Form({ cats, init, onClose, onSaved }) {
  const [f, setF] = useState(init.id ? { ...init, specText: specText(init.specifications) } : {
    category: cats[0]?.id, name: "", brand: "", sku: "", price: "", unit: "piece",
    stock_quantity: 0, low_stock_threshold: 5, materials_used: "", is_active: true, specText: "",
  });
  const [files, setFiles] = useState([]);
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);
  const previews = useMemo(() => files.map((x) => URL.createObjectURL(x)), [files]);
  const set = (k) => (e) => setF({ ...f, [k]: e.target.type === "checkbox" ? e.target.checked : e.target.value });

  const save = async () => {
    setErr(""); setBusy(true);
    const body = {
      category: +f.category, name: f.name, brand: f.brand, sku: f.sku, price: f.price, unit: f.unit,
      stock_quantity: +f.stock_quantity, low_stock_threshold: +f.low_stock_threshold,
      materials_used: f.materials_used, is_active: f.is_active, specifications: parseSpecs(f.specText),
    };
    try {
      const saved = f.id ? await api.patch(`/owner/products/${f.id}/`, body, true) : await api.post("/owner/products/", body, true);
      try {
        for (let i = 0; i < files.length; i++) {
          const fd = new FormData(); fd.append("image", files[i]); fd.append("primary", i === 0 ? "1" : "0");
          await api.upload(`/owner/products/${saved.id}/image/`, fd);
        }
      } catch { alert("Product saved, but photo upload failed. Check Cloudinary setup, then Edit the product to add the photo."); }
      onSaved();
    } catch (e) {
      setErr(JSON.stringify(e.data || "Could not save"));
    } finally { setBusy(false); }
  };

  return (
    <div className="fixed inset-0 z-40 bg-[#f6f4f1] overflow-y-auto a-fade font-sans">
      <div className="sticky top-0 z-10 bg-white/90 backdrop-blur-md border-b px-4 py-3 flex justify-between items-center">
        <h2 className="font-extrabold text-lg">{f.id ? "Edit Product" : "Add Product"}</h2>
        <button onClick={onClose} className="w-9 h-9 rounded-full bg-gray-100 text-xl leading-none">×</button>
      </div>
      <div className="max-w-lg mx-auto p-4 space-y-3 pb-28">
        <Card title="Basic info">
          <Field label="Category"><select className={inp} value={f.category} onChange={set("category")}>{cats.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</select></Field>
          <Field label="Product name"><input className={inp} value={f.name} onChange={set("name")} /></Field>
          <div className="grid grid-cols-2 gap-3">
            <Field label="Brand"><input className={inp} value={f.brand} onChange={set("brand")} /></Field>
            <Field label="Item code (unique)"><input className={inp} value={f.sku} onChange={set("sku")} /></Field>
          </div>
        </Card>
        <Card title="Price & stock">
          <div className="grid grid-cols-2 gap-3">
            <Field label="Price (₹)"><input className={inp} inputMode="decimal" value={f.price} onChange={set("price")} /></Field>
            <Field label="Unit"><input className={inp} value={f.unit} onChange={set("unit")} /></Field>
            <Field label="Stock"><input className={inp} inputMode="numeric" value={f.stock_quantity} onChange={set("stock_quantity")} /></Field>
            <Field label="Low stock below"><input className={inp} inputMode="numeric" value={f.low_stock_threshold} onChange={set("low_stock_threshold")} /></Field>
          </div>
        </Card>
        <Card title="Details (optional)">
          <Field label="Materials used"><textarea className={inp} rows={2} value={f.materials_used} onChange={set("materials_used")} /></Field>
          <Field label="Specifications (one per line, Key: Value)">
            <textarea className={inp} rows={4} placeholder={"Size: 1.5 sq mm\nWarranty: 5 Years"} value={f.specText} onChange={set("specText")} />
          </Field>
        </Card>
        <Card title="Photos">
          <label className="flex flex-col items-center justify-center border-2 border-dashed border-gray-200 rounded-2xl py-6 text-sm text-gray-500 cursor-pointer active:bg-gray-50">
            <span className="text-2xl">📷</span><span className="font-semibold mt-1">Tap to add photos</span><span className="text-xs">First photo becomes the main photo</span>
            <input type="file" accept="image/*" multiple className="hidden" onChange={(e) => setFiles([...e.target.files])} />
          </label>
          {previews.length > 0 && <div className="flex gap-2 overflow-x-auto no-scrollbar">{previews.map((s, i) => <img key={i} src={s} className="w-16 h-16 rounded-xl object-cover shrink-0" />)}</div>}
        </Card>
        <label className="bg-white rounded-2xl shadow-sm p-4 flex items-center justify-between text-sm font-semibold">
          Visible on catalog
          <input type="checkbox" checked={f.is_active} onChange={set("is_active")} className="w-5 h-5 accent-[#dc0a0a]" />
        </label>
        {err && <p className="text-xs text-red-600 bg-red-50 rounded-xl p-3 break-words">{err}</p>}
      </div>
      <div className="fixed bottom-0 inset-x-0 bg-white/95 backdrop-blur border-t p-3">
        <button disabled={busy} onClick={save} className="block w-full max-w-lg mx-auto bg-brand text-white font-bold rounded-xl py-3.5 active:scale-95 transition disabled:opacity-50">
          {busy ? "Saving…" : f.id ? "Save changes" : "Add product"}
        </button>
      </div>
    </div>
  );
}

function Manager({ cats, onExit, onLogout }) {
  const [items, setItems] = useState([]);
  const [q, setQ] = useState("");
  const [flt, setFlt] = useState("all");
  const [edit, setEdit] = useState(null);

  const load = () =>
    api.get(`/owner/products/?search=${encodeURIComponent(q)}&page_size=100`, true)
      .then((d) => setItems(d.results))
      .catch((e) => { if (e.status === 401 || e.status === 403) onLogout(); });
  useEffect(() => { const t = setTimeout(load, 300); return () => clearTimeout(t); }, [q]);

  const patch = (p, body) =>
    api.patch(`/owner/products/${p.id}/`, body, true).then((u) => setItems((l) => l.map((x) => (x.id === u.id ? u : x))));
  const bulk = (p, sign) => {
    const n = parseInt(prompt(sign < 0 ? `How many "${p.name}" sold?` : `How many "${p.name}" received?`), 10);
    if (n > 0) patch(p, { stock_quantity: Math.max(0, p.stock_quantity + sign * n) });
  };
  const remove = (p) => {
    if (confirm(`Delete "${p.name}"? This cannot be undone.`)) api.del(`/owner/products/${p.id}/`).then(load);
  };

  const cnt = {
    all: items.length,
    low: items.filter((p) => p.stock_status === "low_stock").length,
    out: items.filter((p) => p.stock_status === "out_of_stock").length,
    hidden: items.filter((p) => !p.is_active).length,
  };
  const shown = items.filter((p) => flt === "all" || (flt === "low" && p.stock_status === "low_stock") || (flt === "out" && p.stock_status === "out_of_stock") || (flt === "hidden" && !p.is_active));
  const chips = [["all", "All"], ["low", "Low stock"], ["out", "Out of stock"], ["hidden", "Hidden"]];

  return (
    <div className="max-w-2xl mx-auto min-h-screen bg-[#f6f4f1] font-sans">
      <header className="sticky top-0 z-30 bg-white/90 backdrop-blur-md border-b px-4 pt-3 pb-3 space-y-3">
        <div className="flex items-center justify-between">
          <button onClick={onExit} className="text-sm font-semibold text-gray-600 active:scale-95 transition">← Catalog</button>
          <h1 className="font-extrabold">Stock Manager</h1>
          <button onClick={onLogout} className="text-xs font-bold border border-slate-200 bg-slate-50 rounded-xl px-3 py-1.5 active:scale-95 transition">Logout</button>
        </div>
        <div className="flex gap-2">
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="🔍 Search products…" className="flex-1 bg-gray-100 focus:bg-white focus:ring-2 ring-brand/30 transition rounded-2xl px-4 py-2.5 text-sm outline-none" />
          <button onClick={() => setEdit({})} className="bg-brand text-white font-bold rounded-2xl px-4 text-sm shadow-md shadow-brand/30 active:scale-95 transition">+ Add</button>
        </div>
        <div className="flex gap-2 overflow-x-auto no-scrollbar">
          {chips.map(([k, l]) => (
            <button key={k} onClick={() => setFlt(k)} className={`whitespace-nowrap text-[13px] font-semibold px-3.5 py-1.5 rounded-full transition active:scale-95 ${flt === k ? "bg-ink text-white" : "bg-white border text-gray-600"}`}>
              {l} <span className="opacity-60">{cnt[k]}</span>
            </button>
          ))}
        </div>
      </header>

      <ul className="p-3 space-y-3">
        {shown.map((p) => (
          <li key={p.id} className={`bg-white rounded-2xl shadow-sm p-3.5 a-pop ${p.is_active ? "" : "opacity-60"}`}>
            <div className="flex gap-3">
              <Thumb src={p.thumbnail} className="w-[68px] h-[68px] rounded-xl shrink-0" />
              <div className="min-w-0 flex-1">
                <p className="font-bold text-[15px] leading-tight">{p.name}</p>
                <p className="text-xs text-gray-500 mt-0.5">{p.brand || p.category_name} · <b className="text-brand">{rs(p.price)}</b></p>
                <div className="mt-1.5 flex gap-1.5 flex-wrap">
                  <Badge s={p.stock_status} n={p.stock_quantity} />
                  {!p.is_active && <span className="text-[11px] font-semibold bg-gray-100 text-gray-500 rounded-full px-2 py-0.5">Hidden</span>}
                </div>
              </div>
            </div>
            <div className="flex items-center gap-2 mt-3">
              <div className="flex items-center bg-gray-50 border rounded-xl">
                <button onClick={() => patch(p, { stock_quantity: Math.max(0, p.stock_quantity - 1) })} className="w-10 h-10 text-xl active:bg-gray-200 rounded-l-xl">−</button>
                <span className="w-11 text-center font-extrabold">{p.stock_quantity}</span>
                <button onClick={() => patch(p, { stock_quantity: p.stock_quantity + 1 })} className="w-10 h-10 text-xl active:bg-gray-200 rounded-r-xl">+</button>
              </div>
              <button onClick={() => bulk(p, -1)} className="flex-1 h-10 bg-brand text-white text-sm font-bold rounded-xl active:scale-95 transition">Sold</button>
              <button onClick={() => bulk(p, 1)} className="flex-1 h-10 bg-ink text-white text-sm font-bold rounded-xl active:scale-95 transition">+ Stock</button>
            </div>
            <div className="grid grid-cols-3 mt-3 pt-2.5 border-t text-xs font-semibold text-center divide-x">
              <button onClick={() => setEdit(p)} className="py-1.5 text-gray-600 active:bg-gray-50">✏️ Edit</button>
              <button onClick={() => patch(p, { is_active: !p.is_active })} className="py-1.5 text-gray-600 active:bg-gray-50">{p.is_active ? "🙈 Hide" : "👁 Show"}</button>
              <button onClick={() => remove(p)} className="py-1.5 text-red-500 active:bg-red-50">🗑 Delete</button>
            </div>
          </li>
        ))}
        {shown.length === 0 && <li className="text-center text-gray-400 py-16">No products</li>}
      </ul>
      {edit && <Form cats={cats} init={edit} onClose={() => setEdit(null)} onSaved={() => { setEdit(null); load(); }} />}
    </div>
  );
}

export default function Owner({ cats, onExit }) {
  const [authed, setAuthed] = useState(!!getToken());
  const logout = () => { api.post("/owner/logout/", null, true).catch(() => {}); localStorage.removeItem("owner_token"); setAuthed(false); };
  return authed
    ? <Manager cats={cats} onExit={onExit} onLogout={logout} />
    : <Login onDone={() => setAuthed(true)} onExit={onExit} />;
}
