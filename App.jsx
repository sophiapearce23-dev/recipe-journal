import { useState, useRef, useEffect, useCallback } from "react";

// ── CONFIG ── replace VITE_ANTHROPIC_KEY at deploy time via Netlify env var
const SUPABASE_URL = "https://uhztnqgjfaotenoayubp.supabase.co";
const SUPABASE_ANON = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InVoenRucWdqZmFvdGVub2F5dWJwIiwicm9sZSI6ImFub24iLCJpYXQiOjE3ODIzMzEyNjIsImV4cCI6MjA5NzkwNzI2Mn0.3VTJqn7fmyZJu55dKwJgLyuMtN2qvJG9_L7dYdOJx6M";
const ANTHROPIC_KEY = typeof import.meta !== "undefined" && import.meta.env?.VITE_ANTHROPIC_KEY
  ? import.meta.env.VITE_ANTHROPIC_KEY
  : window.__ANTHROPIC_KEY__ || "";

const PASS = "kitchen";
const CATS = ["Breakfast","Lunch","Dinner","Dessert","Snack","Soup","Salad","Baking","Drink","Other"];
const BLANK = {name:"",author:"",category:"Dinner",desc:"",prep:"",cook:"",servings:"",ingredients:"",steps:"",notes:"",tags:""};

// ── SUPABASE HELPERS ──────────────────────────────────────────
const SB = {
  headers: {
    "Content-Type": "application/json",
    "apikey": SUPABASE_ANON,
    "Authorization": `Bearer ${SUPABASE_ANON}`,
    "Prefer": "return=representation"
  },
  async getAll() {
    const r = await fetch(`${SUPABASE_URL}/rest/v1/recipes?select=*&order=created_at.desc`, { headers: this.headers });
    if (!r.ok) throw new Error("fetch failed");
    return r.json();
  },
  async insert(recipe) {
    const r = await fetch(`${SUPABASE_URL}/rest/v1/recipes`, {
      method: "POST", headers: this.headers,
      body: JSON.stringify(toRow(recipe))
    });
    if (!r.ok) throw new Error("insert failed");
    const rows = await r.json();
    return fromRow(rows[0]);
  },
  async update(id, recipe) {
    const r = await fetch(`${SUPABASE_URL}/rest/v1/recipes?id=eq.${id}`, {
      method: "PATCH", headers: this.headers,
      body: JSON.stringify(toRow(recipe))
    });
    if (!r.ok) throw new Error("update failed");
    const rows = await r.json();
    return fromRow(rows[0]);
  },
  async delete(id) {
    const r = await fetch(`${SUPABASE_URL}/rest/v1/recipes?id=eq.${id}`, {
      method: "DELETE", headers: { ...this.headers, Prefer: "" }
    });
    if (!r.ok) throw new Error("delete failed");
  }
};

function toRow(r) {
  return {
    name: r.name, author: r.author||null, category: r.category||"Dinner",
    description: r.desc||null, prep: r.prep||null, cook: r.cook||null,
    servings: r.servings||null, notes: r.notes||null, favorite: r.fav||false,
    ingredients: r.ingredients||[], steps: r.steps||[], tags: r.tags||[]
  };
}
function fromRow(r) {
  return {
    id: r.id, name: r.name, author: r.author||"", category: r.category||"Dinner",
    desc: r.description||"", prep: r.prep||"", cook: r.cook||"", servings: r.servings||"",
    notes: r.notes||"", fav: r.favorite||false,
    ingredients: r.ingredients||[], steps: r.steps||[], tags: r.tags||[]
  };
}

