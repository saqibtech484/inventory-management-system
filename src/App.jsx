import { useEffect, useMemo, useState } from "react";
import { LayoutDashboard, Package, ArrowLeftRight, Plus, Search, Boxes, AlertTriangle, Wallet, Trash2, Pencil, X, Menu, RefreshCw, LogOut, Users, LockKeyhole } from "lucide-react";

const API_BASE = (import.meta.env.VITE_API_URL || "").replace(/\/$/, "");
const money = value => new Intl.NumberFormat("en-PK", { style:"currency", currency:"PKR", maximumFractionDigits:0 }).format(value || 0);
async function api(path, options = {}) {
  const response = await fetch(`${API_BASE}/api${path}`, {
    credentials:"include", headers:{ "Content-Type":"application/json", ...(options.headers || {}) }, ...options
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(data.message || "Request failed");
  return data;
}
const blankProduct = { name:"", sku:"", category:"General", quantity:0, purchasePrice:0, salePrice:0, reorderLevel:5, supplier:"" };

export default function App() {
  const [user,setUser] = useState(null);
  const [setupRequired,setSetupRequired] = useState(false);
  const [authLoading,setAuthLoading] = useState(true);
  const [authMode,setAuthMode] = useState("login");
  const [authForm,setAuthForm] = useState({ name:"", email:"", password:"" });
  const [authError,setAuthError] = useState("");
  const [page,setPage] = useState("Dashboard");
  const [products,setProducts] = useState([]);
  const [movements,setMovements] = useState([]);
  const [staff,setStaff] = useState([]);
  const [stats,setStats] = useState({});
  const [search,setSearch] = useState("");
  const [category,setCategory] = useState("");
  const [showProduct,setShowProduct] = useState(false);
  const [editing,setEditing] = useState(null);
  const [form,setForm] = useState(blankProduct);
  const [showMovement,setShowMovement] = useState(false);
  const [movement,setMovement] = useState({ productId:"", type:"purchase", quantity:1, unitPrice:0, note:"" });
  const [showStaff,setShowStaff] = useState(false);
  const [staffForm,setStaffForm] = useState({ name:"", email:"", password:"" });
  const [loading,setLoading] = useState(false);
  const [error,setError] = useState("");
  const [notice,setNotice] = useState("");
  const [mobileMenu,setMobileMenu] = useState(false);

  useEffect(() => {
    (async () => {
      try {
        const status = await api("/auth/setup-status");
        setSetupRequired(status.setupRequired);
        try { const result = await api("/auth/me"); setUser(result.user); }
        catch { /* not logged in yet */ }
      } catch(e) { setAuthError(e.message); }
      finally { setAuthLoading(false); }
    })();
  }, []);

  const load = async () => {
    if (!user) return;
    setLoading(true); setError("");
    try {
      const [p,s,m] = await Promise.all([
        api(`/products?search=${encodeURIComponent(search)}&category=${encodeURIComponent(category)}`),
        api("/products/dashboard"), api("/movements")
      ]);
      setProducts(p); setStats(s); setMovements(m);
      if (user.role === "admin") setStaff(await api("/auth/staff"));
    } catch(e) { setError(e.message); if (e.message.toLowerCase().includes("log in") || e.message.toLowerCase().includes("session")) setUser(null); }
    finally { setLoading(false); }
  };
  useEffect(() => { if(user) load(); }, [user,search,category]);

  const flash = msg => { setNotice(msg); window.setTimeout(() => setNotice(""),3000); };
  const categories = useMemo(() => [...new Set(products.map(p=>p.category))].sort(),[products]);
  const lowProducts = products.filter(p=>p.quantity<=p.reorderLevel);

  const submitAuth = async e => {
    e.preventDefault(); setAuthError("");
    try {
      const path = setupRequired ? "/auth/setup-admin" : "/auth/login";
      const result = await api(path,{method:"POST",body:JSON.stringify(authForm)});
      setUser(result.user); setSetupRequired(false); setAuthForm({name:"",email:"",password:""});
    } catch(e) { setAuthError(e.message); }
  };
  const logout = async () => {
    try { await api("/auth/logout",{method:"POST"}); } catch {}
    setUser(null); setProducts([]); setMovements([]); setPage("Dashboard");
  };
  const saveProduct = async e => {
    e.preventDefault();
    try {
      const payload={...form,quantity:Number(form.quantity),purchasePrice:Number(form.purchasePrice),salePrice:Number(form.salePrice),reorderLevel:Number(form.reorderLevel)};
      if(editing) await api(`/products/${editing}`,{method:"PUT",body:JSON.stringify(payload)});
      else await api("/products",{method:"POST",body:JSON.stringify(payload)});
      setShowProduct(false); flash(editing?"Product updated.":"Product added."); await load();
    } catch(e) { setError(e.message); }
  };
  const deleteProduct = async id => {
    if(!window.confirm("Delete this product and its movement history?")) return;
    try { await api(`/products/${id}`,{method:"DELETE"}); flash("Product deleted."); await load(); }
    catch(e) { setError(e.message); }
  };
  const saveMovement = async e => {
    e.preventDefault();
    try {
      await api("/movements",{method:"POST",body:JSON.stringify({...movement,quantity:Number(movement.quantity),unitPrice:Number(movement.unitPrice)})});
      setShowMovement(false); setMovement({productId:"",type:"purchase",quantity:1,unitPrice:0,note:""}); flash("Stock movement saved."); await load();
    } catch(e) { setError(e.message); }
  };
  const createStaff = async e => {
    e.preventDefault();
    try {
      await api("/auth/staff",{method:"POST",body:JSON.stringify(staffForm)});
      setStaffForm({name:"",email:"",password:""}); setShowStaff(false); flash("Staff account created."); await load();
    } catch(e) { setError(e.message); }
  };
  const openEdit = p => { setEditing(p._id); setForm({name:p.name,sku:p.sku,category:p.category,quantity:p.quantity,purchasePrice:p.purchasePrice,salePrice:p.salePrice,reorderLevel:p.reorderLevel,supplier:p.supplier||""}); setShowProduct(true); };
  const openAdd = () => { setEditing(null); setForm(blankProduct); setShowProduct(true); };

  if(authLoading) return <div className="grid min-h-screen place-items-center text-slate-500">Loading StockFlow...</div>;
  if(!user) return <AuthScreen setupRequired={setupRequired} form={authForm} setForm={setAuthForm} onSubmit={submitAuth} error={authError}/>;

  const nav=[{name:"Dashboard",icon:LayoutDashboard},{name:"Products",icon:Package},{name:"Stock Movements",icon:ArrowLeftRight},...(user.role==="admin"?[{name:"Staff",icon:Users}]:[])];
  return <div className="min-h-screen bg-slate-50 text-slate-900">
    <aside className={`${mobileMenu?"translate-x-0":"-translate-x-full"} fixed inset-y-0 left-0 z-30 flex w-64 flex-col bg-slate-950 p-5 text-white transition-transform lg:translate-x-0`}>
      <div className="mb-10 flex items-center gap-3 px-2"><div className="rounded-xl bg-indigo-500 p-2"><Boxes size={22}/></div><div><div className="text-lg font-bold">StockFlow</div><div className="text-xs text-slate-400">Inventory manager</div></div><button className="ml-auto lg:hidden" onClick={()=>setMobileMenu(false)}><X/></button></div>
      <div className="mb-3 px-3 text-xs font-semibold uppercase tracking-widest text-slate-500">Workspace</div>
      <nav className="space-y-1">{nav.map(item=><button key={item.name} onClick={()=>{setPage(item.name);setMobileMenu(false);}} className={`flex w-full items-center gap-3 rounded-xl px-3 py-3 text-sm font-medium ${page===item.name?"bg-indigo-600 text-white":"text-slate-300 hover:bg-slate-800"}`}><item.icon size={18}/>{item.name}</button>)}</nav>
      <div className="mt-auto rounded-2xl border border-slate-800 bg-slate-900 p-4"><div className="text-sm font-semibold">{user.name}</div><div className="mb-3 text-xs capitalize text-slate-400">{user.role} account</div><button onClick={logout} className="flex items-center gap-2 text-sm text-slate-300 hover:text-white"><LogOut size={16}/> Logout</button></div>
    </aside>
    <div className="lg:pl-64">
      <header className="sticky top-0 z-20 flex h-20 items-center justify-between border-b border-slate-200 bg-white/90 px-5 backdrop-blur md:px-8">
        <div className="flex items-center gap-3"><button className="lg:hidden" onClick={()=>setMobileMenu(true)}><Menu/></button><div><p className="text-xs text-slate-500">Inventory / {page}</p><h1 className="text-xl font-bold">{page}</h1></div></div>
        <div className="flex gap-2"><button onClick={load} className="rounded-xl border border-slate-200 p-2.5 text-slate-600"><RefreshCw size={18}/></button><button onClick={()=>setShowMovement(true)} className="hidden items-center gap-2 rounded-xl border border-slate-200 px-3 py-2.5 text-sm font-semibold sm:flex"><ArrowLeftRight size={17}/> Stock movement</button><button onClick={openAdd} className="flex items-center gap-2 rounded-xl bg-indigo-600 px-3 py-2.5 text-sm font-semibold text-white"><Plus size={17}/> Add product</button></div>
      </header>
      <main className="p-5 md:p-8">
        {error&&<Alert message={error} close={()=>setError("")}/>}
        {notice&&<div className="mb-5 rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-700">{notice}</div>}
        {page==="Dashboard"&&<><div className="mb-7"><h2 className="text-2xl font-bold tracking-tight">Good overview, better decisions.</h2><p className="mt-1 text-sm text-slate-500">Your inventory at a glance.</p></div>
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4"><Stat icon={Package} label="Total products" value={stats.totalProducts??0}/><Stat icon={Boxes} label="Units in stock" value={stats.totalUnits??0}/><Stat icon={Wallet} label="Inventory value" value={money(stats.inventoryValue)}/><Stat icon={AlertTriangle} label="Low stock items" value={stats.lowStock??0}/></div>
          <div className="mt-7 grid gap-5 xl:grid-cols-5"><section className="rounded-2xl border border-slate-200 bg-white p-5 xl:col-span-3"><div className="mb-4 flex justify-between"><div><h3 className="font-bold">Recent products</h3><p className="text-xs text-slate-500">Latest inventory items</p></div><button onClick={()=>setPage("Products")} className="text-sm font-semibold text-indigo-600">View all</button></div><ProductTable products={products.slice(0,5)} onEdit={openEdit} onDelete={deleteProduct}/></section>
          <section className="rounded-2xl border border-slate-200 bg-white p-5 xl:col-span-2"><h3 className="font-bold">Low stock alerts</h3><p className="mb-4 text-xs text-slate-500">Items at or below reorder level</p>{lowProducts.length?lowProducts.slice(0,6).map(p=><div key={p._id} className="mb-2 flex justify-between rounded-xl bg-amber-50 p-3"><span className="text-sm font-semibold">{p.name}</span><b className="text-xs text-amber-700">{p.quantity} left</b></div>):<Empty>No low stock products.</Empty>}</section></div>
          <section className="mt-5 rounded-2xl border border-slate-200 bg-white p-5"><h3 className="font-bold">Recorded sales value</h3><div className="mt-2 text-3xl font-bold">{money(stats.salesValue)}</div></section>
        </>}
        {page==="Products"&&<section className="rounded-2xl border border-slate-200 bg-white p-5"><div className="mb-5 flex flex-wrap justify-between gap-3"><div><h2 className="text-lg font-bold">Product inventory</h2><p className="text-sm text-slate-500">Manage products and stock levels.</p></div><div className="flex flex-wrap gap-2"><div className="relative"><Search className="absolute left-3 top-3 text-slate-400" size={17}/><input value={search} onChange={e=>setSearch(e.target.value)} placeholder="Search name or SKU" className="field pl-9 sm:w-56"/></div><select value={category} onChange={e=>setCategory(e.target.value)} className="field sm:w-44"><option value="">All categories</option>{categories.map(c=><option key={c}>{c}</option>)}</select></div></div><ProductTable products={products} onEdit={openEdit} onDelete={deleteProduct}/></section>}
        {page==="Stock Movements"&&<section className="rounded-2xl border border-slate-200 bg-white p-5"><div className="mb-5 flex justify-between"><div><h2 className="text-lg font-bold">Stock history</h2><p className="text-sm text-slate-500">Purchases and sales.</p></div><button onClick={()=>setShowMovement(true)} className="rounded-xl bg-indigo-600 px-4 py-2 text-sm font-semibold text-white">Record movement</button></div><div className="overflow-x-auto"><table className="w-full min-w-[650px] text-left text-sm"><thead className="bg-slate-50 text-xs uppercase text-slate-500"><tr>{["Product","Type","Quantity","Unit price","Date","Note"].map(x=><th key={x} className="px-4 py-3">{x}</th>)}</tr></thead><tbody className="divide-y">{movements.map(m=><tr key={m._id}><td className="px-4 py-4 font-semibold">{m.product?.name||"Deleted product"}<div className="text-xs text-slate-400">{m.product?.sku}</div></td><td className="px-4 py-4 capitalize">{m.type}</td><td className="px-4 py-4">{m.quantity}</td><td className="px-4 py-4">{money(m.unitPrice)}</td><td className="px-4 py-4">{new Date(m.createdAt).toLocaleDateString()}</td><td className="px-4 py-4">{m.note||"—"}</td></tr>)}</tbody></table>{!movements.length&&<Empty>No movements recorded.</Empty>}</div></section>}
        {page==="Staff"&&user.role==="admin"&&<section className="rounded-2xl border border-slate-200 bg-white p-5"><div className="mb-5 flex items-center justify-between"><div><h2 className="text-lg font-bold">Staff accounts</h2><p className="text-sm text-slate-500">Only you as admin can create staff accounts.</p></div><button onClick={()=>setShowStaff(true)} className="rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white"><Plus className="mr-1 inline" size={16}/> Add staff</button></div><div className="overflow-x-auto"><table className="w-full text-left text-sm"><thead className="bg-slate-50 text-xs uppercase text-slate-500"><tr><th className="p-3">Name</th><th className="p-3">Email</th><th className="p-3">Role</th></tr></thead><tbody className="divide-y">{staff.map(s=><tr key={s._id}><td className="p-3 font-semibold">{s.name}</td><td className="p-3">{s.email}</td><td className="p-3 capitalize">{s.role}</td></tr>)}</tbody></table>{!staff.length&&<Empty>No staff accounts yet.</Empty>}</div></section>}
        {loading&&<p className="mt-4 text-center text-xs text-slate-400">Refreshing data...</p>}
        <p className="mt-8 text-center text-xs text-slate-400">StockFlow · React, Tailwind CSS, Express and MongoDB</p>
      </main>
    </div>
    {showProduct&&<Modal title={editing?"Edit product":"Add product"} close={()=>setShowProduct(false)}><form onSubmit={saveProduct} className="grid gap-4 sm:grid-cols-2">
      <Field label="Product name"><input required className="field" value={form.name} onChange={e=>setForm({...form,name:e.target.value})}/></Field><Field label="SKU / code"><input required className="field" value={form.sku} onChange={e=>setForm({...form,sku:e.target.value})}/></Field>
      <Field label="Category"><input required className="field" value={form.category} onChange={e=>setForm({...form,category:e.target.value})}/></Field><Field label="Supplier"><input className="field" value={form.supplier} onChange={e=>setForm({...form,supplier:e.target.value})}/></Field>
      {!editing&&<Field label="Opening quantity"><input type="number" min="0" required className="field" value={form.quantity} onChange={e=>setForm({...form,quantity:e.target.value})}/></Field>}
      <Field label="Purchase price (PKR)"><input type="number" min="0" required className="field" value={form.purchasePrice} onChange={e=>setForm({...form,purchasePrice:e.target.value})}/></Field><Field label="Sale price (PKR)"><input type="number" min="0" required className="field" value={form.salePrice} onChange={e=>setForm({...form,salePrice:e.target.value})}/></Field><Field label="Low stock alert"><input type="number" min="0" className="field" value={form.reorderLevel} onChange={e=>setForm({...form,reorderLevel:e.target.value})}/></Field>
      <div className="flex justify-end gap-2 pt-2 sm:col-span-2"><button type="button" onClick={()=>setShowProduct(false)} className="rounded-xl border px-4 py-2">Cancel</button><button className="rounded-xl bg-indigo-600 px-4 py-2 font-semibold text-white">Save product</button></div></form></Modal>}
    {showMovement&&<Modal title="Record stock movement" close={()=>setShowMovement(false)}><form onSubmit={saveMovement} className="grid gap-4">
      <Field label="Product"><select required className="field" value={movement.productId} onChange={e=>{const p=products.find(x=>x._id===e.target.value);setMovement({...movement,productId:e.target.value,unitPrice:movement.type==="sale"?(p?.salePrice||0):(p?.purchasePrice||0)});}}><option value="">Select product</option>{products.map(p=><option key={p._id} value={p._id}>{p.name} ({p.quantity} in stock)</option>)}</select></Field>
      <Field label="Type"><select className="field" value={movement.type} onChange={e=>{const type=e.target.value;const p=products.find(x=>x._id===movement.productId);setMovement({...movement,type,unitPrice:type==="sale"?(p?.salePrice||0):(p?.purchasePrice||0)});}}><option value="purchase">Purchase / Stock in</option><option value="sale">Sale / Stock out</option><option value="adjustment">Adjustment / Stock out</option></select></Field>
      <Field label="Quantity"><input type="number" min="1" step="1" required className="field" value={movement.quantity} onChange={e=>setMovement({...movement,quantity:e.target.value})}/></Field><Field label="Unit price (PKR)"><input type="number" min="0" className="field" value={movement.unitPrice} onChange={e=>setMovement({...movement,unitPrice:e.target.value})}/></Field><Field label="Note"><input className="field" value={movement.note} onChange={e=>setMovement({...movement,note:e.target.value})}/></Field>
      <div className="flex justify-end gap-2"><button type="button" onClick={()=>setShowMovement(false)} className="rounded-xl border px-4 py-2">Cancel</button><button className="rounded-xl bg-indigo-600 px-4 py-2 font-semibold text-white">Save movement</button></div></form></Modal>}
    {showStaff&&<Modal title="Create staff account" close={()=>setShowStaff(false)}><form onSubmit={createStaff} className="grid gap-4"><Field label="Full name"><input required className="field" value={staffForm.name} onChange={e=>setStaffForm({...staffForm,name:e.target.value})}/></Field><Field label="Email"><input type="email" required className="field" value={staffForm.email} onChange={e=>setStaffForm({...staffForm,email:e.target.value})}/></Field><Field label="Temporary password (min 8 characters)"><input type="password" minLength="8" required className="field" value={staffForm.password} onChange={e=>setStaffForm({...staffForm,password:e.target.value})}/></Field><button className="rounded-xl bg-indigo-600 px-4 py-2.5 font-semibold text-white">Create staff</button></form></Modal>}
  </div>;
}

function AuthScreen({setupRequired,form,setForm,onSubmit,error}) {
  return <div className="grid min-h-screen bg-slate-950 lg:grid-cols-2">
    <div className="hidden flex-col justify-between p-12 text-white lg:flex"><div className="flex items-center gap-3"><div className="rounded-xl bg-indigo-500 p-3"><Boxes/></div><span className="text-2xl font-bold">StockFlow</span></div><div className="max-w-lg"><p className="mb-4 text-sm font-semibold uppercase tracking-[.25em] text-indigo-300">Inventory made clear</p><h1 className="text-5xl font-bold leading-tight">Know your stock. Run your business with confidence.</h1><p className="mt-5 leading-7 text-slate-400">A simple workspace to manage products, stock movements and your team.</p></div><p className="text-xs text-slate-500">StockFlow Inventory Management</p></div>
    <div className="grid place-items-center bg-slate-50 p-6"><div className="w-full max-w-md rounded-3xl border border-slate-200 bg-white p-8 shadow-xl">
      <div className="mb-7 flex items-center gap-3 lg:hidden"><div className="rounded-xl bg-indigo-600 p-2 text-white"><Boxes/></div><b className="text-xl">StockFlow</b></div>
      <div className="mb-7"><div className="mb-3 inline-flex rounded-xl bg-indigo-50 p-3 text-indigo-600"><LockKeyhole/></div><h2 className="text-2xl font-bold">{setupRequired?"Create your Admin account":"Welcome back"}</h2><p className="mt-2 text-sm text-slate-500">{setupRequired?"This one-time setup creates the owner account.":"Log in to access your inventory dashboard."}</p></div>
      {error&&<div className="mb-4 rounded-xl bg-red-50 p-3 text-sm text-red-700">{error}</div>}
      <form onSubmit={onSubmit} className="space-y-4">{setupRequired&&<Field label="Full name"><input required className="field" value={form.name} onChange={e=>setForm({...form,name:e.target.value})} placeholder="Your name"/></Field>}
        <Field label="Email address"><input type="email" required className="field" value={form.email} onChange={e=>setForm({...form,email:e.target.value})} placeholder="you@example.com"/></Field>
        <Field label="Password"><input type="password" required minLength={setupRequired?8:1} className="field" value={form.password} onChange={e=>setForm({...form,password:e.target.value})} placeholder={setupRequired?"At least 8 characters":"Enter your password"}/></Field>
        <button className="w-full rounded-xl bg-indigo-600 py-3 font-semibold text-white hover:bg-indigo-700">{setupRequired?"Create Admin account":"Log in"}</button></form>
      {!setupRequired&&<p className="mt-5 text-center text-xs text-slate-500">Staff accounts are created by your administrator. Public signup is disabled.</p>}
      {setupRequired&&<p className="mt-5 text-center text-xs text-slate-500">After setup, only the Admin can create staff accounts.</p>}
    </div></div>
  </div>;
}
function Stat({icon:Icon,label,value}) { return <div className="rounded-2xl border border-slate-200 bg-white p-5"><div className="flex items-center justify-between"><span className="text-sm font-medium text-slate-500">{label}</span><span className="rounded-xl bg-indigo-50 p-2.5 text-indigo-600"><Icon size={19}/></span></div><div className="mt-4 text-2xl font-bold">{value}</div></div>; }
function ProductTable({products,onEdit,onDelete}) { return <div className="overflow-x-auto"><table className="w-full min-w-[680px] text-left text-sm"><thead className="bg-slate-50 text-xs uppercase text-slate-500"><tr>{["Product","SKU","Category","Qty","Purchase","Sale","Status",""].map(x=><th key={x} className="px-3 py-3">{x}</th>)}</tr></thead><tbody className="divide-y divide-slate-100">{products.map(p=><tr key={p._id}><td className="px-3 py-4 font-semibold">{p.name}<div className="text-xs font-normal text-slate-400">{p.supplier||"No supplier"}</div></td><td className="px-3 py-4">{p.sku}</td><td className="px-3 py-4">{p.category}</td><td className="px-3 py-4 font-semibold">{p.quantity}</td><td className="px-3 py-4">{money(p.purchasePrice)}</td><td className="px-3 py-4">{money(p.salePrice)}</td><td className="px-3 py-4"><span className={`rounded-full px-2 py-1 text-xs font-semibold ${p.quantity<=p.reorderLevel?"bg-amber-50 text-amber-700":"bg-emerald-50 text-emerald-700"}`}>{p.quantity<=p.reorderLevel?"Low stock":"In stock"}</span></td><td className="px-3 py-4"><div className="flex"><button onClick={()=>onEdit(p)} className="p-2 text-slate-500 hover:text-indigo-600"><Pencil size={16}/></button><button onClick={()=>onDelete(p._id)} className="p-2 text-slate-500 hover:text-red-600"><Trash2 size={16}/></button></div></td></tr>)}</tbody></table>{!products.length&&<Empty>No products found. Add your first product.</Empty>}</div>; }
function Field({label,children}) { return <label className="block text-sm font-medium text-slate-700">{label}<div className="mt-1.5">{children}</div></label>; }
function Modal({title,close,children}) { return <div className="fixed inset-0 z-50 grid place-items-center bg-slate-950/50 p-4"><div className="max-h-[90vh] w-full max-w-xl overflow-y-auto rounded-2xl bg-white p-6 shadow-2xl"><div className="mb-5 flex justify-between"><h2 className="text-lg font-bold">{title}</h2><button onClick={close}><X/></button></div>{children}</div></div>; }
function Empty({children}) { return <div className="py-12 text-center text-sm text-slate-400">{children}</div>; }
function Alert({message,close}) { return <div className="mb-5 flex justify-between rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-700"><span>{message}</span><button onClick={close}><X size={16}/></button></div>; }