// ── STYLES ────────────────────────────────────────────────────
const css = `
@import url('https://fonts.googleapis.com/css2?family=Cormorant+Garant:ital,wght@0,300;0,400;0,500;0,600;1,300;1,400;1,500&family=Inter:wght@300;400;500;600&display=swap');
*,*::before,*::after{box-sizing:border-box;margin:0;padding:0}
:root{
  --forest:#1A2E1A;--forest-mid:#243824;--forest-light:#2F4A2F;
  --gold:#C9922A;--gold-light:#E0B060;
  --white:#FAFAF8;--slate:#F2F2EF;--slate-mid:#E8E8E4;
  --border:#E0E0DB;--text:#1C1C1A;--muted:#6B7280;--muted-light:#9CA3AF;--red:#B94040;
}
body{font-family:'Inter',sans-serif;background:var(--white);color:var(--text)}
.rj{display:flex;height:100vh;overflow:hidden;font-family:'Inter',sans-serif}

.lock{position:fixed;inset:0;z-index:1000;background:var(--forest);display:flex;align-items:center;justify-content:center;transition:opacity .5s,visibility .5s}
.lock.gone{opacity:0;visibility:hidden;pointer-events:none}
.lock-panel{width:100%;max-width:360px;padding:0 24px;display:flex;flex-direction:column;align-items:center}
.lock-logo{font-family:'Cormorant Garant',serif;font-size:2rem;font-weight:300;letter-spacing:3px;color:var(--white);text-align:center;margin-bottom:6px}
.lock-sub{font-size:.68rem;letter-spacing:2.5px;text-transform:uppercase;color:rgba(255,255,255,.3);margin-bottom:44px}
.lock-rule{width:36px;height:1px;background:rgba(255,255,255,.15);margin-bottom:44px}
.lock-lbl{font-size:.68rem;letter-spacing:2px;text-transform:uppercase;color:rgba(255,255,255,.35);margin-bottom:10px;align-self:flex-start}
.lock-inp{width:100%;background:transparent;border:none;border-bottom:1px solid rgba(255,255,255,.2);padding:10px 0;font-family:'Inter',sans-serif;font-size:1rem;color:var(--white);outline:none;letter-spacing:4px;transition:border-color .2s;margin-bottom:6px}
.lock-inp:focus{border-bottom-color:rgba(255,255,255,.55)}
.lock-inp::placeholder{letter-spacing:1px;color:rgba(255,255,255,.18);font-size:.82rem}
.lock-err{font-size:.76rem;color:#E07070;height:18px;margin-bottom:24px;align-self:flex-start}
.lock-btn{width:100%;padding:13px;background:transparent;border:1px solid rgba(255,255,255,.22);font-family:'Inter',sans-serif;font-size:.75rem;font-weight:500;letter-spacing:2.5px;text-transform:uppercase;color:rgba(255,255,255,.75);cursor:pointer;transition:all .2s}
.lock-btn:hover{background:rgba(255,255,255,.08);border-color:rgba(255,255,255,.45);color:white}
.lock-hint{margin-top:18px;font-size:.68rem;color:rgba(255,255,255,.18)}

.sb{width:232px;flex-shrink:0;background:var(--forest);display:flex;flex-direction:column;overflow-y:auto}
.sb-logo{padding:26px 22px 18px;border-bottom:1px solid rgba(255,255,255,.07)}
.sb-name{font-family:'Cormorant Garant',serif;font-size:1.2rem;font-weight:400;letter-spacing:1.5px;color:var(--white)}
.sb-sub{font-size:.62rem;letter-spacing:2px;text-transform:uppercase;color:rgba(255,255,255,.28);margin-top:3px}
.sb-sec{padding:18px 22px 6px;font-size:.6rem;letter-spacing:2.5px;text-transform:uppercase;color:rgba(255,255,255,.22)}
.sb-nav{display:flex;align-items:center;gap:9px;padding:8px 22px;cursor:pointer;font-size:.8rem;color:rgba(255,255,255,.5);border-left:2px solid transparent;transition:all .14s;user-select:none}
.sb-nav:hover{color:rgba(255,255,255,.82);background:rgba(255,255,255,.04)}
.sb-nav.on{color:var(--white);border-left-color:var(--gold);background:rgba(255,255,255,.06)}
.sb-ct{margin-left:auto;font-size:.65rem;color:rgba(255,255,255,.22);background:rgba(255,255,255,.08);padding:2px 7px;border-radius:10px}
.sb-div{height:1px;background:rgba(255,255,255,.07);margin:8px 22px}
.sb-bot{margin-top:auto;padding:14px 22px 22px;border-top:1px solid rgba(255,255,255,.07)}
.sb-lock{display:flex;align-items:center;gap:7px;font-size:.74rem;color:rgba(255,255,255,.28);cursor:pointer;transition:color .15s;background:none;border:none;font-family:'Inter',sans-serif}
.sb-lock:hover{color:rgba(255,255,255,.55)}

.main{flex:1;overflow-y:auto;display:flex;flex-direction:column;background:var(--white)}
.topbar{padding:18px 32px;display:flex;align-items:center;justify-content:space-between;gap:14px;border-bottom:1px solid var(--border);position:sticky;top:0;z-index:50;background:var(--white);flex-wrap:wrap}
.topbar-l{display:flex;align-items:center;gap:10px;flex:1;min-width:0}
.pg-title{font-family:'Cormorant Garant',serif;font-size:1.45rem;font-weight:500;letter-spacing:.4px;white-space:nowrap}
.chip{font-size:.68rem;letter-spacing:.8px;color:var(--muted);border:1px solid var(--border);padding:3px 9px;border-radius:2px;white-space:nowrap}
.searchbar{position:relative;flex:1;max-width:300px;min-width:140px}
.searchbar input{width:100%;padding:8px 10px 8px 30px;border:1px solid var(--border);border-radius:3px;background:var(--slate);font-family:'Inter',sans-serif;font-size:.8rem;color:var(--text);outline:none;transition:border-color .15s,background .15s}
.searchbar input:focus{border-color:var(--forest-light);background:white}
.searchbar input::placeholder{color:var(--muted-light)}
.search-ic{position:absolute;left:9px;top:50%;transform:translateY(-50%);font-size:.8rem;color:var(--muted-light);pointer-events:none}
.topbar-r{display:flex;gap:7px;align-items:center}

.btn{font-family:'Inter',sans-serif;font-size:.76rem;font-weight:500;letter-spacing:.3px;border:none;cursor:pointer;transition:all .14s;display:inline-flex;align-items:center;gap:5px;padding:8px 14px;border-radius:3px}
.btn-forest{background:var(--forest);color:white}.btn-forest:hover{background:var(--forest-mid)}
.btn-gold{background:var(--gold);color:white}.btn-gold:hover{background:var(--gold-light)}
.btn-outline{background:transparent;color:var(--text);border:1px solid var(--border)}.btn-outline:hover{background:var(--slate)}
.btn-ghost{background:transparent;color:var(--muted);border:none;padding:8px 10px}.btn-ghost:hover{color:var(--text);background:var(--slate)}
.btn-sm{padding:6px 11px;font-size:.72rem}
.btn-danger{background:transparent;color:var(--red);border:none}.btn-danger:hover{background:rgba(185,64,64,.08)}
.btn:disabled{opacity:.4;cursor:not-allowed}

.filters{padding:10px 32px;border-bottom:1px solid var(--border);display:flex;gap:5px;flex-wrap:wrap;background:var(--white)}
.fchip{padding:4px 12px;border-radius:2px;border:1px solid var(--border);font-size:.72rem;font-weight:500;color:var(--muted);background:transparent;cursor:pointer;font-family:'Inter',sans-serif;transition:all .12s}
.fchip:hover{border-color:#aaa;color:var(--text)}
.fchip.on{background:var(--forest);color:white;border-color:var(--forest)}

.area{padding:28px 32px;flex:1}
.grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(255px,1fr));gap:1px;background:var(--border);border:1px solid var(--border)}
.card{background:var(--white);padding:24px 22px;cursor:pointer;transition:background .13s;display:flex;flex-direction:column}
.card:hover{background:var(--slate)}
.card-top{display:flex;align-items:center;justify-content:space-between;margin-bottom:10px}
.card-cat{font-size:.62rem;letter-spacing:2px;text-transform:uppercase;color:var(--muted-light)}
.fav{background:none;border:none;cursor:pointer;font-size:.85rem;line-height:1;transition:transform .15s;padding:0}
.fav:hover{transform:scale(1.25)}
.card-title{font-family:'Cormorant Garant',serif;font-size:1.2rem;font-weight:500;line-height:1.3;color:var(--text);margin-bottom:6px}
.card-author{font-size:.73rem;color:var(--muted);font-style:italic;margin-bottom:10px}
.card-desc{font-size:.78rem;color:var(--muted);line-height:1.6;flex:1;margin-bottom:16px;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden;min-height:36px}
.card-stats{display:flex;gap:14px;padding-top:12px;border-top:1px solid var(--border)}
.cstat{font-size:.7rem;color:var(--muted-light)}
.cstat strong{color:var(--muted);font-weight:500}
.ctags{display:flex;gap:4px;flex-wrap:wrap;margin-top:8px}
.ctag{font-size:.62rem;padding:2px 7px;background:var(--slate);color:var(--muted);border-radius:2px}

.empty{padding:72px 32px;text-align:center}
.empty-icon{font-size:2.2rem;opacity:.25;margin-bottom:14px}
.empty-h{font-family:'Cormorant Garant',serif;font-size:1.5rem;font-weight:400;color:var(--muted);margin-bottom:6px}
.empty-sub{font-size:.8rem;color:var(--muted-light);line-height:1.6}

.loading-full{display:flex;flex-direction:column;align-items:center;justify-content:center;flex:1;gap:14px;color:var(--muted)}
.spinner{width:28px;height:28px;border:2px solid var(--slate-mid);border-top-color:var(--forest);border-radius:50%;animation:spin .85s linear infinite}
@keyframes spin{to{transform:rotate(360deg)}}

.overlay{display:none;position:fixed;inset:0;background:rgba(10,18,10,.6);backdrop-filter:blur(4px);z-index:200;align-items:center;justify-content:center;padding:16px}
.overlay.open{display:flex}
.modal{background:var(--white);width:100%;max-width:620px;max-height:92vh;overflow-y:auto;border-radius:2px;box-shadow:0 24px 80px rgba(0,0,0,.3);animation:mIn .2s ease}
.modal-wide{max-width:680px}
@keyframes mIn{from{opacity:0;transform:translateY(10px)}to{opacity:1;transform:none}}
.mh{padding:26px 28px 0;display:flex;align-items:flex-start;justify-content:space-between}
.mh-title{font-family:'Cormorant Garant',serif;font-size:1.45rem;font-weight:500}
.mh-sub{font-size:.73rem;color:var(--muted);margin-top:3px}
.mclose{background:none;border:none;cursor:pointer;font-size:1.05rem;color:var(--muted);padding:4px;line-height:1;transition:color .14s;flex-shrink:0;margin-top:3px}
.mclose:hover{color:var(--text)}
.mb{padding:20px 28px}
.mf{padding:0 28px 26px;display:flex;justify-content:flex-end;gap:8px;align-items:center}

.fgrid{display:grid;grid-template-columns:1fr 1fr;gap:14px}
.field{display:flex;flex-direction:column;gap:5px;margin-bottom:14px}
.field:last-child{margin-bottom:0}
.field label{font-size:.66rem;font-weight:600;letter-spacing:1.5px;text-transform:uppercase;color:var(--forest-mid)}
.field input,.field select,.field textarea{font-family:'Inter',sans-serif;font-size:.83rem;padding:8px 10px;border:1px solid var(--border);border-radius:3px;color:var(--text);background:white;outline:none;transition:border-color .15s;resize:vertical}
.field input:focus,.field select:focus,.field textarea:focus{border-color:var(--forest-light)}
.field textarea{min-height:90px}
.hint{font-size:.68rem;color:var(--muted-light)}
.ferr{font-size:.74rem;color:var(--red);margin-top:4px}

.d-hero{padding:32px 32px 24px;background:var(--forest);color:white;position:relative}
.d-eye{font-size:.62rem;letter-spacing:3px;text-transform:uppercase;color:rgba(255,255,255,.38);margin-bottom:10px}
.d-title{font-family:'Cormorant Garant',serif;font-size:1.9rem;font-weight:400;line-height:1.2;margin-bottom:7px}
.d-author{font-size:.78rem;color:rgba(255,255,255,.45);font-style:italic}
.d-stats{display:flex;margin-top:22px;border-top:1px solid rgba(255,255,255,.1);padding-top:18px}
.ds{flex:1;padding-right:20px;border-right:1px solid rgba(255,255,255,.08);margin-right:20px}
.ds:last-child{border:none;margin:0;padding:0}
.ds-val{font-family:'Cormorant Garant',serif;font-size:1.35rem;color:var(--gold-light)}
.ds-lbl{font-size:.6rem;letter-spacing:2px;text-transform:uppercase;color:rgba(255,255,255,.3);margin-top:2px}
.d-body{padding:26px 32px 28px}
.sec{font-size:.62rem;letter-spacing:2.5px;text-transform:uppercase;color:var(--muted-light);border-bottom:1px solid var(--border);padding-bottom:7px;margin-bottom:14px}
.ings{list-style:none;margin-bottom:26px}
.ings li{display:flex;align-items:baseline;gap:10px;padding:7px 0;border-bottom:1px solid var(--slate);font-size:.83rem;color:var(--muted);line-height:1.5}
.ings li::before{content:'';width:4px;height:4px;border-radius:50%;background:var(--gold);flex-shrink:0;margin-top:5px}
.steps{list-style:none;margin-bottom:26px}
.steps li{display:flex;gap:16px;margin-bottom:16px;font-size:.83rem;color:var(--muted);line-height:1.65}
.step-n{font-family:'Cormorant Garant',serif;font-size:1.05rem;font-weight:600;color:var(--gold);flex-shrink:0;width:18px;padding-top:2px}
.notes-box{background:var(--slate);border-left:2px solid var(--gold);padding:13px 16px;font-size:.8rem;color:var(--muted);line-height:1.65;border-radius:0 3px 3px 0;margin-bottom:22px}
.d-actions{display:flex;gap:7px;padding-top:18px;border-top:1px solid var(--border)}

.imp-tabs{display:flex;border:1px solid var(--border);border-radius:3px;overflow:hidden;margin-bottom:18px}
.imp-tab{flex:1;padding:10px;text-align:center;font-size:.74rem;font-weight:600;color:var(--muted);background:var(--slate);border:none;cursor:pointer;font-family:'Inter',sans-serif;transition:all .14s;border-right:1px solid var(--border)}
.imp-tab:last-child{border-right:none}
.imp-tab.on{background:var(--forest);color:white}
.imp-tab:hover:not(.on){background:var(--slate-mid)}
.imp-input{width:100%;padding:12px 14px;border:1px solid var(--border);border-radius:3px;font-family:'Inter',sans-serif;font-size:.88rem;color:var(--text);outline:none;transition:border-color .15s}
.imp-input:focus{border-color:var(--forest-light)}
.imp-input::placeholder{color:var(--muted-light)}
.imp-bar{height:3px;background:var(--slate-mid);border-radius:2px;overflow:hidden;margin:14px 0 6px}
.imp-bar-inner{height:100%;background:var(--gold);border-radius:2px;animation:loadBar 1.8s ease-in-out infinite}
@keyframes loadBar{0%{width:0%;margin-left:0}50%{width:60%;margin-left:20%}100%{width:0%;margin-left:100%}}
.imp-msg{font-size:.78rem;color:var(--muted);font-style:italic;text-align:center}
.imp-hint{font-size:.75rem;color:var(--muted-light);line-height:1.6;margin-top:12px}
.imp-err{font-size:.76rem;color:var(--red);margin-top:8px}
.no-key-banner{background:rgba(185,64,64,.07);border:1px solid rgba(185,64,64,.2);border-radius:3px;padding:14px 16px;font-size:.8rem;color:var(--red);line-height:1.6;margin-bottom:16px}
.no-key-banner strong{font-weight:600}

.toast{position:fixed;bottom:24px;right:24px;background:var(--forest);color:white;padding:10px 18px;border-radius:3px;font-size:.78rem;z-index:999;transform:translateY(16px);opacity:0;transition:all .22s ease;pointer-events:none;box-shadow:0 4px 20px rgba(0,0,0,.25);font-family:'Inter',sans-serif}
.toast.on{transform:none;opacity:1}

@media(max-width:700px){
  .sb{display:none}
  .topbar,.filters,.area{padding-left:16px;padding-right:16px}
  .d-hero,.d-body,.mb,.mf,.mh{padding-left:18px;padding-right:18px}
  .fgrid{grid-template-columns:1fr}
  .topbar{flex-wrap:wrap;gap:10px}
  .topbar-r{width:100%;justify-content:flex-end}
}
`;

// ── SMALL COMPONENTS ──────────────────────────────────────────
function Field({label,hint,children}){
  return <div className="field"><label>{label}</label>{children}{hint&&<span className="hint">{hint}</span>}</div>;
}
function Modal({open,onClose,children,wide}){
  return(
    <div className={`overlay${open?" open":""}`} onClick={e=>e.target===e.currentTarget&&onClose()}>
      <div className={`modal${wide?" modal-wide":""}`}>{children}</div>
    </div>
  );
}
function Spinner(){return <div className="spinner"/>;}

// ── MAIN ──────────────────────────────────────────────────────
export default function App(){
  const [authed,setAuthed]=useState(()=>sessionStorage.getItem("rj_auth")==="1");
  const [passVal,setPassVal]=useState("");
  const [passErr,setPassErr]=useState("");

  const [recipes,setRecipes]=useState([]);
  const [loading,setLoading]=useState(false);
  const [dbErr,setDbErr]=useState("");

  const [filter,setFilter]=useState("All");
  const [activeNav,setActiveNav]=useState("All");
  const [search,setSearch]=useState("");

  const [addOpen,setAddOpen]=useState(false);
  const [detailId,setDetailId]=useState(null);
  const [importOpen,setImportOpen]=useState(false);
  const [editId,setEditId]=useState(null);
  const [form,setForm]=useState(BLANK);
  const [formErr,setFormErr]=useState("");
  const [saving,setSaving]=useState(false);

  const [impTab,setImpTab]=useState("search");
  const [impVal,setImpVal]=useState("");
  const [importing,setImporting]=useState(false);
  const [impErr,setImpErr]=useState("");

  const [toastMsg,setToastMsg]=useState("");
  const [toastOn,setToastOn]=useState(false);
  const toastRef=useRef(null);

  function toast(msg){
    setToastMsg(msg);setToastOn(true);
    clearTimeout(toastRef.current);
    toastRef.current=setTimeout(()=>setToastOn(false),3200);
  }

  // ── DB LOAD
  const fetchRecipes=useCallback(async()=>{
    setLoading(true);setDbErr("");
    try{
      const rows=await SB.getAll();
      setRecipes(rows.map(fromRow));
    }catch(e){
      setDbErr("Couldn't connect to the database. Check your internet connection.");
    }
    setLoading(false);
  },[]);

  useEffect(()=>{ if(authed) fetchRecipes(); },[authed,fetchRecipes]);

  // ── AUTH
  function unlock(){
    if(passVal!==PASS){setPassErr("Incorrect passphrase. Try again.");setPassVal("");return;}
    sessionStorage.setItem("rj_auth","1");setAuthed(true);
  }
  function lockApp(){sessionStorage.removeItem("rj_auth");setAuthed(false);setPassVal("");setPassErr("");setRecipes([]);}

  // ── FILTER
  const catCounts=CATS.reduce((a,c)=>({...a,[c]:recipes.filter(r=>r.category===c).length}),{});
  const favCount=recipes.filter(r=>r.fav).length;
  function navSet(f){setActiveNav(f);setFilter(f);}

  const displayed=recipes.filter(r=>{
    if(filter==="Favorites")return r.fav;
    if(CATS.includes(filter))return r.category===filter;
    return true;
  }).filter(r=>{
    if(!search)return true;
    const q=search.toLowerCase();
    return r.name.toLowerCase().includes(q)||(r.author||"").toLowerCase().includes(q)||
      (r.desc||"").toLowerCase().includes(q)||(r.tags||[]).some(t=>t.toLowerCase().includes(q));
  });

  // ── ADD / EDIT
  function openAdd(){setEditId(null);setForm(BLANK);setFormErr("");setAddOpen(true);}
  function openEdit(id){
    const r=recipes.find(x=>x.id===id);if(!r)return;
    setEditId(id);setFormErr("");
    setForm({
      name:r.name||"",author:r.author||"",category:r.category||"Dinner",
      desc:r.desc||"",prep:r.prep||"",cook:r.cook||"",servings:r.servings||"",
      ingredients:(r.ingredients||[]).join("\n"),steps:(r.steps||[]).join("\n"),
      notes:r.notes||"",tags:(r.tags||[]).join(", ")
    });
    setAddOpen(true);setDetailId(null);
  }

  async function saveRecipe(){
    if(!form.name.trim()){setFormErr("Recipe name is required.");return;}
    setSaving(true);setFormErr("");
    const data={
      name:form.name.trim(),author:form.author.trim(),category:form.category,
      desc:form.desc.trim(),prep:form.prep.trim(),cook:form.cook.trim(),servings:form.servings.trim(),
      ingredients:form.ingredients.split("\n").map(s=>s.trim()).filter(Boolean),
      steps:form.steps.split("\n").map(s=>s.trim()).filter(Boolean),
      notes:form.notes.trim(),tags:form.tags.split(",").map(s=>s.trim()).filter(Boolean),
    };
    try{
      if(editId!==null){
        const updated=await SB.update(editId,data);
        setRecipes(rs=>rs.map(r=>r.id===editId?updated:r));
        toast("Recipe updated");
      }else{
        const created=await SB.insert(data);
        setRecipes(rs=>[created,...rs]);
        toast("Recipe saved");
      }
      setAddOpen(false);
    }catch(e){
      setFormErr("Couldn't save — check your connection and try again.");
    }
    setSaving(false);
  }

  async function deleteRecipe(id){
    if(!confirm("Delete this recipe permanently?"))return;
    try{
      await SB.delete(id);
      setRecipes(rs=>rs.filter(r=>r.id!==id));
      setDetailId(null);toast("Recipe deleted");
    }catch{toast("Couldn't delete — try again.");}
  }

  async function toggleFav(id){
    const r=recipes.find(x=>x.id===id);if(!r)return;
    const newFav=!r.fav;
    try{
      await SB.update(id,{...r,fav:newFav});
      setRecipes(rs=>rs.map(x=>x.id===id?{...x,fav:newFav}:x));
      toast(newFav?"Added to favorites":"Removed from favorites");
    }catch{toast("Couldn't update — try again.");}
  }

  // ── AI IMPORT
  async function runImport(){
    const val=impVal.trim();
    if(!val){setImpErr("Please enter a recipe name or URL.");return;}
    if(!ANTHROPIC_KEY){setImpErr("No API key configured. See setup instructions.");return;}
    setImporting(true);setImpErr("");
    const isUrl=val.startsWith("http");
    const userMsg=isUrl
      ?`Extract the complete recipe from this URL and return it as JSON: ${val}`
      :`Return the complete recipe for "${val}" as JSON.`;
    const sys=`You are a culinary expert. Return ONLY a raw JSON object — no markdown, no backticks, no explanation:
{"name":"","author":"","category":"one of Breakfast/Lunch/Dinner/Dessert/Snack/Soup/Salad/Baking/Drink/Other","desc":"one sentence","prep":"e.g. 20 mins","cook":"e.g. 1 hr","servings":"e.g. 4","ingredients":["..."],"steps":["..."],"notes":"tips","tags":["..."]}`;
    try{
      const res=await fetch("https://api.anthropic.com/v1/messages",{
        method:"POST",
        headers:{
          "Content-Type":"application/json",
          "x-api-key":ANTHROPIC_KEY,
          "anthropic-version":"2023-06-01",
          "anthropic-dangerous-direct-browser-access":"true"
        },
        body:JSON.stringify({
          model:"claude-sonnet-4-6",max_tokens:1500,system:sys,
          messages:[{role:"user",content:userMsg}],
          ...(isUrl?{tools:[{type:"web_search_20250305",name:"web_search"}]}:{})
        })
      });
      const data=await res.json();
      if(!res.ok)throw new Error(data.error?.message||"API error");
      const txt=(data.content||[]).filter(b=>b.type==="text").map(b=>b.text).join("").trim();
      const cleaned=txt.replace(/^```json\s*/i,"").replace(/^```\s*/i,"").replace(/```\s*$/,"").trim();
      const r=JSON.parse(cleaned);
      if(!r.name)throw new Error("missing name");
      const created=await SB.insert({...r,fav:false});
      setRecipes(rs=>[created,...rs]);
      setImportOpen(false);setImpVal("");
      toast(`"${created.name}" added to your journal`);
    }catch(e){
      console.error(e);
      setImpErr("Couldn't import that recipe. Try a different name or URL.");
    }
    setImporting(false);
  }

  const dr=recipes.find(r=>r.id===detailId);
  const pageTitle=filter==="All"?"All Recipes":filter==="Favorites"?"Favorites":filter;
  const hasKey=!!ANTHROPIC_KEY;

  return(
    <>
      <style>{css}</style>

      {/* LOCK */}
      <div className={`lock${authed?" gone":""}`}>
        <div className="lock-panel">
          <div className="lock-logo">The Recipe Journal</div>
          <div className="lock-sub">Private Collection</div>
          <div className="lock-rule"/>
          <div className="lock-lbl">Passphrase</div>
          <input className="lock-inp" type="password" placeholder="Enter your passphrase"
            value={passVal} onChange={e=>{setPassVal(e.target.value);setPassErr("");}}
            onKeyDown={e=>e.key==="Enter"&&unlock()}/>
          <div className="lock-err">{passErr}</div>
          <button className="lock-btn" onClick={unlock}>Unlock Journal</button>
          <div className="lock-hint">Default passphrase is "kitchen"</div>
        </div>
      </div>

      {authed&&(
        <div className="rj">
          {/* SIDEBAR */}
          <nav className="sb">
            <div className="sb-logo">
              <div className="sb-name">The Recipe Journal</div>
              <div className="sb-sub">Private Collection</div>
            </div>
            <div className="sb-sec">Library</div>
            <div className={`sb-nav${activeNav==="All"?" on":""}`} onClick={()=>navSet("All")}><span>◈</span>All Recipes<span className="sb-ct">{recipes.length}</span></div>
            <div className={`sb-nav${activeNav==="Favorites"?" on":""}`} onClick={()=>navSet("Favorites")}><span>♡</span>Favorites<span className="sb-ct">{favCount}</span></div>
            <div className="sb-div"/>
            <div className="sb-sec">Category</div>
            {CATS.filter(c=>catCounts[c]>0).map(c=>(
              <div key={c} className={`sb-nav${activeNav===c?" on":""}`} onClick={()=>navSet(c)}>
                <span style={{opacity:.4}}>·</span>{c}<span className="sb-ct">{catCounts[c]}</span>
              </div>
            ))}
            <div className="sb-bot"><button className="sb-lock" onClick={lockApp}>⊙ Lock journal</button></div>
          </nav>

          {/* CONTENT */}
          <div className="main">
            <div className="topbar">
              <div className="topbar-l">
                <span className="pg-title">{pageTitle}</span>
                <span className="chip">{displayed.length} recipe{displayed.length!==1?"s":""}</span>
              </div>
              <div className="searchbar">
                <span className="search-ic">⌕</span>
                <input placeholder="Search recipes, authors, tags…" value={search} onChange={e=>setSearch(e.target.value)}/>
              </div>
              <div className="topbar-r">
                <button className="btn btn-outline" onClick={()=>{setImpVal("");setImpErr("");setImportOpen(true);}}>✦ Import Recipe</button>
                <button className="btn btn-forest" onClick={openAdd}>+ New Recipe</button>
              </div>
            </div>

            <div className="filters">
              {["All",...CATS].map(c=>(
                <button key={c} className={`fchip${filter===c?" on":""}`} onClick={()=>{setFilter(c);setActiveNav(c);}}>{c}</button>
              ))}
            </div>

            <div className="area">
              {loading?(
                <div className="loading-full"><Spinner/><span style={{fontSize:".8rem",color:"var(--muted)"}}>Loading your recipes…</span></div>
              ):dbErr?(
                <div className="empty"><div className="empty-icon">⚠</div><div className="empty-h">Connection error</div><div className="empty-sub">{dbErr}</div></div>
              ):displayed.length===0?(
                <div className="empty">
                  <div className="empty-icon">◈</div>
                  <div className="empty-h">{recipes.length?"No results found":"Your journal is empty"}</div>
                  <div className="empty-sub">{recipes.length?"Try adjusting your search or filter.":"Add your first recipe or import one from a chef."}</div>
                </div>
              ):(
                <div className="grid">
                  {displayed.map(r=>(
                    <div key={r.id} className="card" onClick={()=>setDetailId(r.id)}>
                      <div className="card-top">
                        <span className="card-cat">{r.category}</span>
                        <button className="fav" style={{color:r.fav?"var(--gold)":"var(--slate-mid)"}}
                          onClick={e=>{e.stopPropagation();toggleFav(r.id);}}>{r.fav?"♥":"♡"}</button>
                      </div>
                      <div className="card-title">{r.name}</div>
                      {r.author&&<div className="card-author">by {r.author}</div>}
                      <div className="card-desc">{r.desc||" "}</div>
                      <div className="card-stats">
                        {r.prep&&<span className="cstat"><strong>{r.prep}</strong> prep</span>}
                        {r.cook&&<span className="cstat"><strong>{r.cook}</strong> cook</span>}
                        {r.servings&&<span className="cstat">serves <strong>{r.servings}</strong></span>}
                      </div>
                      {(r.tags||[]).length>0&&<div className="ctags">{r.tags.slice(0,3).map(t=><span key={t} className="ctag">{t}</span>)}</div>}
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* ADD / EDIT MODAL */}
      <Modal open={addOpen} onClose={()=>!saving&&setAddOpen(false)}>
        <div className="mh">
          <div><div className="mh-title">{editId?"Edit Recipe":"New Recipe"}</div><div className="mh-sub">Only the name is required.</div></div>
          {!saving&&<button className="mclose" onClick={()=>setAddOpen(false)}>✕</button>}
        </div>
        <div className="mb">
          <div className="fgrid">
            <div style={{gridColumn:"1/-1"}}>
              <Field label="Recipe Name *"><input value={form.name} onChange={e=>setForm(f=>({...f,name:e.target.value}))} placeholder="e.g. Slow-Roasted Lamb Shoulder"/></Field>
            </div>
            <Field label="Chef / Author"><input value={form.author} onChange={e=>setForm(f=>({...f,author:e.target.value}))} placeholder="e.g. Mom, Julia Child"/></Field>
            <Field label="Category">
              <select value={form.category} onChange={e=>setForm(f=>({...f,category:e.target.value}))}>
                {CATS.map(c=><option key={c}>{c}</option>)}
              </select>
            </Field>
            <Field label="Prep Time"><input value={form.prep} onChange={e=>setForm(f=>({...f,prep:e.target.value}))} placeholder="e.g. 20 mins"/></Field>
            <Field label="Cook Time"><input value={form.cook} onChange={e=>setForm(f=>({...f,cook:e.target.value}))} placeholder="e.g. 3 hours"/></Field>
            <div style={{gridColumn:"1/-1"}}>
              <Field label="Servings"><input value={form.servings} onChange={e=>setForm(f=>({...f,servings:e.target.value}))} placeholder="e.g. 6 people"/></Field>
              <Field label="Description"><input value={form.desc} onChange={e=>setForm(f=>({...f,desc:e.target.value}))} placeholder="One line about this dish"/></Field>
              <Field label="Ingredients" hint="One per line"><textarea value={form.ingredients} onChange={e=>setForm(f=>({...f,ingredients:e.target.value}))} placeholder={"2 cups flour\n1 cup sugar"}/></Field>
              <Field label="Instructions" hint="One step per line"><textarea value={form.steps} onChange={e=>setForm(f=>({...f,steps:e.target.value}))} placeholder={"Preheat oven to 375°F\nMix dry ingredients..."}/></Field>
              <Field label="Personal Notes"><textarea value={form.notes} onChange={e=>setForm(f=>({...f,notes:e.target.value}))} placeholder="Tips, substitutions, memories…" style={{minHeight:68}}/></Field>
              <Field label="Tags"><input value={form.tags} onChange={e=>setForm(f=>({...f,tags:e.target.value}))} placeholder="comfort food, quick, vegetarian"/></Field>
            </div>
          </div>
          {formErr&&<div className="ferr">{formErr}</div>}
        </div>
        <div className="mf">
          {!saving&&<button className="btn btn-outline" onClick={()=>setAddOpen(false)}>Cancel</button>}
          <button className="btn btn-forest" onClick={saveRecipe} disabled={saving}>
            {saving?<><Spinner/> Saving…</>:"Save Recipe"}
          </button>
        </div>
      </Modal>

      {/* DETAIL MODAL */}
      <Modal open={!!detailId} onClose={()=>setDetailId(null)} wide>
        {dr&&(
          <div style={{width:"100%"}}>
            <div className="d-hero">
              <button className="mclose" style={{position:"absolute",top:16,right:20,color:"rgba(255,255,255,.4)"}} onClick={()=>setDetailId(null)}>✕</button>
              <div className="d-eye">{dr.category}</div>
              <div className="d-title">{dr.name}</div>
              {dr.author&&<div className="d-author">by {dr.author}</div>}
              {(dr.prep||dr.cook||dr.servings)&&(
                <div className="d-stats">
                  {dr.prep&&<div className="ds"><div className="ds-val">{dr.prep}</div><div className="ds-lbl">Prep</div></div>}
                  {dr.cook&&<div className="ds"><div className="ds-val">{dr.cook}</div><div className="ds-lbl">Cook</div></div>}
                  {dr.servings&&<div className="ds"><div className="ds-val">{dr.servings}</div><div className="ds-lbl">Serves</div></div>}
                </div>
              )}
            </div>
            <div className="d-body">
              {dr.desc&&<p style={{fontSize:".85rem",color:"var(--muted)",lineHeight:1.65,marginBottom:22,fontStyle:"italic"}}>{dr.desc}</p>}
              {(dr.ingredients||[]).length>0&&<><div className="sec">Ingredients</div><ul className="ings">{dr.ingredients.map((i,x)=><li key={x}>{i}</li>)}</ul></>}
              {(dr.steps||[]).length>0&&<><div className="sec">Instructions</div><ol className="steps">{dr.steps.map((s,x)=><li key={x}><span className="step-n">{x+1}</span><span>{s}</span></li>)}</ol></>}
              {dr.notes&&<><div className="sec">Notes</div><div className="notes-box">{dr.notes}</div></>}
              <div className="d-actions">
                <button className="btn btn-outline btn-sm" onClick={()=>openEdit(dr.id)}>Edit</button>
                <button className="btn btn-ghost btn-sm" onClick={()=>toggleFav(dr.id)}>{dr.fav?"Remove from Favorites":"Add to Favorites"}</button>
                <button className="btn btn-danger btn-sm" style={{marginLeft:"auto"}} onClick={()=>deleteRecipe(dr.id)}>Delete</button>
              </div>
            </div>
          </div>
        )}
      </Modal>

      {/* IMPORT MODAL */}
      <Modal open={importOpen} onClose={()=>!importing&&setImportOpen(false)}>
        <div className="mh">
          <div><div className="mh-title">Import a Recipe</div><div className="mh-sub">Search by name or paste a link from any recipe website.</div></div>
          {!importing&&<button className="mclose" onClick={()=>setImportOpen(false)}>✕</button>}
        </div>
        <div className="mb">
          {!hasKey&&(
            <div className="no-key-banner">
              <strong>API key not configured.</strong> To enable automatic recipe import, add your Anthropic API key as <code>VITE_ANTHROPIC_KEY</code> in your Netlify environment variables.
            </div>
          )}
          <div className="imp-tabs">
            <button className={`imp-tab${impTab==="search"?" on":""}`} onClick={()=>{setImpTab("search");setImpVal("");setImpErr("");}}>🔍 Search by Name</button>
            <button className={`imp-tab${impTab==="url"?" on":""}`} onClick={()=>{setImpTab("url");setImpVal("");setImpErr("");}}>🔗 Paste a Link</button>
          </div>
          <input className="imp-input" type={impTab==="url"?"url":"text"}
            placeholder={impTab==="url"?"https://www.seriouseats.com/recipe...":"e.g. Julia Child's Beef Bourguignon"}
            value={impVal} onChange={e=>{setImpVal(e.target.value);setImpErr("");}}
            onKeyDown={e=>e.key==="Enter"&&!importing&&runImport()}
            disabled={importing||!hasKey}/>
          {importing&&(
            <div><div className="imp-bar"><div className="imp-bar-inner"/></div>
            <div className="imp-msg">{impTab==="url"?"Reading the page and building your recipe card…":"Looking up the recipe…"}</div></div>
          )}
          {impErr&&<div className="imp-err">{impErr}</div>}
          {!importing&&(
            <div className="imp-hint">
              {impTab==="search"
                ?<>Try <em>"Ina Garten roast chicken"</em>, <em>"Ottolenghi cauliflower"</em>, or any recipe name.</>
                :<>Works with AllRecipes, Serious Eats, NYT Cooking, Food52, and most recipe sites.</>}
            </div>
          )}
        </div>
        <div className="mf">
          {!importing&&<button className="btn btn-outline" onClick={()=>setImportOpen(false)}>Cancel</button>}
          <button className="btn btn-gold" onClick={runImport} disabled={importing||!impVal.trim()||!hasKey}>
            {importing?"Importing…":"Import Recipe"}
          </button>
        </div>
      </Modal>

      <div className={`toast${toastOn?" on":""}`}>{toastMsg}</div>
    </>
  );
}
