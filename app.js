/* ============================================================
   হিসাবখাতা প্রো v8 — Ultimate Edition
   PWA + Chart.js + A4 Invoice + Share + Auto-Backup + i18n
   ============================================================ */
import { initializeApp } from "https://www.gstatic.com/firebasejs/10.12.0/firebase-app.js";
import { getAuth, createUserWithEmailAndPassword, signInWithEmailAndPassword, signOut, sendPasswordResetEmail, onAuthStateChanged, updateProfile } from "https://www.gstatic.com/firebasejs/10.12.0/firebase-auth.js";
import { getDatabase, ref, set, get, onValue, update } from "https://www.gstatic.com/firebasejs/10.12.0/firebase-database.js";

const firebaseConfig = {
  apiKey: "AIzaSyBiBGWukd3PNjxK6-gv_4qiCHmwAfO3GzQ",
  authDomain: "hesab-khata.firebaseapp.com",
  databaseURL: "https://hesab-khata-default-rtdb.firebaseio.com",
  projectId: "hesab-khata",
  storageBucket: "hesab-khata.firebasestorage.app",
  messagingSenderId: "138943764760",
  appId: "1:138943764760:web:908c5abacc6122a55d266d"
};

let firebaseApp, auth, rtdb, firebaseReady=false;
try {
  firebaseApp = initializeApp(firebaseConfig);
  auth = getAuth(firebaseApp);
  rtdb = getDatabase(firebaseApp);
  firebaseReady = true;
} catch(e){ console.error('Firebase init failed', e); }

/* ============ SERVICE WORKER REGISTRATION ============ */
let swRegistration = null;
if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('./sw.js').then(reg => {
      swRegistration = reg;
      console.log('[App] SW registered:', reg.scope);
      reg.addEventListener('updatefound', () => {
        const newWorker = reg.installing;
        newWorker.addEventListener('statechange', () => {
          if (newWorker.state === 'installed' && navigator.serviceWorker.controller) {
            const banner = document.getElementById('update-banner');
            if (banner) banner.style.display = 'flex';
          }
        });
      });
    }).catch(err => console.log('[App] SW reg failed:', err));
  });
  document.addEventListener('DOMContentLoaded', () => {
    const updateBtn = document.getElementById('update-btn');
    if (updateBtn) {
      updateBtn.onclick = () => {
        if (swRegistration && swRegistration.waiting) {
          swRegistration.waiting.postMessage({ type: 'SKIP_WAITING' });
        }
        location.reload();
      };
    }
  });
}

/* ============ I18N (বাংলা/ইংরেজি) ============ */
const I18N = {
  bn: {
    dashboard:'ড্যাশবোর্ড', pos:'বিক্রি (POS)', purchases:'পণ্য ক্রয়', products:'পণ্য ও স্টক',
    sales:'বিক্রির খাতা', purchase_history:'ক্রয়ের খাতা', customers:'কাস্টমার', suppliers:'সাপ্লায়ার',
    settlements:'বাকি আদায়', expenses:'খরচ', calculator:'ক্যালকুলেটর', reports:'রিপোর্ট',
    timeline:'সময়রেখা', trash:'রিসাইকেল বিন', settings:'সেটিংস',
    admin_dashboard:'অ্যাডমিন ড্যাশবোর্ড', admin_users:'সব ইউজার', admin_data:'সব ডেটা',
    sales_today:'আজকের বিক্রি', profit_today:'আজকের লাভ', cust_due:'কাস্টমার বাকি', stock_value:'স্টক মূল্য',
    total_cash:'মোট নগদ', net_cashflow:'আজকের নেট ক্যাশফ্লো', net_worth:'নিট সম্পদ',
    save:'সংরক্ষণ', cancel:'বাতিল', delete:'মুছুন', edit:'সম্পাদনা', new:'নতুন', search:'খুঁজুন',
    share:'শেয়ার', print:'প্রিন্ট', export:'এক্সপোর্ট', install:'ইনস্টল',
    revenue_flow:'আর্থিক প্রবাহ', top_products:'সেরা পণ্য', due_customers:'বাকিদার', expense_cats:'খরচের খাত', stock_alert:'স্টক সতর্কতা',
    complete_sale:'বিক্রি সম্পন্ন', cart:'কার্ট', subtotal:'উপমোট', discount:'ছাড়', total:'সর্বমোট', due:'বাকি',
    customer_name:'কাস্টমারের নাম', phone:'মোবাইল', payment_method:'পেমেন্ট মাধ্যম',
  },
  en: {
    dashboard:'Dashboard', pos:'Sales (POS)', purchases:'Purchase', products:'Products & Stock',
    sales:'Sales Book', purchase_history:'Purchase Book', customers:'Customers', suppliers:'Suppliers',
    settlements:'Settlements', expenses:'Expenses', calculator:'Calculator', reports:'Reports',
    timeline:'Timeline', trash:'Recycle Bin', settings:'Settings',
    admin_dashboard:'Admin Dashboard', admin_users:'All Users', admin_data:'All Data',
    sales_today:"Today's Sales", profit_today:"Today's Profit", cust_due:'Customer Due', stock_value:'Stock Value',
    total_cash:'Total Cash', net_cashflow:'Net Cashflow Today', net_worth:'Net Worth',
    save:'Save', cancel:'Cancel', delete:'Delete', edit:'Edit', new:'New', search:'Search',
    share:'Share', print:'Print', export:'Export', install:'Install',
    revenue_flow:'Financial Flow', top_products:'Top Products', due_customers:'Due Customers', expense_cats:'Expense Categories', stock_alert:'Stock Alerts',
    complete_sale:'Complete Sale', cart:'Cart', subtotal:'Subtotal', discount:'Discount', total:'Total', due:'Due',
    customer_name:'Customer Name', phone:'Phone', payment_method:'Payment Method',
  }
};
function t(key){ return (I18N[state.lang] && I18N[state.lang][key]) || (I18N.bn[key] || key); }

/* ============ ICONS ============ */
const P={
  menu:'<line x1="4" y1="6" x2="20" y2="6"/><line x1="4" y1="12" x2="20" y2="12"/><line x1="4" y1="18" x2="20" y2="18"/>',
  search:'<circle cx="11" cy="11" r="7"/><line x1="21" y1="21" x2="16.65" y2="16.65"/>',
  more:'<circle cx="12" cy="5" r="1.5"/><circle cx="12" cy="12" r="1.5"/><circle cx="12" cy="19" r="1.5"/>',
  dashboard:'<rect x="3" y="3" width="7" height="9" rx="1.5"/><rect x="14" y="3" width="7" height="5" rx="1.5"/><rect x="14" y="12" width="7" height="9" rx="1.5"/><rect x="3" y="16" width="7" height="5" rx="1.5"/>',
  cart:'<circle cx="9" cy="20" r="1.5"/><circle cx="18" cy="20" r="1.5"/><path d="M2 3h3l2.4 12.2a1 1 0 0 0 1 .8h9.7a1 1 0 0 0 1-.8L21 7H6"/>',
  packagePlus:'<path d="M16 16h6m-3-3v6"/><path d="M21 10V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l2-1.14"/><path d="m7.5 4.27 9 5.15M3.29 7 12 12l8.71-5M12 22V12"/>',
  boxes:'<path d="M21 8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16Z"/><path d="m3.3 7 8.7 5 8.7-5M12 22V12"/>',
  receipt:'<path d="M4 2v20l2-1 2 1 2-1 2 1 2-1 2 1 2-1 2 1V2l-2 1-2-1-2 1-2-1-2 1-2-1-2 1Z"/><path d="M8 7h8M8 11h8M8 15h5"/>',
  clipboard:'<rect x="8" y="2" width="8" height="4" rx="1"/><path d="M16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2"/><path d="M9 12h6M9 16h6"/>',
  users:'<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/>',
  truck:'<path d="M14 18V6a2 2 0 0 0-2-2H4a2 2 0 0 0-2 2v11a1 1 0 0 0 1 1h2"/><path d="M15 18H9"/><path d="M19 18h2a1 1 0 0 0 1-1v-3.65a1 1 0 0 0-.22-.624l-3.48-4.35A1 1 0 0 0 17.52 8H14"/><circle cx="17" cy="18" r="2"/><circle cx="7" cy="18" r="2"/>',
  handCoins:'<path d="M11 15h2a2 2 0 1 0 0-4h-3c-.6 0-1.1.2-1.4.6L3 17"/><path d="m7 21 1.6-1.4c.3-.4.8-.6 1.4-.6h4c1.1 0 2.1-.4 2.8-1.2l4.6-4.4a2 2 0 0 0-2.75-2.91l-4.2 3.9"/><circle cx="16" cy="6" r="3"/>',
  wallet:'<path d="M19 7V4a1 1 0 0 0-1-1H5a2 2 0 0 0 0 4h15a1 1 0 0 1 1 1v4h-3a2 2 0 0 0 0 4h3a1 1 0 0 0 1-1v-2a1 1 0 0 0-1-1"/><path d="M3 5v14a2 2 0 0 0 2 2h15a1 1 0 0 0 1-1v-4"/>',
  clock:'<circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/>',
  trash:'<path d="M3 6h18"/><path d="M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6"/><path d="M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2"/>',
  plus:'<line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/>',
  x:'<line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/>',
  download:'<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/>',
  upload:'<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="17 8 12 3 7 8"/><line x1="12" y1="3" x2="12" y2="15"/>',
  printer:'<polyline points="6 9 6 2 18 2 18 9"/><path d="M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2"/><rect x="6" y="14" width="12" height="8"/>',
  pencil:'<path d="M17 3a2.85 2.83 0 1 1 4 4L7.5 20.5 2 22l1.5-5.5Z"/>',
  sliders:'<line x1="4" y1="21" x2="4" y2="14"/><line x1="4" y1="10" x2="4" y2="3"/><line x1="12" y1="21" x2="12" y2="12"/><line x1="12" y1="8" x2="12" y2="3"/><line x1="20" y1="21" x2="20" y2="16"/><line x1="20" y1="12" x2="20" y2="3"/><line x1="2" y1="14" x2="6" y2="14"/><line x1="10" y1="8" x2="14" y2="8"/><line x1="18" y1="16" x2="22" y2="16"/>',
  sun:'<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41"/>',
  moon:'<path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z"/>',
  wifi:'<path d="M5 12.55a11 11 0 0 1 14.08 0"/><path d="M1.42 9a16 16 0 0 1 21.16 0"/><path d="M8.53 16.11a6 6 0 0 1 6.95 0"/><circle cx="12" cy="20" r="1"/>',
  wifiOff:'<line x1="2" y1="2" x2="22" y2="22"/><path d="M8.5 16.5a5 5 0 0 1 7 0"/><path d="M2 8.82a15 15 0 0 1 4.17-2.65"/><path d="M10.66 5c4.01-.36 8.14.9 11.34 3.76"/>',
  shield:'<path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10Z"/><path d="m9 12 2 2 4-4"/>',
  logout:'<path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><polyline points="16 17 21 12 16 7"/><line x1="21" y1="12" x2="9" y2="12"/>',
  check:'<circle cx="12" cy="12" r="10"/><path d="m9 12 2 2 4-4"/>',
  alert:'<path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3Z"/><line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/>',
  xCircle:'<circle cx="12" cy="12" r="10"/><path d="m15 9-6 6M9 9l6 6"/>',
  info:'<circle cx="12" cy="12" r="10"/><path d="M12 16v-4M12 8h.01"/>',
  chart:'<path d="M3 3v18h18"/><path d="m19 9-5 5-4-4-3 3"/>',
  trendingUp:'<polyline points="22 7 13.5 15.5 8.5 10.5 2 17"/><polyline points="16 7 22 7 22 13"/>',
  user:'<path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/>',
  users2:'<path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75"/>',
  settings:'<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1 0 2.83 2 2 0 0 1-2.83 0l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-2 2 2 2 0 0 1-2-2v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83 0 2 2 0 0 1 0-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1-2-2 2 2 0 0 1 2-2h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 0-2.83 2 2 0 0 1 2.83 0l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 2-2 2 2 0 0 1 2 2v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 0 2 2 0 0 1 0 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 2 2 2 2 0 0 1-2 2h-.09a1.65 1.65 0 0 0-1.51 1Z"/>',
  calculator:'<rect x="4" y="2" width="16" height="20" rx="2"/><line x1="8" y1="6" x2="16" y2="6"/><line x1="8" y1="14" x2="16" y2="14"/><line x1="8" y1="18" x2="16" y2="18"/><line x1="8" y1="10" x2="10" y2="10"/><line x1="14" y1="10" x2="16" y2="10"/>',
  database:'<ellipse cx="12" cy="5" rx="9" ry="3"/><path d="M21 12c0 1.66-4 3-9 3s-9-1.34-9-3"/><path d="M3 5v14c0 1.66 4 3 9 3s9-1.34 9-3V5"/>',
  pieChart:'<path d="M21.21 15.89A10 10 0 1 1 8 2.83"/><path d="M22 12A10 10 0 0 0 12 2v10z"/>',
  arrowUp:'<line x1="12" y1="19" x2="12" y2="5"/><polyline points="5 12 12 5 19 12"/>',
  arrowDown:'<line x1="12" y1="5" x2="12" y2="19"/><polyline points="19 12 12 19 5 12"/>',
  save:'<path d="M19 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11l5 5v11a2 2 0 0 1-2 2z"/><polyline points="17 21 17 13 7 13 7 21"/><polyline points="7 3 7 8 15 8"/>',
  bell:'<path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9"/><path d="M10.3 21a1.94 1.94 0 0 0 3.4 0"/>',
  globe:'<circle cx="12" cy="12" r="10"/><line x1="2" y1="12" x2="22" y2="12"/><path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10Z"/>',
  ban:'<circle cx="12" cy="12" r="10"/><line x1="4.93" y1="4.93" x2="19.07" y2="19.07"/>',
  rotateCcw:'<path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8"/><path d="M3 3v5h5"/>',
  fileText:'<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="16" y1="13" x2="8" y2="13"/><line x1="16" y1="17" x2="8" y2="17"/>',
  share:'<circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/><line x1="8.59" y1="13.51" x2="15.42" y2="17.49"/><line x1="15.41" y1="6.51" x2="8.59" y2="10.49"/>',
  downloadCloud:'<path d="M4 14.899A7 7 0 1 1 15.71 8h1.79a4.5 4.5 0 0 1 2.5 8.242"/><path d="M12 12v9"/><path d="m8 17 4 4 4-4"/>',
  lang:'<path d="m5 8 6 6"/><path d="m4 14 6-6 2-3"/><path d="M2 5h12"/><path d="M7 2h1"/><path d="m22 22-5-10-5 10"/><path d="M14 18h6"/>',
  whatsapp:'<path d="M3 21l1.65-3.8a9 9 0 1 1 3.4 2.9L3 21"/><path d="M9 10a.5.5 0 0 0 1 0V9a.5.5 0 0 0-1 0v1a5 5 0 0 0 5 5h1a.5.5 0 0 0 0-1h-1a.5.5 0 0 0 0 1"/>',
  sms:'<path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/>',
  copy:'<rect x="9" y="9" width="13" height="13" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/>',
  eye:'<path d="M2 12s3-7 10-7 10 7 10 7-3 7-10 7-10-7-10-7Z"/><circle cx="12" cy="12" r="3"/>',
};
function ico(n,s=16,c=''){const p=P[n]||'';return `<svg width="${s}" height="${s}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="${c}">${p}</svg>`}

/* ============ HELPERS ============ */
function esc(v){return String(v??'').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;').replace(/'/g,'&#39;')}
function uid(p='id'){return `${p}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2,7)}`}
function dateKey(i=new Date()){const d=typeof i==='string'?new Date(i):i;if(Number.isNaN(d.getTime()))return new Date().toISOString().slice(0,10);return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`}
function dtInput(i=new Date()){const d=typeof i==='string'?new Date(i):i;const s=Number.isNaN(d.getTime())?new Date():d;return `${s.getFullYear()}-${String(s.getMonth()+1).padStart(2,'0')}-${String(s.getDate()).padStart(2,'0')}T${String(s.getHours()).padStart(2,'0')}:${String(s.getMinutes()).padStart(2,'0')}`}
function parseDT(v){const p=v?new Date(v):new Date();const s=Number.isNaN(p.getTime())?new Date():p;return{dateISO:s.toISOString(),dateKey:dateKey(s)}}
function yesterday(){const d=new Date();d.setDate(d.getDate()-1);return dateKey(d)}
function isWeek(dk){const n=new Date();const t=dateKey(n);const w=new Date(n);w.setDate(n.getDate()-6);return dk>=dateKey(w)&&dk<=t}
function isMonth(dk){const n=new Date();return dk.startsWith(`${n.getFullYear()}-${String(n.getMonth()+1).padStart(2,'0')}`)}
function sym(){return state.db.settings.currencySymbol||'৳'}
function money(a,s){s=s||sym();const n=Number.isFinite(Number(a))?Number(a):0;const f=new Intl.NumberFormat('en-IN',{minimumFractionDigits:n%1===0?0:2,maximumFractionDigits:2}).format(Math.abs(n));return `${n<0?'-':''}${s} ${f}`}
function fmtDate(d){try{const dt=String(d).length===10?new Date(`${d}T00:00:00`):new Date(d);return new Intl.DateTimeFormat(state.lang==='en'?'en-US':'bn-BD',{day:'2-digit',month:'short',year:'numeric'}).format(dt)}catch{return String(d||'')}}
function fmtDT(iso){try{return new Intl.DateTimeFormat(state.lang==='en'?'en-US':'bn-BD',{day:'2-digit',month:'short',year:'numeric',hour:'2-digit',minute:'2-digit',hour12:true}).format(new Date(iso))}catch{return String(iso||'')}}
function matchQ(q,fs){const c=String(q||'').trim().toLowerCase();if(!c)return true;return fs.some(f=>String(f??'').toLowerCase().includes(c))}
function matchP(dk,p){if(p==='all')return true;if(p==='today')return dk===dateKey();if(p==='yesterday')return dk===yesterday();if(p==='week')return isWeek(dk);if(p==='month')return isMonth(dk);return true}
function daysBetween(d1,d2){const a=new Date(d1),b=new Date(d2);return Math.floor((b-a)/(1000*60*60*24))}

const PAY={cash:'নগদ ক্যাশ',due:'সম্পূর্ণ বাকি',partial:'আংশিক',bkash:'বিকাশ',nagad:'নগদ MFS',bank:'ব্যাংক/কার্ড'};
const UNITS=['পিস','কেজি','লিটার','প্যাকেট','বক্স','ডজন','বস্তা','মিটার','বোতল'];
const CATEGORIES=['মুদি ও খাদ্যপণ্য','পানীয় ও স্ন্যাকস','কসমেটিকস','ইলেকট্রনিক্স','ওষুধ','স্টেশনারি','পোশাক','অন্যান্য'];
const EXP_CATS=['দোকান ভাড়া','বিদ্যুৎ বিল','বেতন','পরিবহন','আপ্যায়ন','মেরামত','প্যাকেজিং','অন্যান্য'];
const PERIODS=[{id:'all',l:'সব'},{id:'today',l:'আজ'},{id:'yesterday',l:'গতকাল'},{id:'week',l:'৭ দিন'},{id:'month',l:'এই মাস'}];
const CURRENCIES=[
  {code:'BDT',symbol:'৳',name:'বাংলাদেশ (টাকা)'},
  {code:'USD',symbol:'$',name:'USA (Dollar)'},
  {code:'INR',symbol:'₹',name:'India (Rupee)'},
  {code:'EUR',symbol:'€',name:'Europe (Euro)'},
  {code:'GBP',symbol:'£',name:'UK (Pound)'},
  {code:'JPY',symbol:'¥',name:'Japan (Yen)'},
  {code:'SAR',symbol:'﷼',name:'Saudi (Riyal)'},
  {code:'AED',symbol:'د.إ',name:'UAE (Dirham)'},
  {code:'MYR',symbol:'RM',name:'Malaysia (Ringgit)'},
];

/* ============ NAV ============ */
function NAV_USER(){return[
  {title:'কার্যক্রম',items:[
    {id:'dashboard',l:t('dashboard'),i:'dashboard'},
    {id:'pos',l:t('pos'),i:'cart'},
    {id:'purchases',l:t('purchases'),i:'packagePlus'},
  ]},
  {title:'হিসাব',items:[
    {id:'products',l:t('products'),i:'boxes'},
    {id:'sales',l:t('sales'),i:'receipt'},
    {id:'purchase_history',l:t('purchase_history'),i:'clipboard'},
    {id:'customers',l:t('customers'),i:'users'},
    {id:'suppliers',l:t('suppliers'),i:'truck'},
    {id:'settlements',l:t('settlements'),i:'handCoins'},
    {id:'expenses',l:t('expenses'),i:'wallet'},
  ]},
  {title:'টুলস',items:[
    {id:'calculator',l:t('calculator'),i:'calculator'},
    {id:'reports',l:t('reports'),i:'pieChart'},
  ]},
  {title:'অন্যান্য',items:[
    {id:'timeline',l:t('timeline'),i:'clock'},
    {id:'trash',l:t('trash'),i:'trash'},
    {id:'settings',l:t('settings'),i:'sliders'},
  ]},
]}
const NAV_ADMIN=[{title:'অ্যাডমিন',items:[
  {id:'admin_dashboard',l:t('admin_dashboard'),i:'shield'},
  {id:'admin_users',l:t('admin_users'),i:'users2'},
  {id:'admin_data',l:t('admin_data'),i:'database'},
]}];
function navGroups(isAdmin){return isAdmin?[...NAV_USER(),...NAV_ADMIN]:NAV_USER()}

/* ============ STATE ============ */
const LS_DATA='hk_db_v8', LS_CALC='hk_calc_v8', LS_LANG='hk_lang';
const state={
  user:null,isAdmin:false,userProfile:null,authLoading:true,
  db:emptyDB(),
  activeTab:'dashboard',isOnline:navigator.onLine,
  toasts:[],modal:null,searchOpen:false,searchQuery:'',
  lang: (localStorage.getItem(LS_LANG) || 'bn'),
  salesSearch:'',salesPeriod:'all',salesPayFilter:'all',
  purchaseSearch:'',purchasePeriod:'all',
  productSearch:'',productCategoryFilter:'all',productStockFilter:'all',
  customerSearch:'',customerDueOnly:false,
  supplierSearch:'',supplierDueOnly:false,
  settlementSearch:'',
  expenseSearch:'',expensePeriod:'all',
  timelineSearch:'',trashSearch:'',
  posSearch:'',posCategory:'all',posDateTime:dtInput(),posCart:[],
  posCustomerName:'',posCustomerPhone:'',posDiscount:'0',posPaymentMethod:'cash',
  posPaidInput:'',posNote:'',posCustomerId:null,
  buyProductSearch:'',buyDateTime:dtInput(),buySupplierName:'',buySupplierPhone:'',
  buyItems:[],buyPaymentMethod:'cash',buyPaidInput:'',buyNote:'',
  adminUsers:[],adminSearch:'',adminSelectedUser:null,adminUserData:null,adminLoading:false,
  chartDays:7,reportPeriod:'month',
  authMode:'login',
  calcExpr:'',calcResult:'0',calcHistory:loadCalcHistory(),
  deferredPrompt:null,
  lastNotifiedStock:new Set(),
  charts:{},
};
function emptyDB(dark=false){
  return{version:8,settings:{shopName:'আমার দোকান',shopSubtitle:'ব্যবসা',phone:'',address:'',currencySymbol:'৳',currencyCode:'BDT',lowStockDefault:5,darkMode:dark,notifications:false,autoBackup:true,lastBackup:null,shopLogo:''},products:[],parties:[],sales:[],purchases:[],expenses:[],settlements:[],activityLog:[],trash:[]};
}
function loadCalcHistory(){try{return JSON.parse(localStorage.getItem(LS_CALC)||'[]')}catch{return[]}}
function saveCalcHistory(){try{localStorage.setItem(LS_CALC,JSON.stringify(state.calcHistory.slice(0,50)))}catch{}}
function loadCachedDB(uid){try{const raw=localStorage.getItem(`${LS_DATA}_${uid}`);if(raw){const d=JSON.parse(raw);const base=emptyDB();return{...base,...d,settings:{...base.settings,...(d.settings||{})}}}}catch{}return null}
function saveCachedDB(uid,db){try{localStorage.setItem(`${LS_DATA}_${uid}`,JSON.stringify(db))}catch{}}

let dbListener=null;

/* ============ FIREBASE ============ */
async function initFirebaseUser(uid){
  if(!firebaseReady)return;
  try{
    const snap=await Promise.race([get(ref(rtdb,`users/${uid}`)),new Promise((_,rej)=>setTimeout(()=>rej(new Error('timeout')),8000))]);
    if(!snap.exists()){
      await set(ref(rtdb,`users/${uid}`),{profile:{email:state.user.email||'',name:state.user.displayName||state.user.email?.split('@')[0]||'ব্যবসায়ী',createdAt:new Date().toISOString(),role:'user',banned:false},data:emptyDB()});
    }
    const profileSnap=await get(ref(rtdb,`users/${uid}/profile`));
    state.userProfile=profileSnap.val()||{};
    if(state.userProfile.banned){notify('error','আপনার অ্যাকাউন্ট ব্যান করা হয়েছে');try{signOut(auth)}catch{}return}
    const adminSnap=await get(ref(rtdb,`admins/${uid}`));
    state.isAdmin=(adminSnap.exists()&&adminSnap.val()===true)||state.userProfile.role==='admin';
    if(dbListener){try{dbListener()}catch{}}
    dbListener=onValue(ref(rtdb,`users/${uid}/data`),(s)=>{
      try{
        if(s.exists()){
          const d=s.val();
          const base=emptyDB(state.db.settings.darkMode);
          state.db={...base,...d,settings:{...base.settings,...(d.settings||{})},products:Array.isArray(d.products)?d.products:[],parties:Array.isArray(d.parties)?d.parties:[],sales:Array.isArray(d.sales)?d.sales:[],purchases:Array.isArray(d.purchases)?d.purchases:[],expenses:Array.isArray(d.expenses)?d.expenses:[],settlements:Array.isArray(d.settlements)?d.settlements:[],activityLog:Array.isArray(d.activityLog)?d.activityLog:[],trash:Array.isArray(d.trash)?d.trash:[]};
          saveCachedDB(uid,state.db);
          applyTheme();renderAll();
          checkLowStock();
        }
      }catch(e){console.error('DB listener error',e)}
    },(err)=>{console.error('DB listen error',err)});
  }catch(e){
    console.error('initFirebaseUser error',e);
    notify('warning','Sync সমস্যা','লোকাল ডেটা ব্যবহার হচ্ছে');
  }
}
async function saveToFirebase(db){
  if(!state.user||!firebaseReady)return;
  try{await set(ref(rtdb,`users/${state.user.uid}/data`),db);saveCachedDB(state.user.uid,db)}
  catch(e){console.error('Firebase save fail',e)}
}
async function updateDB(updater){
  try{
    const next=updater(state.db);
    state.db=next;
    saveCachedDB(state.user?.uid,next);
    renderAll();
    saveToFirebase(next);
    checkLowStock();
  }catch(e){console.error('updateDB error',e);notify('error','আপডেট ব্যর্থ',e.message)}
}

/* ============ LOW STOCK ============ */
function checkLowStock(){
  if(!state.db.settings.notifications)return;
  if(!('Notification' in window))return;
  if(Notification.permission!=='granted')return;
  const low=state.db.products.filter(p=>p.stock<=p.minStock&&p.stock>=0);
  if(low.length===0)return;
  const newOnes=low.filter(p=>!state.lastNotifiedStock.has(p.id+':'+p.stock));
  if(newOnes.length===0)return;
  newOnes.forEach(p=>state.lastNotifiedStock.add(p.id+':'+p.stock));
  const body=newOnes.slice(0,3).map(p=>`${p.name}: ${p.stock} ${p.unit}`).join('\n')+(newOnes.length>3?`\n...আরও ${newOnes.length-3}টি`: '');
  try{
    new Notification('⚠️ স্টক কম', {body, tag:'low-stock', icon:'./icons/icon.svg'});
  }catch(e){}
}
async function requestNotificationPermission(){
  if(!('Notification' in window)){notify('warning','এই ব্রাউজারে নোটিফিকেশন নেই');return}
  if(Notification.permission==='granted'){notify('info','নোটিফিকেশন চালু আছে');return}
  if(Notification.permission==='denied'){notify('warning','ব্রাউজার সেটিংস থেকে অনুমতি দিন');return}
  try{
    const perm=await Notification.requestPermission();
    if(perm==='granted'){
      updateDB(p=>({...p,settings:{...p.settings,notifications:true}}));
      notify('success','নোটিফিকেশন চালু');
      state.lastNotifiedStock.clear();
      checkLowStock();
    } else notify('warning','অনুমতি দেওয়া হয়নি');
  }catch(e){notify('error','সমস্যা হয়েছে')}
}

/* ============ AUTO BACKUP (সাপ্তাহিক) ============ */
function scheduleAutoBackup(){
  if(!state.db.settings.autoBackup)return;
  const last=state.db.settings.lastBackup;
  const days=last?daysBetween(last,new Date().toISOString()):999;
  if(days>=7){
    setTimeout(()=>{
      const blob=new Blob([JSON.stringify(state.db,null,2)],{type:'application/json'});
      downloadBlob(blob,`hisabkhata-auto-backup-${dateKey()}.json`);
      updateDB(p=>({...p,settings:{...p.settings,lastBackup:new Date().toISOString()}}));
      notify('info','সাপ্তাহিক অটো ব্যাকআপ ডাউনলোড হয়েছে');
    },5000);
  }
}

/* ============ TOAST ============ */
function notify(tone,title,detail=''){
  const id=uid('t');
  state.toasts=[{id,tone,title,detail},...state.toasts].slice(0,4);
  renderToasts();
  setTimeout(()=>{state.toasts=state.toasts.filter(t=>t.id!==id);renderToasts()},4200);
}
function renderToasts(){
  const r=document.getElementById('toast-root');if(!r)return;
  const icons={success:'check',error:'xCircle',warning:'alert',info:'info'};
  r.innerHTML=state.toasts.map(t=>`<div class="toast ${t.tone}"><div class="toast-icon">${ico(icons[t.tone]||'info',14)}</div><div style="flex:1"><div class="fw-700 fs-12">${esc(t.title)}</div>${t.detail?`<div class="fs-11 text-subtle" style="margin-top:2px">${esc(t.detail)}</div>`:''}</div></div>`).join('');
}

function applyTheme(){document.documentElement.classList.toggle('dark',state.db.settings.darkMode)}

/* ============ METRICS ============ */
function computeMetrics(){
  const db=state.db;const tKey=dateKey();const yKey=yesterday();
  let salesToday=0,salesYesterday=0,salesTotal=0,salesCashToday=0,profitToday=0,grossProfitTotal=0;
  const methodCF={cash:0,bkash:0,nagad:0,bank:0};
  const pQty=new Map();
  for(const s of db.sales){
    salesTotal+=s.totalAmount;grossProfitTotal+=s.profit;
    if(s.paidAmount>0){if(s.paymentMethod==='bkash')methodCF.bkash+=s.paidAmount;else if(s.paymentMethod==='nagad')methodCF.nagad+=s.paidAmount;else if(s.paymentMethod==='bank')methodCF.bank+=s.paidAmount;else methodCF.cash+=s.paidAmount}
    for(const it of s.items){const c=pQty.get(it.productId)||{name:it.productName,qty:0,revenue:0};c.qty+=it.qty;c.revenue+=it.lineTotal;pQty.set(it.productId,c)}
    if(s.dateKey===tKey){salesToday+=s.totalAmount;salesCashToday+=s.paidAmount;profitToday+=s.profit}
    if(s.dateKey===yKey)salesYesterday+=s.totalAmount;
  }
  let purCashToday=0,expTotal=0,expToday=0;
  for(const p of db.purchases){
    if(p.paidAmount>0){if(p.paymentMethod==='bank')methodCF.bank-=p.paidAmount;else methodCF.cash-=p.paidAmount}
    if(p.dateKey===tKey)purCashToday+=p.paidAmount;
  }
  const expCat=new Map();
  for(const e of db.expenses){
    expTotal+=e.amount;expCat.set(e.category,(expCat.get(e.category)||0)+e.amount);
    if(e.paymentMethod==='bkash')methodCF.bkash-=e.amount;else if(e.paymentMethod==='nagad')methodCF.nagad-=e.amount;else if(e.paymentMethod==='bank')methodCF.bank-=e.amount;else methodCF.cash-=e.amount;
    if(e.dateKey===tKey)expToday+=e.amount;
  }
  let dueCollToday=0,supPaidToday=0;
  for(const st of db.settlements){
    const sign=st.partyType==='customer'?1:-1;
    if(st.paymentMethod==='bkash')methodCF.bkash+=sign*st.amount;else if(st.paymentMethod==='nagad')methodCF.nagad+=sign*st.amount;else if(st.paymentMethod==='bank')methodCF.bank+=sign*st.amount;else methodCF.cash+=sign*st.amount;
    if(st.dateKey===tKey){if(st.partyType==='customer')dueCollToday+=st.amount;else supPaidToday+=st.amount}
  }
  const totalCustDue=db.parties.filter(p=>p.type==='customer'&&p.balance>0).reduce((a,b)=>a+b.balance,0);
  const totalSupDue=db.parties.filter(p=>p.type==='supplier'&&p.balance>0).reduce((a,b)=>a+b.balance,0);
  const stockValue=db.products.reduce((a,p)=>a+p.stock*p.purchasePrice,0);
  const totalStockUnits=db.products.reduce((a,p)=>a+p.stock,0);
  const lowStock=db.products.filter(p=>p.stock<=p.minStock);
  const totalCash=methodCF.cash+methodCF.bkash+methodCF.nagad+methodCF.bank;
  const netWorth=totalCash+stockValue+totalCustDue-totalSupDue;
  const netProfitTotal=grossProfitTotal-expTotal;
  const topProducts=Array.from(pQty.values()).sort((a,b)=>b.revenue-a.revenue).slice(0,5);
  const topDueCust=db.parties.filter(p=>p.type==='customer'&&p.balance>0).sort((a,b)=>b.balance-a.balance).slice(0,5);
  const expByCat=Array.from(expCat.entries()).map(([category,amount])=>({category,amount})).sort((a,b)=>b.amount-a.amount);
  const chartPoints=[];
  for(let i=state.chartDays-1;i>=0;i--){
    const d=new Date();d.setDate(d.getDate()-i);const dk=dateKey(d);
    const label=new Intl.DateTimeFormat(state.lang==='en'?'en-US':'bn-BD',{day:'numeric',month:'short'}).format(d);
    chartPoints.push({dateKey:dk,label,sales:db.sales.filter(s=>s.dateKey===dk).reduce((a,b)=>a+b.totalAmount,0),purchases:db.purchases.filter(p=>p.dateKey===dk).reduce((a,b)=>a+b.totalAmount,0),expenses:db.expenses.filter(e=>e.dateKey===dk).reduce((a,b)=>a+b.amount,0)});
  }
  // Due aging
  const dueList=db.parties.filter(p=>p.type==='customer'&&p.balance>0).map(p=>{
    const salesForCust=db.sales.filter(s=>s.customerPhone===p.phone&&s.dueAmount>0).sort((a,b)=>a.dateKey.localeCompare(b.dateKey));
    const oldest=salesForCust[0]?.dateKey||p.createdAt?.slice(0,10)||dateKey();
    const days=daysBetween(oldest,dateKey());
    return{...p,oldestSaleDate:oldest,ageDays:days,overdue:days>30};
  }).sort((a,b)=>b.ageDays-a.ageDays);
  const dueOverdue=dueList.filter(d=>d.overdue);
  const dueOverdueTotal=dueOverdue.reduce((a,b)=>a+b.balance,0);
  return{salesToday,salesYesterday,salesTotal,salesCashToday,profitToday,netProfitToday:profitToday-expToday,purCashToday,expTotal,expToday,dueCollToday,supPaidToday,todayNetCashflow:salesCashToday+dueCollToday-purCashToday-supPaidToday-expToday,netProfitTotal,totalCustDue,totalSupDue,stockValue,totalStockUnits,lowStock,methodCF,totalCash,netWorth,topProducts,topDueCust,expByCat,chartPoints,dueList,dueOverdue,overdueTotal:dueOverdueTotal};
}

/* ============ RENDER CORE ============ */
function renderAll(){
  if(!state.user){renderAuth();return}
  document.getElementById('auth-screen').style.display='none';
  document.getElementById('app').style.display='flex';
  applyTheme();
  try{renderSidebar()}catch(e){console.error(e)}
  try{renderHeader()}catch(e){console.error(e)}
  try{renderMain()}catch(e){console.error(e)}
  try{renderMobileNav()}catch(e){console.error(e)}
  try{renderSidebarFooter()}catch(e){console.error(e)}
}

function renderSidebar(){
  const nav=document.getElementById('sidebar-nav');if(!nav)return;
  const groups=navGroups(state.isAdmin);
  const m=computeMetrics();
  const lowCount=m.lowStock.length;
  nav.innerHTML=groups.map(g=>`
    <div class="nav-group-title">${esc(g.title)}</div>
    ${g.items.map(it=>{
      let badge='';
      if(it.id==='products'&&lowCount>0)badge=`<span class="nav-badge">${lowCount}</span>`;
      if(it.id==='customers'&&m.dueOverdue.length>0)badge=`<span class="nav-badge">${m.dueOverdue.length}</span>`;
      return `<button class="nav-item ${state.activeTab===it.id?'active':''}" data-nav="${it.id}">${ico(it.i,18)}<span>${esc(it.l)}</span>${badge}</button>`;
    }).join('')}
  `).join('');
  nav.querySelectorAll('[data-nav]').forEach(b=>{b.onclick=()=>{state.activeTab=b.dataset.nav;closeSidebar();renderAll()}});
}

function renderSidebarFooter(){
  const f=document.getElementById('sidebar-footer');if(!f)return;
  const isEn=state.lang==='en';
  f.innerHTML=`
    <button class="btn btn-ghost btn-block" id="theme-toggle" style="justify-content:flex-start;padding:9px 12px">${ico(state.db.settings.darkMode?'sun':'moon',16)}<span>${state.db.settings.darkMode?'লাইট':'ডার্ক'} মোড</span></button>
    <button class="btn btn-ghost btn-block" id="lang-toggle" style="justify-content:flex-start;padding:9px 12px">${ico('lang',16)}<span>${isEn?'বাংলা':'English'}</span></button>
    <button class="btn btn-ghost btn-block" id="logout-side" style="justify-content:flex-start;padding:9px 12px;color:var(--rose)">${ico('logout',16)}<span>লগআউট</span></button>
  `;
  document.getElementById('theme-toggle').onclick=()=>{updateDB(p=>({...p,settings:{...p.settings,darkMode:!p.settings.darkMode}}))};
  document.getElementById('lang-toggle').onclick=()=>{
    state.lang=state.lang==='bn'?'en':'bn';
    localStorage.setItem(LS_LANG,state.lang);
    notify('success',state.lang==='en'?'Language: English':'ভাষা: বাংলা');
    renderAll();
  };
  document.getElementById('logout-side').onclick=handleLogout;
}

function renderHeader(){
  const h=document.getElementById('top-header');if(!h)return;
  const m=computeMetrics();
  const allNav=[...NAV_USER(),...NAV_ADMIN].flatMap(g=>g.items);
  const tabLabel=allNav.find(n=>n.id===state.activeTab)?.l||t('dashboard');
  const lowCount=m.lowStock.length;
  const overdueCount=m.dueOverdue.length;
  h.innerHTML=`
    <button class="btn btn-ghost btn-icon" id="menu-toggle" style="display:none">${ico('menu',20)}</button>
    <div style="flex:1;min-width:0">
      <div style="font-size:15px;font-weight:700" class="truncate">${esc(tabLabel)}</div>
      <div style="font-size:11px;color:var(--text-subtle)" class="truncate">${esc(state.db.settings.shopName)} · ${t('sales_today')} ${esc(money(m.salesToday))}</div>
    </div>
    ${overdueCount>0?`<button class="btn btn-ghost btn-icon" id="overdue-btn" title="${overdueCount}টি বাকি ৩০+ দিন পুরনো" style="position:relative;color:var(--rose)">${ico('alert',18)}<span style="position:absolute;top:4px;right:4px;background:var(--rose);color:#fff;font-size:9px;font-weight:700;padding:1px 5px;border-radius:10px">${overdueCount}</span></button>`:''}
    ${lowCount>0?`<button class="btn btn-ghost btn-icon" id="low-stock-btn" title="${lowCount}টি পণ্যে স্টক কম" style="position:relative">${ico('bell',18)}<span style="position:absolute;top:4px;right:4px;background:var(--amber);color:#fff;font-size:9px;font-weight:700;padding:1px 5px;border-radius:10px">${lowCount}</span></button>`:''}
    <button class="btn btn-ghost btn-icon" id="open-search" title="${t('search')} (Ctrl+K)">${ico('search',18)}</button>
    <div style="display:flex;gap:8px;align-items:center">
      <span class="sync-badge ${state.isOnline?'online':'offline'}">${ico(state.isOnline?'wifi':'wifiOff',12)} ${state.isOnline?'অনলাইন':'অফলাইন'}</span>
      ${state.isAdmin?`<span class="badge violet">${ico('shield',10)} অ্যাডমিন</span>`:''}
      <div class="badge emerald">${ico('user',10)} ${esc(state.userProfile?.name||state.user.email||'')}</div>
    </div>
  `;
  const mt=document.getElementById('menu-toggle');
  if(mt&&window.innerWidth<=1024){mt.style.display='inline-flex';mt.onclick=openSidebar}
  document.getElementById('open-search').onclick=openSearch;
  const lsb=document.getElementById('low-stock-btn');
  if(lsb)lsb.onclick=()=>{state.activeTab='products';state.productStockFilter='low';renderAll()};
  const odb=document.getElementById('overdue-btn');
  if(odb)odb.onclick=()=>{state.activeTab='customers';state.customerDueOnly=true;renderAll()};
}

function renderMobileNav(){
  const nav=document.getElementById('mobile-bottom-nav');if(!nav)return;
  const items=[
    {id:'dashboard',l:'হোম',i:'dashboard'},
    {id:'pos',l:'বিক্রি',i:'cart'},
    {id:'products',l:'স্টক',i:'boxes'},
    {id:'calculator',l:'হিসাব',i:'calculator'},
    {id:'more',l:'আরও',i:'more'},
  ];
  nav.innerHTML=items.map(it=>`<button class="mobile-nav-item ${state.activeTab===it.id?'active':''}" data-mnav="${it.id}">${ico(it.i,20)}<span>${esc(it.l)}</span></button>`).join('');
  nav.querySelectorAll('[data-mnav]').forEach(b=>{b.onclick=()=>{if(b.dataset.mnav==='more')openSidebar();else{state.activeTab=b.dataset.mnav;renderAll()}}});
}

/* ============ MAIN ROUTER ============ */
function renderMain(){
  const main=document.getElementById('main-content');if(!main)return;
  const m=computeMetrics();
  let html='';
  try{
    switch(state.activeTab){
      case 'dashboard':html=dashboardHtml(m);break;
      case 'pos':html=posHtml(m);break;
      case 'purchases':html=purchaseHtml(m);break;
      case 'products':html=productsHtml(m);break;
      case 'sales':html=salesHtml(m);break;
      case 'purchase_history':html=purchasesHistoryHtml(m);break;
      case 'customers':html=partiesHtml('customer',m);break;
      case 'suppliers':html=partiesHtml('supplier',m);break;
      case 'settlements':html=settlementsHtml(m);break;
      case 'expenses':html=expensesHtml(m);break;
      case 'calculator':html=calculatorHtml();break;
      case 'reports':html=reportsHtml(m);break;
      case 'timeline':html=timelineHtml();break;
      case 'trash':html=trashHtml();break;
      case 'settings':html=settingsHtml(m);break;
      case 'admin_dashboard':html=adminDashboardHtml(m);break;
      case 'admin_users':html=adminUsersHtml();break;
      case 'admin_data':html=adminDataHtml();break;
      default:html='<div class="empty-state">পাওয়া যায়নি</div>';
    }
  }catch(e){html=`<div class="empty-state" style="color:var(--rose)">ত্রুটি: ${esc(e.message)}</div>`;console.error(e)}
  main.innerHTML=html;
  attachHandlers();
  // Chart.js render after DOM
  if(state.activeTab==='dashboard'){setTimeout(()=>renderCharts(m),50)}
  if(state.activeTab==='reports'){setTimeout(()=>renderReportCharts(m),50)}
}

/* ============ CHART.JS ============ */
function destroyCharts(){
  Object.values(state.charts).forEach(c=>{try{c.destroy()}catch{}});
  state.charts={};
}
function renderCharts(m){
  destroyCharts();
  const ctx=document.getElementById('flowChart');
  if(!ctx||typeof Chart==='undefined')return;
  const css=getComputedStyle(document.documentElement);
  const emerald=css.getPropertyValue('--emerald').trim()||'#059669';
  const sky=css.getPropertyValue('--sky').trim()||'#0ea5e9';
  const amber=css.getPropertyValue('--amber').trim()||'#d97706';
  const textMuted=css.getPropertyValue('--text-muted').trim()||'#475569';
  state.charts.flow=new Chart(ctx,{
    type:'bar',
    data:{
      labels:m.chartPoints.map(d=>d.label),
      datasets:[
        {label:'বিক্রি',data:m.chartPoints.map(d=>d.sales),backgroundColor:emerald,borderRadius:4},
        {label:'ক্রয়',data:m.chartPoints.map(d=>d.purchases),backgroundColor:sky,borderRadius:4},
        {label:'খরচ',data:m.chartPoints.map(d=>d.expenses),backgroundColor:amber,borderRadius:4},
      ]
    },
    options:{
      responsive:true,maintainAspectRatio:false,
      plugins:{legend:{labels:{color:textMuted,font:{family:'Hind Siliguri',size:12}}}},
      scales:{x:{ticks:{color:textMuted,font:{family:'Hind Siliguri'}},grid:{display:false}},y:{ticks:{color:textMuted,font:{family:'Hind Siliguri'}},grid:{color:'rgba(148,163,184,.15)'}}}
    }
  });
}
function renderReportCharts(m){
  destroyCharts();
  const ctx=document.getElementById('reportChart');
  if(!ctx||typeof Chart==='undefined')return;
  const period=state.reportPeriod;
  const sales=state.db.sales.filter(s=>matchP(s.dateKey,period));
  const purchases=state.db.purchases.filter(p=>matchP(p.dateKey,period));
  const expenses=state.db.expenses.filter(e=>matchP(e.dateKey,period));
  const totalSales=sales.reduce((a,b)=>a+b.totalAmount,0);
  const totalPur=purchases.reduce((a,b)=>a+b.totalAmount,0);
  const totalExp=expenses.reduce((a,b)=>a+b.amount,0);
  const css=getComputedStyle(document.documentElement);
  const emerald=css.getPropertyValue('--emerald').trim()||'#059669';
  const sky=css.getPropertyValue('--sky').trim()||'#0ea5e9';
  const amber=css.getPropertyValue('--amber').trim()||'#d97706';
  state.charts.report=new Chart(ctx,{
    type:'doughnut',
    data:{
      labels:['বিক্রি','ক্রয়','খরচ'],
      datasets:[{data:[totalSales,totalPur,totalExp],backgroundColor:[emerald,sky,amber],borderWidth:0}]
    },
    options:{responsive:true,maintainAspectRatio:false,plugins:{legend:{position:'bottom',labels:{color:css.getPropertyValue('--text-muted').trim(),font:{family:'Hind Siliguri',size:12}}}}}
  });
}

/* ============ DASHBOARD ============ */
function dashboardHtml(m){
  const s=sym();
  const salesTrend=m.salesYesterday>0?((m.salesToday-m.salesYesterday)/m.salesYesterday*100):0;
  return `
    <div class="stats-grid">
      ${stat(t('sales_today'),money(m.salesToday,s),'cart','emerald',salesTrend)}
      ${stat(t('profit_today'),money(m.netProfitToday,s),'trendingUp','sky')}
      ${stat(t('cust_due'),money(m.totalCustDue,s),'users','rose')}
      ${stat(t('stock_value'),money(m.stockValue,s),'boxes','violet')}
    </div>
    ${m.dueOverdue.length>0?`
      <div class="card mb-16" style="background:var(--grad-rose);color:#fff;border:none">
        <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:12px">
          <div><div class="fs-12" style="opacity:.85">${ico('alert',12)} বাকি সতর্কতা — ৩০+ দিন পুরনো</div><div style="font-size:22px;font-weight:800;font-family:var(--mono)">${esc(money(m.overdueTotal,s))}</div><div class="fs-11" style="opacity:.7">${m.dueOverdue.length} জন কাস্টমারের বাকি</div></div>
          <button class="btn" style="background:rgba(255,255,255,.2);color:#fff" onclick="document.querySelector('[data-nav=customers]').click()">${ico('handCoins',14)} আদায় করুন</button>
        </div>
      </div>
    `:''}
    <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(240px,1fr));gap:16px;margin-bottom:20px">
      <div class="card" style="background:var(--grad);color:#fff;border:none">
        <div class="fs-12" style="opacity:.85">${t('total_cash')}</div>
        <div style="font-size:26px;font-weight:800;font-family:var(--mono)">${esc(money(m.totalCash,s))}</div>
        <div class="fs-11" style="opacity:.7;margin-top:4px">নগদ + বিকাশ + নগদ MFS + ব্যাংক</div>
      </div>
      <div class="card" style="background:var(--grad-sky);color:#fff;border:none">
        <div class="fs-12" style="opacity:.85">${t('net_cashflow')}</div>
        <div style="font-size:26px;font-weight:800;font-family:var(--mono)">${esc(money(m.todayNetCashflow,s))}</div>
        <div class="fs-11" style="opacity:.7;margin-top:4px">বিক্রি + আদায় − ক্রয় − খরচ</div>
      </div>
      <div class="card" style="background:var(--grad-violet);color:#fff;border:none">
        <div class="fs-12" style="opacity:.85">${t('net_worth')}</div>
        <div style="font-size:26px;font-weight:800;font-family:var(--mono)">${esc(money(m.netWorth,s))}</div>
        <div class="fs-11" style="opacity:.7;margin-top:4px">নগদ + স্টক + বাকি − দেনা</div>
      </div>
    </div>
    <div class="card mb-16">
      <div class="card-header">
        <div><div class="card-title">${ico('chart',18)} ${t('revenue_flow')}</div><div class="card-subtitle">গত ${state.chartDays} দিন</div></div>
        <div class="segmented">${[7,14,30].map(d=>`<button data-cd="${d}" class="${state.chartDays===d?'active':''}">${d}d</button>`).join('')}</div>
      </div>
      <div class="chart-container"><canvas id="flowChart"></canvas></div>
    </div>
    <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(280px,1fr));gap:16px">
      <div class="card"><div class="card-header"><div class="card-title">${ico('trendingUp',16)} ${t('top_products')}</div></div>${m.topProducts.length===0?'<p class="empty-state">বিক্রি হয়নি</p>':m.topProducts.map((p,i)=>`<div style="display:flex;justify-content:space-between;padding:10px 0;border-bottom:1px solid var(--border)"><div style="display:flex;gap:8px"><span class="badge gray">${i+1}</span><span class="truncate" style="max-width:170px">${esc(p.name)}</span></div><span class="mono text-emerald fw-700">${esc(money(p.revenue,s))}</span></div>`).join('')}</div>
      <div class="card"><div class="card-header"><div class="card-title">${ico('users',16)} ${t('due_customers')}</div></div>${m.dueList.length===0?'<p class="empty-state">বাকি নেই</p>':m.dueList.slice(0,5).map(c=>`<div style="display:flex;justify-content:space-between;padding:10px 0;border-bottom:1px solid var(--border)"><div><div class="truncate fw-700">${esc(c.name)}</div><div class="fs-11 text-subtle">${c.ageDays} দিন পুরনো ${c.overdue?'· <span class="text-rose">⚠ ওভারডিউ</span>':''}</div></div><span class="mono text-rose fw-700">${esc(money(c.balance,s))}</span></div>`).join('')}</div>
      <div class="card"><div class="card-header"><div class="card-title">${ico('wallet',16)} ${t('expense_cats')}</div></div>${m.expByCat.length===0?'<p class="empty-state">খরচ নেই</p>':m.expByCat.slice(0,5).map(it=>{const p=Math.round(it.amount/m.expTotal*100);return `<div style="margin-bottom:8px"><div class="flex-between fs-12"><span class="truncate">${esc(it.category)}</span><span class="mono text-muted">${esc(money(it.amount,s))}</span></div><div class="progress-track"><div class="progress-fill" style="width:${Math.max(4,p)}%"></div></div></div>`}).join('')}</div>
      <div class="card"><div class="card-header"><div class="card-title">${ico('alert',16)} ${t('stock_alert')}</div></div>${m.lowStock.length===0?'<p class="empty-state">সব ঠিক আছে</p>':m.lowStock.slice(0,5).map(p=>`<div style="display:flex;justify-content:space-between;padding:10px 0;border-bottom:1px solid var(--border)"><span class="truncate">${esc(p.name)}</span><span class="badge rose">${p.stock} ${esc(p.unit)}</span></div>`).join('')}</div>
    </div>
  `;
}
function stat(l,v,i,c='emerald',trend=null){
  let t='';
  if(trend!==null&&Number.isFinite(trend)){
    const up=trend>=0;
    t=`<div class="stat-trend ${up?'text-emerald':'text-rose'}">${ico(up?'arrowUp':'arrowDown',11)} ${Math.abs(trend).toFixed(1)}%</div>`;
  }
  return `<div class="stat-card ${c}"><div class="stat-icon">${ico(i,20)}</div><div class="stat-label">${esc(l)}</div><div class="stat-value">${esc(v)}</div>${t}</div>`;
}

/* ============ POS (আরো প্রফেশনাল) ============ */
function posHtml(m){
  const s=sym();
  const sum=posSummary();
  const prods=state.db.products.filter(p=>{
    if(state.posCategory!=='all'&&p.category!==state.posCategory)return false;
    return matchQ(state.posSearch,[p.name,p.sku,p.category]);
  });
  const custMatch=state.posCustomerPhone?state.db.parties.find(p=>p.type==='customer'&&p.phone===state.posCustomerPhone):null;
  return `
    <div class="pos-layout">
      <div class="card">
        <div class="card-header"><div class="card-title">${ico('cart',18)} পণ্য (${prods.length})</div>
          <div class="fs-11 text-subtle">সার্চ: পণ্যের নাম / SKU</div>
        </div>
        <div class="filters-bar">
          <input placeholder="🔍 পণ্য খুঁজুন..." value="${esc(state.posSearch)}" data-f="posSearch" oninput="window.__setter('posSearch',this.value)" style="flex:1" />
          <select onchange="window.__setter('posCategory',this.value)"><option value="all">সব ক্যাটাগরি</option>${CATEGORIES.map(c=>`<option ${state.posCategory===c?'selected':''}>${esc(c)}</option>`).join('')}</select>
        </div>
        <div class="pos-products">${prods.length===0?'<p class="empty-state" style="grid-column:1/-1">পণ্য নেই</p>':prods.map(p=>{
          const out=p.stock<=0;const low=p.stock>0&&p.stock<=p.minStock;
          return `<button class="product-tile ${out?'out-of-stock':low?'low-stock':''}" data-add-pos="${p.id}" ${out?'disabled':''}>
            <div class="pt-name">${esc(p.name)}</div>
            <div class="pt-stock">${out?'❌ স্টক নেই':low?'⚠ কম স্টক':'✓'} ${p.stock} ${esc(p.unit)}</div>
            <div class="pt-price">${esc(money(p.salePrice,s))}</div>
          </button>`;
        }).join('')}</div>
      </div>
      <div class="card cart-panel">
        <div class="card-header"><div class="card-title">${ico('receipt',18)} ${t('cart')} (${state.posCart.length})</div>
          ${state.posCart.length>0?`<button class="btn btn-ghost btn-sm" id="pos-clear">${ico('trash',12)} ক্লিয়ার</button>`:''}
        </div>
        ${state.posCart.length===0?'<div class="empty-state" style="padding:24px">কার্ট খালি — পণ্য ক্লিক করুন</div>':`
          <div class="cart-items">${state.posCart.map(it=>{
            const p=state.db.products.find(x=>x.id===it.productId);
            return `<div class="cart-item">
              <div style="flex:1;min-width:0">
                <div class="truncate fw-700 fs-12">${esc(p?.name||'')}</div>
                <div class="fs-11 text-subtle mono">${esc(money(it.unitPrice,s))} × ${it.qty} = ${esc(money(it.qty*it.unitPrice,s))}</div>
              </div>
              <div class="qty-controls">
                <button class="qty-btn" data-pos-q="${it.productId}" data-d="-1">−</button>
                <span class="qty-val">${it.qty}</span>
                <button class="qty-btn" data-pos-q="${it.productId}" data-d="1">+</button>
              </div>
            </div>`;
          }).join('')}</div>
        `}
        <div style="border-top:1px solid var(--border);padding-top:12px;display:flex;flex-direction:column;gap:8px">
          <div class="summary-row"><span>${t('subtotal')}</span><span class="mono">${esc(money(sum.subtotal,s))}</span></div>
          <div class="summary-row" style="align-items:center"><span>${t('discount')}</span><input type="number" value="${esc(state.posDiscount)}" data-f="posDiscount" oninput="window.__setter('posDiscount',this.value)" style="width:110px;padding:5px 8px;text-align:right" /></div>
          <div class="summary-row total"><span>${t('total')}</span><span class="mono text-emerald">${esc(money(sum.total,s))}</span></div>
          <div class="pos-customer-section">
            <label class="fs-11 text-subtle fw-700">${t('customer_name')}</label>
            <input placeholder="নাম (ঐচ্ছিক)" value="${esc(state.posCustomerName)}" data-f="posCustomerName" oninput="window.__setter('posCustomerName',this.value)" />
            <label class="fs-11 text-subtle fw-700">${t('phone')}</label>
            <input placeholder="01XXXXXXXXX" value="${esc(state.posCustomerPhone)}" data-f="posCustomerPhone" oninput="window.__setter('posCustomerPhone',this.value)" />
            ${custMatch?`<div class="fs-11 text-emerald" style="margin-top:4px">✓ ${esc(custMatch.name)} — বাকি ${esc(money(custMatch.balance,s))}</div>`:''}
            ${state.posCustomerPhone&&!custMatch?`<button class="btn btn-ghost btn-sm" id="pos-new-cust" style="margin-top:4px">+ নতুন কাস্টমার তৈরি করুন</button>`:''}
          </div>
          <select onchange="window.__setter('posPaymentMethod',this.value)">${Object.entries(PAY).map(([k,v])=>`<option value="${k}" ${state.posPaymentMethod===k?'selected':''}>${v}</option>`).join('')}</select>
          ${state.posPaymentMethod==='partial'?`<input type="number" placeholder="জমা" value="${esc(state.posPaidInput)}" data-f="posPaidInput" oninput="window.__setter('posPaidInput',this.value)" />`:''}
          <div class="summary-row"><span>${t('due')}</span><span class="mono ${sum.due>0?'text-rose':'text-emerald'}">${esc(money(sum.due,s))}</span></div>
          <div class="pos-quick-add">
            <button id="pos-hold">${ico('clock',12)} হোল্ড</button>
            <button id="pos-clear-all">${ico('trash',12)} রিসেট</button>
          </div>
          <div style="display:flex;gap:6px">
            <button class="btn btn-primary" style="flex:1" data-sale="save" ${state.posCart.length===0?'disabled':''}>${ico('check',14)} ${t('complete_sale')}</button>
            <button class="btn btn-secondary btn-icon" data-sale="print" ${state.posCart.length===0?'disabled':''} title="${t('print')}">${ico('printer',14)}</button>
            <button class="btn btn-secondary btn-icon" data-sale="share" ${state.posCart.length===0?'disabled':''} title="${t('share')}">${ico('share',14)}</button>
          </div>
        </div>
      </div>
    </div>
  `;
}
function posSummary(){
  const st=state.posCart.reduce((s,i)=>s+i.qty*i.unitPrice,0);
  const d=Math.max(0,Number(state.posDiscount)||0);
  const t=Math.max(0,st-d);
  let paid=t;
  if(state.posPaymentMethod==='due')paid=0;
  else if(state.posPaymentMethod==='partial')paid=Math.min(t,Math.max(0,Number(state.posPaidInput)||0));
  return{subtotal:st,discount:d,total:t,paid,due:Math.max(0,t-paid)};
}
function addToPos(id){
  const p=state.db.products.find(x=>x.id===id);if(!p)return;
  if(p.stock<=0){notify('error','স্টক নেই');return}
  const ex=state.posCart.find(i=>i.productId===id);
  if(ex){if(ex.qty+1>p.stock){notify('warning','স্টক সীমা');return}ex.qty++}
  else state.posCart.push({productId:id,qty:1,unitPrice:p.salePrice});
  renderMain();
}
function updatePosQty(id,n){
  const p=state.db.products.find(x=>x.id===id);if(!p)return;
  if(n<=0)state.posCart=state.posCart.filter(i=>i.productId!==id);
  else if(n>p.stock){notify('warning',`সর্বোচ্চ ${p.stock}`);return}
  else{const it=state.posCart.find(i=>i.productId===id);if(it)it.qty=n}
  renderMain();
}
async function completeSale(mode='save'){
  if(state.posCart.length===0){notify('warning','কার্ট খালি');return}
  const sum=posSummary();
  if(sum.due>0&&!state.posCustomerName.trim()){notify('warning','বাকির জন্য নাম দিন');return}
  const{dateISO,dateKey:dKey}=parseDT(state.posDateTime);
  const nowIso=new Date().toISOString();
  const inv=`INV-${String(state.db.sales.length+1001)}`;
  let profit=0;
  const items=state.posCart.map(ci=>{
    const p=state.db.products.find(x=>x.id===ci.productId);
    const lt=ci.qty*ci.unitPrice;profit+=(ci.unitPrice-p.purchasePrice)*ci.qty;
    return{productId:p.id,productName:p.name,unit:p.unit,qty:ci.qty,unitPrice:ci.unitPrice,costPrice:p.purchasePrice,lineTotal:lt};
  });profit-=sum.discount;
  const name=state.posCustomerName.trim()||'নগদ ক্রেতা';
  const phone=state.posCustomerPhone.trim();
  const sale={id:uid('sale'),invoiceNo:inv,dateISO,dateKey:dKey,customerName:name,customerPhone:phone,items,subtotal:sum.subtotal,discount:sum.discount,totalAmount:sum.total,paidAmount:sum.paid,dueAmount:sum.due,paymentMethod:state.posPaymentMethod,profit,note:state.posNote.trim(),createdAt:nowIso};
  const next={...state.db};
  let parties=[...state.db.parties];
  if(sum.due>0||phone){
    const exist=phone?parties.find(p=>p.type==='customer'&&p.phone===phone):null;
    if(exist)parties=parties.map(p=>p.id===exist.id?{...p,balance:p.balance+sum.due}:p);
    else parties=[{id:uid('cust'),type:'customer',name,phone,balance:sum.due,createdAt:nowIso,updatedAt:nowIso},...parties];
  }
  next.products=state.db.products.map(p=>{const s=items.find(i=>i.productId===p.id);return s?{...p,stock:Math.max(0,p.stock-s.qty)}:p});
  next.parties=parties;
  next.sales=[sale,...state.db.sales];
  next.activityLog=[{id:uid('act'),timestamp:dateISO,actionType:'sale',title:`বিক্রি ${inv}`,details:`${name} · ${money(sum.total)}`,amount:sum.total},...(state.db.activityLog||[]).slice(0,299)];
  state.posCart=[];state.posDiscount='0';state.posPaidInput='';state.posNote='';state.posPaymentMethod='cash';state.posCustomerName='';state.posCustomerPhone='';state.posDateTime=dtInput();
  await updateDB(()=>next);
  notify('success',`বিক্রি ${inv}`,money(sum.total));
  if(mode==='print')printInvoiceA4(sale);
  if(mode==='share')openShareModal(sale);
}

/* ============ PURCHASE ============ */
function purchaseHtml(m){
  const s=sym();
  const sum=buySum();
  const prods=state.db.products.filter(p=>matchQ(state.buyProductSearch,[p.name,p.sku]));
  return `
    <div class="pos-layout">
      <div class="card">
        <div class="card-header"><div class="card-title">${ico('packagePlus',18)} পণ্য</div></div>
        <div class="filters-bar"><input placeholder="🔍 খুঁজুন..." value="${esc(state.buyProductSearch)}" data-f="buyProductSearch" oninput="window.__setter('buyProductSearch',this.value)" style="flex:1" /></div>
        <div class="pos-products">${prods.map(p=>`<button class="product-tile" data-add-buy="${p.id}"><div class="pt-name">${esc(p.name)}</div><div class="pt-stock">স্টক: ${p.stock}</div><div class="pt-price">${esc(money(p.purchasePrice,s))}</div></button>`).join('')}</div>
      </div>
      <div class="card cart-panel">
        <div class="card-header"><div class="card-title">${ico('clipboard',18)} ক্রয় (${state.buyItems.length})</div></div>
        ${state.buyItems.length===0?'<div class="empty-state" style="padding:24px">তালিকা খালি</div>':`<div class="cart-items">${state.buyItems.map(it=>{const p=state.db.products.find(x=>x.id===it.productId);return `<div class="cart-item"><div style="flex:1"><div class="truncate fw-700 fs-12">${esc(p?.name||'')}</div><div class="fs-11 mono text-subtle">${esc(money(it.unitCost,s))} × ${it.qty}</div></div><div class="qty-controls"><button class="qty-btn" data-buy-q="${it.productId}" data-d="-1">−</button><span class="qty-val">${it.qty}</span><button class="qty-btn" data-buy-q="${it.productId}" data-d="1">+</button></div></div>`}).join('')}</div>`}
        <div style="border-top:1px solid var(--border);padding-top:12px;display:flex;flex-direction:column;gap:8px">
          <div class="summary-row total"><span>মোট</span><span class="mono text-emerald">${esc(money(sum.total,s))}</span></div>
          <select onchange="window.__setter('buyPaymentMethod',this.value)">${Object.entries(PAY).map(([k,v])=>`<option value="${k}" ${state.buyPaymentMethod===k?'selected':''}>${v}</option>`).join('')}</select>
          ${state.buyPaymentMethod==='partial'?`<input type="number" placeholder="পরিশোধ" value="${esc(state.buyPaidInput)}" data-f="buyPaidInput" oninput="window.__setter('buyPaidInput',this.value)" />`:''}
          <div class="summary-row"><span>বাকি</span><span class="mono ${sum.due>0?'text-rose':''}">${esc(money(sum.due,s))}</span></div>
          <input placeholder="সাপ্লায়ারের নাম" value="${esc(state.buySupplierName)}" data-f="buySupplierName" oninput="window.__setter('buySupplierName',this.value)" />
          <input placeholder="মোবাইল" value="${esc(state.buySupplierPhone)}" data-f="buySupplierPhone" oninput="window.__setter('buySupplierPhone',this.value)" />
          <button class="btn btn-primary btn-block" id="complete-purchase" ${state.buyItems.length===0?'disabled':''}>${ico('check',14)} ক্রয় সম্পন্ন</button>
        </div>
      </div>
    </div>
  `;
}
function buySum(){
  const t=state.buyItems.reduce((s,i)=>s+i.qty*i.unitCost,0);
  let paid=t;
  if(state.buyPaymentMethod==='due')paid=0;
  else if(state.buyPaymentMethod==='partial')paid=Math.min(t,Math.max(0,Number(state.buyPaidInput)||0));
  return{total:t,paid,due:Math.max(0,t-paid)};
}
function addToBuy(id){
  const p=state.db.products.find(x=>x.id===id);if(!p)return;
  const ex=state.buyItems.find(i=>i.productId===id);
  if(ex)ex.qty+=10;
  else state.buyItems.push({productId:id,qty:10,unitCost:p.purchasePrice,newSalePrice:p.salePrice});
  renderMain();
}
function updateBuyQty(id,n){
  if(n<=0)state.buyItems=state.buyItems.filter(i=>i.productId!==id);
  else{const it=state.buyItems.find(i=>i.productId===id);if(it)it.qty=n}
  renderMain();
}
async function completePurchase(){
  if(state.buyItems.length===0){notify('warning','তালিকা খালি');return}
  const sum=buySum();
  const{dateISO,dateKey:dKey}=parseDT(state.buyDateTime);
  const nowIso=new Date().toISOString();
  const bill=`PUR-${String(state.db.purchases.length+1001)}`;
  const name=state.buySupplierName.trim()||'সাধারণ';
  const items=state.buyItems.map(bi=>{
    const p=state.db.products.find(x=>x.id===bi.productId);
    return{productId:p.id,productName:p.name,unit:p.unit,qty:bi.qty,unitCost:bi.unitCost,lineTotal:bi.qty*bi.unitCost};
  });
  const pur={id:uid('pur'),billNo:bill,dateISO,dateKey:dKey,supplierName:name,supplierPhone:state.buySupplierPhone.trim(),items,totalAmount:sum.total,paidAmount:sum.paid,dueAmount:sum.due,paymentMethod:state.buyPaymentMethod,note:state.buyNote.trim(),createdAt:nowIso};
  const next={...state.db};
  next.products=state.db.products.map(p=>{const b=state.buyItems.find(bi=>bi.productId===p.id);return b?{...p,stock:p.stock+b.qty,purchasePrice:b.unitCost,salePrice:b.newSalePrice||p.salePrice}:p});
  let parties=[...state.db.parties];
  if(sum.due>0){parties=[{id:uid('sup'),type:'supplier',name,phone:pur.supplierPhone,balance:sum.due,createdAt:nowIso,updatedAt:nowIso},...parties]}
  next.parties=parties;
  next.purchases=[pur,...state.db.purchases];
  next.activityLog=[{id:uid('act'),timestamp:dateISO,actionType:'purchase',title:`ক্রয় ${bill}`,details:`${name} · ${money(sum.total)}`,amount:sum.total},...(state.db.activityLog||[]).slice(0,299)];
  state.buyItems=[];state.buyPaidInput='';state.buyNote='';state.buyPaymentMethod='cash';state.buySupplierName='';state.buySupplierPhone='';
  await updateDB(()=>next);
  notify('success',`ক্রয় ${bill}`);
}

/* ============ PRODUCTS ============ */
function productsHtml(m){
  const s=sym();
  const list=state.db.products.filter(p=>{
    if(state.productCategoryFilter!=='all'&&p.category!==state.productCategoryFilter)return false;
    if(state.productStockFilter==='in'&&p.stock<=0)return false;
    if(state.productStockFilter==='low'&&(p.stock<=0||p.stock>p.minStock))return false;
    if(state.productStockFilter==='out'&&p.stock>0)return false;
    return matchQ(state.productSearch,[p.name,p.sku,p.category]);
  });
  return `
    <div class="card">
      <div class="card-header"><div class="card-title">${ico('boxes',18)} ${t('products')} (${list.length})</div><div style="display:flex;gap:6px"><button class="btn btn-secondary btn-sm" data-export="products">${ico('download',14)} ${t('export')}</button><button class="btn btn-primary btn-sm" id="add-product">${ico('plus',14)} ${t('new')}</button></div></div>
      <div class="filters-bar">
        <input placeholder="🔍 ${t('search')}..." value="${esc(state.productSearch)}" data-f="productSearch" oninput="window.__setter('productSearch',this.value)" />
        <select onchange="window.__setter('productCategoryFilter',this.value)"><option value="all">সব ক্যাটাগরি</option>${CATEGORIES.map(c=>`<option ${state.productCategoryFilter===c?'selected':''}>${esc(c)}</option>`).join('')}</select>
        <select onchange="window.__setter('productStockFilter',this.value)"><option value="all">সব স্টক</option><option value="in" ${state.productStockFilter==='in'?'selected':''}>স্টকে আছে</option><option value="low" ${state.productStockFilter==='low'?'selected':''}>কম স্টক</option><option value="out" ${state.productStockFilter==='out'?'selected':''}>স্টক শেষ</option></select>
      </div>
      <div class="table-wrap"><table class="data"><thead><tr><th>পণ্য</th><th>ক্যাটাগরি</th><th class="text-right">স্টক</th><th class="text-right">ক্রয়</th><th class="text-right">বিক্রয়</th><th>অ্যাকশন</th></tr></thead><tbody>
        ${list.length===0?'<tr><td colspan="6" class="empty-state">পণ্য নেই</td></tr>':list.map(p=>`<tr><td class="fw-700">${esc(p.name)}${p.sku?`<div class="fs-11 text-subtle mono">${esc(p.sku)}</div>`:''}</td><td>${esc(p.category)}</td><td class="text-right mono ${p.stock<=p.minStock?'text-rose':''}">${p.stock} ${esc(p.unit)}</td><td class="text-right mono">${esc(money(p.purchasePrice,s))}</td><td class="text-right mono text-emerald fw-700">${esc(money(p.salePrice,s))}</td><td><button class="btn btn-ghost btn-icon btn-sm" data-edit-prod="${p.id}">${ico('pencil',13)}</button><button class="btn btn-ghost btn-icon btn-sm" data-del-prod="${p.id}" style="color:var(--rose)">${ico('trash',13)}</button></td></tr>`).join('')}
      </tbody></table></div>
    </div>
  `;
}

/* ============ SALES ============ */
function salesHtml(m){
  const s=sym();
  const list=state.db.sales.filter(s2=>{
    if(!matchP(s2.dateKey,state.salesPeriod))return false;
    if(state.salesPayFilter==='cash'&&s2.dueAmount>0)return false;
    if(state.salesPayFilter==='due'&&s2.dueAmount<=0)return false;
    return matchQ(state.salesSearch,[s2.invoiceNo,s2.customerName,s2.customerPhone]);
  });
  return `
    <div class="card">
      <div class="card-header"><div class="card-title">${ico('receipt',18)} ${t('sales')} (${list.length})</div><button class="btn btn-secondary btn-sm" data-export="sales">${ico('download',14)} ${t('export')}</button></div>
      <div class="filters-bar">
        <input placeholder="🔍 ${t('search')}..." value="${esc(state.salesSearch)}" data-f="salesSearch" oninput="window.__setter('salesSearch',this.value)" />
        <select onchange="window.__setter('salesPeriod',this.value)">${PERIODS.map(p=>`<option value="${p.id}" ${state.salesPeriod===p.id?'selected':''}>${p.l}</option>`).join('')}</select>
        <select onchange="window.__setter('salesPayFilter',this.value)"><option value="all">সব পেমেন্ট</option><option value="cash" ${state.salesPayFilter==='cash'?'selected':''}>পরিশোধিত</option><option value="due" ${state.salesPayFilter==='due'?'selected':''}>বাকি</option></select>
      </div>
      <div class="table-wrap"><table class="data"><thead><tr><th>চালান</th><th>ক্রেতা</th><th>তারিখ</th><th class="text-right">মোট</th><th class="text-right">বাকি</th><th>অ্যাকশন</th></tr></thead><tbody>
        ${list.length===0?'<tr><td colspan="6" class="empty-state">বিক্রি নেই</td></tr>':list.map(s2=>`<tr>
          <td class="fw-700">${esc(s2.invoiceNo)}</td>
          <td>${esc(s2.customerName)}${s2.customerPhone?`<div class="fs-11 text-subtle">${esc(s2.customerPhone)}</div>`:''}</td>
          <td class="fs-12">${esc(fmtDate(s2.dateKey))}</td>
          <td class="text-right mono">${esc(money(s2.totalAmount,s))}</td>
          <td class="text-right mono ${s2.dueAmount>0?'text-rose fw-700':''}">${esc(money(s2.dueAmount,s))}</td>
          <td>
            <button class="btn btn-ghost btn-icon btn-sm" data-print-sale="${s2.id}" title="${t('print')}">${ico('printer',13)}</button>
            <button class="btn btn-ghost btn-icon btn-sm" data-share-sale="${s2.id}" title="${t('share')}" style="color:var(--emerald)">${ico('share',13)}</button>
            <button class="btn btn-ghost btn-icon btn-sm" data-del-sale="${s2.id}" style="color:var(--rose)">${ico('trash',13)}</button>
          </td>
        </tr>`).join('')}
      </tbody></table></div>
    </div>
  `;
}
function purchasesHistoryHtml(m){
  const s=sym();
  const list=state.db.purchases.filter(p=>matchP(p.dateKey,state.purchasePeriod)&&matchQ(state.purchaseSearch,[p.billNo,p.supplierName]));
  return `
    <div class="card">
      <div class="card-header"><div class="card-title">${ico('clipboard',18)} ${t('purchase_history')} (${list.length})</div></div>
      <div class="filters-bar"><input placeholder="🔍 ${t('search')}..." value="${esc(state.purchaseSearch)}" data-f="purchaseSearch" oninput="window.__setter('purchaseSearch',this.value)" /></div>
      <div class="table-wrap"><table class="data"><thead><tr><th>বিল</th><th>সাপ্লায়ার</th><th>তারিখ</th><th class="text-right">মোট</th><th class="text-right">বাকি</th></tr></thead><tbody>
        ${list.length===0?'<tr><td colspan="5" class="empty-state">ক্রয় নেই</td></tr>':list.map(p=>`<tr><td class="fw-700">${esc(p.billNo)}</td><td>${esc(p.supplierName)}</td><td class="fs-12">${esc(fmtDate(p.dateKey))}</td><td class="text-right mono">${esc(money(p.totalAmount,s))}</td><td class="text-right mono ${p.dueAmount>0?'text-rose fw-700':''}">${esc(money(p.dueAmount,s))}</td></tr>`).join('')}
      </tbody></table></div>
    </div>
  `;
}

/* ============ PARTIES (উন্নত বাকির হিসাব) ============ */
function partiesHtml(type,m){
  const s=sym();
  const isCust=type==='customer';
  const q=isCust?state.customerSearch:state.supplierSearch;
  const dueOnly=isCust?state.customerDueOnly:state.supplierDueOnly;
  const list=state.db.parties.filter(p=>{
    if(p.type!==type)return false;
    if(dueOnly&&p.balance<=0)return false;
    return matchQ(q,[p.name,p.phone,p.balance]);
  });
  const dueList=list.filter(p=>p.balance>0).map(p=>{
    const sales=state.db.sales.filter(s=>s.customerPhone===p.phone&&s.dueAmount>0).sort((a,b)=>a.dateKey.localeCompare(b.dateKey));
    const oldest=sales[0]?.dateKey||p.createdAt?.slice(0,10)||dateKey();
    const days=daysBetween(oldest,dateKey());
    return{...p,oldestSaleDate:oldest,ageDays:days,overdue:days>30};
  }).sort((a,b)=>b.balance-a.balance);
  const totalDue=list.filter(p=>p.balance>0).reduce((a,b)=>a+b.balance,0);
  const overdueCount=dueList.filter(d=>d.overdue).length;
  const overdueTotal=dueList.filter(d=>d.overdue).reduce((a,b)=>a+b.balance,0);
  return `
    <div class="due-summary">
      <div class="due-summary-item" style="background:var(--rose-soft)">
        <div class="num text-rose">${esc(money(totalDue,s))}</div>
        <div class="lbl">মোট বাকি (${list.filter(p=>p.balance>0).length} জন)</div>
      </div>
      <div class="due-summary-item" style="background:var(--amber-soft)">
        <div class="num text-amber">${esc(money(overdueTotal,s))}</div>
        <div class="lbl">৩০+ দিন পুরনো (${overdueCount} জন)</div>
      </div>
      <div class="due-summary-item" style="background:var(--emerald-soft)">
        <div class="num text-emerald">${list.filter(p=>p.balance<=0).length}</div>
        <div class="lbl">পরিশোধিত</div>
      </div>
    </div>
    <div class="card">
      <div class="card-header"><div class="card-title">${ico(isCust?'users':'truck',18)} ${isCust?t('customers'):t('suppliers')} (${list.length})</div><button class="btn btn-primary btn-sm" data-add-party="${type}">${ico('plus',14)} ${t('new')}</button></div>
      <div class="filters-bar">
        <input placeholder="🔍 ${t('search')}..." value="${esc(q)}" data-f="${isCust?'customerSearch':'supplierSearch'}" oninput="window.__setter('${isCust?'customerSearch':'supplierSearch'}',this.value)" />
        <label style="display:flex;gap:6px;align-items:center;font-size:13px"><input type="checkbox" style="width:auto" ${dueOnly?'checked':''} onchange="window.__setter('${isCust?'customerDueOnly':'supplierDueOnly'}',this.checked)" /> শুধু বাকিদার</label>
      </div>
      ${isCust&&dueList.length>0?`
        <div class="mb-16">
          <div class="fw-700 fs-12 mb-16">${ico('alert',14)} বাকির তালিকা (বয়স অনুযায়ী)</div>
          ${dueList.slice(0,10).map(p=>`
            <div class="due-card ${p.overdue?'overdue':''}" data-due-customer="${p.id}">
              <div class="due-header">
                <div><div class="fw-700">${esc(p.name)}</div><div class="fs-11 text-subtle">${esc(p.phone||'—')}</div></div>
                <div class="due-amount">${esc(money(p.balance,s))}</div>
              </div>
              <div class="due-meta">
                <span>${ico('calendar',11)} ${p.ageDays} দিন পুরনো</span>
                ${p.overdue?`<span class="badge rose">${ico('alert',10)} ওভারডিউ</span>`:`<span class="badge amber">স্বাভাবিক</span>`}
                <span>শেষ বিক্রি: ${esc(fmtDate(p.oldestSaleDate))}</span>
              </div>
              <div style="display:flex;gap:6px;margin-top:8px">
                <button class="btn btn-primary btn-sm" data-settle-party="${p.id}">${ico('handCoins',12)} আদায়</button>
                <button class="btn btn-secondary btn-sm" data-share-due="${p.id}">${ico('share',12)} রিমাইন্ডার</button>
              </div>
            </div>
          `).join('')}
          ${dueList.length>10?`<div class="fs-12 text-subtle" style="text-align:center;padding:8px">আরও ${dueList.length-10} জন — নিচের টেবিলে দেখুন</div>`:''}
        </div>
      `:''}
      <div class="table-wrap"><table class="data"><thead><tr><th>নাম</th><th>মোবাইল</th><th class="text-right">ব্যালেন্স</th><th>অ্যাকশন</th></tr></thead><tbody>
        ${list.length===0?'<tr><td colspan="4" class="empty-state">কোনো রেকর্ড নেই</td></tr>':list.map(p=>`<tr>
          <td class="fw-700">${esc(p.name)}</td>
          <td>${esc(p.phone||'—')}</td>
          <td class="text-right mono ${p.balance>0?'text-rose fw-700':'text-subtle'}">${esc(money(p.balance,s))}</td>
          <td>
            <button class="btn btn-ghost btn-icon btn-sm" data-settle-party="${p.id}" title="আদায়">${ico('handCoins',13)}</button>
            <button class="btn btn-ghost btn-icon btn-sm" data-share-due="${p.id}" title="রিমাইন্ডার" style="color:var(--emerald)">${ico('share',13)}</button>
            <button class="btn btn-ghost btn-icon btn-sm" data-del-party="${p.id}" style="color:var(--rose)">${ico('trash',13)}</button>
          </td>
        </tr>`).join('')}
      </tbody></table></div>
    </div>
  `;
}

/* ============ SETTLEMENTS ============ */
function settlementsHtml(m){
  const s=sym();
  const list=state.db.settlements.filter(st=>matchQ(state.settlementSearch,[st.partyName,st.amount]));
  return `
    <div class="card">
      <div class="card-header"><div class="card-title">${ico('handCoins',18)} ${t('settlements')}</div><button class="btn btn-primary btn-sm" id="add-settlement">${ico('plus',14)} ${t('new')}</button></div>
      <div class="filters-bar"><input placeholder="🔍 ${t('search')}..." value="${esc(state.settlementSearch)}" data-f="settlementSearch" oninput="window.__setter('settlementSearch',this.value)" /></div>
      <div class="table-wrap"><table class="data"><thead><tr><th>ধরন</th><th>পার্টি</th><th>তারিখ</th><th class="text-right">টাকা</th></tr></thead><tbody>
        ${list.length===0?'<tr><td colspan="4" class="empty-state">লেনদেন নেই</td></tr>':list.map(st=>`<tr><td><span class="badge ${st.partyType==='customer'?'emerald':'sky'}">${st.partyType==='customer'?'আদায়':'পরিশোধ'}</span></td><td class="fw-700">${esc(st.partyName)}</td><td class="fs-12">${esc(fmtDate(st.dateKey))}</td><td class="text-right mono fw-700 ${st.partyType==='customer'?'text-emerald':'text-rose'}">${esc(money(st.amount,s))}</td></tr>`).join('')}
      </tbody></table></div>
    </div>
  `;
}

/* ============ EXPENSES ============ */
function expensesHtml(m){
  const s=sym();
  const list=state.db.expenses.filter(e=>matchP(e.dateKey,state.expensePeriod)&&matchQ(state.expenseSearch,[e.title,e.category]));
  return `
    <div class="card">
      <div class="card-header"><div class="card-title">${ico('wallet',18)} ${t('expenses')} (${list.length})</div><button class="btn btn-primary btn-sm" id="add-expense">${ico('plus',14)} ${t('new')}</button></div>
      <div class="filters-bar"><input placeholder="🔍 ${t('search')}..." value="${esc(state.expenseSearch)}" data-f="expenseSearch" oninput="window.__setter('expenseSearch',this.value)" /></div>
      <div class="table-wrap"><table class="data"><thead><tr><th>শিরোনাম</th><th>খাত</th><th>তারিখ</th><th class="text-right">টাকা</th><th>অ্যাকশন</th></tr></thead><tbody>
        ${list.length===0?'<tr><td colspan="5" class="empty-state">খরচ নেই</td></tr>':list.map(e=>`<tr><td class="fw-700">${esc(e.title)}</td><td><span class="badge gray">${esc(e.category)}</span></td><td class="fs-12">${esc(fmtDate(e.dateKey))}</td><td class="text-right mono text-rose fw-700">${esc(money(e.amount,s))}</td><td><button class="btn btn-ghost btn-icon btn-sm" data-del-exp="${e.id}" style="color:var(--rose)">${ico('trash',13)}</button></td></tr>`).join('')}
      </tbody></table></div>
    </div>
  `;
}

/* ============ CALCULATOR ============ */
function calculatorHtml(){
  return `
    <div class="calc-wrap">
      <div>
        <div class="card">
          <div class="card-header"><div class="card-title">${ico('calculator',18)} ${t('calculator')}</div></div>
          <div class="calc-screen"><div class="calc-expr" id="calc-expr">${esc(state.calcExpr)}</div><div class="calc-result" id="calc-result">${esc(state.calcResult)}</div></div>
          <div class="calc-keys">
            ${['C','⌫','%','÷','7','8','9','×','4','5','6','−','1','2','3','+','0','.','='].map(k=>{
              const cls=k==='='?'eq':k==='C'?'del':k==='⌫'?'del':['÷','×','−','+','%'].includes(k)?'op':'';
              return `<button class="calc-key ${cls} ${k==='0'?'wide':''}" data-ckey="${k}">${k}</button>`;
            }).join('')}
          </div>
        </div>
      </div>
      <div class="card">
        <div class="card-header"><div class="card-title">${ico('clock',16)} ইতিহাস</div><button class="btn btn-ghost btn-sm" id="calc-clear-hist">${ico('trash',12)}</button></div>
        <div class="calc-history">${state.calcHistory.length===0?'<p class="empty-state">ইতিহাস নেই</p>':state.calcHistory.map((h,i)=>`<div class="calc-hist-item" data-hist="${i}"><div class="fs-11 text-subtle mono">${esc(h.expr)}</div><div class="fw-700 mono">= ${esc(h.result)}</div></div>`).join('')}</div>
      </div>
    </div>
  `;
}

/* ============ REPORTS ============ */
function reportsHtml(m){
  const s=sym();
  const period=state.reportPeriod;
  const sales=state.db.sales.filter(x=>matchP(x.dateKey,period));
  const purchases=state.db.purchases.filter(x=>matchP(x.dateKey,period));
  const expenses=state.db.expenses.filter(x=>matchP(x.dateKey,period));
  const totalSales=sales.reduce((a,b)=>a+b.totalAmount,0);
  const totalProfit=sales.reduce((a,b)=>a+b.profit,0);
  const totalPur=purchases.reduce((a,b)=>a+b.totalAmount,0);
  const totalExp=expenses.reduce((a,b)=>a+b.amount,0);
  return `
    <div class="card mb-16">
      <div class="card-header"><div class="card-title">${ico('pieChart',18)} ${t('reports')}</div>
        <div class="segmented">${PERIODS.map(p=>`<button data-rp="${p.id}" class="${period===p.id?'active':''}">${p.l}</button>`).join('')}</div>
      </div>
      <div class="stats-grid">
        ${stat('মোট বিক্রি',money(totalSales,s),'cart','emerald')}
        ${stat('মোট লাভ',money(totalProfit,s),'trendingUp','sky')}
        ${stat('মোট ক্রয়',money(totalPur,s),'packagePlus','violet')}
        ${stat('মোট খরচ',money(totalExp,s),'wallet','rose')}
      </div>
      <div class="chart-container"><canvas id="reportChart"></canvas></div>
      <div class="card" style="background:var(--grad);color:#fff;border:none;margin-top:16px">
        <div class="fs-12" style="opacity:.85">নিট লাভ (বিক্রি লাভ − খরচ)</div>
        <div style="font-size:28px;font-weight:800;font-family:var(--mono)">${esc(money(totalProfit-totalExp,s))}</div>
      </div>
    </div>
    <div class="card">
      <div class="card-header"><div class="card-title">${ico('download',16)} ডেটা এক্সপোর্ট</div></div>
      <div style="display:flex;gap:8px;flex-wrap:wrap">
        <button class="btn btn-secondary" data-export="products">${ico('download',14)} পণ্য (CSV)</button>
        <button class="btn btn-secondary" data-export="sales">${ico('download',14)} বিক্রি (CSV)</button>
        <button class="btn btn-secondary" data-export="purchases">${ico('download',14)} ক্রয় (CSV)</button>
        <button class="btn btn-secondary" data-export="expenses">${ico('download',14)} খরচ (CSV)</button>
        <button class="btn btn-primary" data-export="backup">${ico('save',14)} ব্যাকআপ (JSON)</button>
      </div>
    </div>
  `;
}

/* ============ TIMELINE / TRASH ============ */
function timelineHtml(){
  const list=(state.db.activityLog||[]).filter(a=>matchQ(state.timelineSearch,[a.title,a.details]));
  return `
    <div class="card">
      <div class="card-header"><div class="card-title">${ico('clock',18)} ${t('timeline')} (${list.length})</div></div>
      <div class="filters-bar"><input placeholder="🔍 ${t('search')}..." value="${esc(state.timelineSearch)}" data-f="timelineSearch" oninput="window.__setter('timelineSearch',this.value)" /></div>
      ${list.length===0?'<p class="empty-state">কোনো কার্যক্রম নেই</p>':list.map(a=>`<div style="display:flex;gap:12px;padding:12px 0;border-bottom:1px solid var(--border)"><div style="width:36px;height:36px;border-radius:10px;background:var(--surface-muted);display:grid;place-items:center;flex-shrink:0">${ico(a.actionType==='sale'?'receipt':a.actionType==='purchase'?'packagePlus':'clock',16)}</div><div style="flex:1;min-width:0"><div class="fw-700">${esc(a.title)}</div><div class="fs-12 text-subtle truncate">${esc(a.details||'')}</div><div class="fs-11 text-subtle">${esc(fmtDT(a.timestamp))}</div></div>${a.amount?`<div class="mono fw-700 text-emerald">${esc(money(a.amount))}</div>`:''}</div>`).join('')}
    </div>
  `;
}
function trashHtml(){
  const list=(state.db.trash||[]).filter(t=>matchQ(state.trashSearch,[t.name,t.type]));
  return `
    <div class="card">
      <div class="card-header"><div class="card-title">${ico('trash',18)} ${t('trash')} (${list.length})</div><button class="btn btn-danger btn-sm" id="empty-trash">${ico('trash',14)} সব মুছুন</button></div>
      ${list.length===0?'<p class="empty-state">রিসাইকেল বিন খালি</p>':`<div class="table-wrap"><table class="data"><thead><tr><th>ধরন</th><th>নাম</th><th>মুছার তারিখ</th><th>অ্যাকশন</th></tr></thead><tbody>${list.map(t=>`<tr><td><span class="badge gray">${esc(t.type)}</span></td><td>${esc(t.name)}</td><td class="fs-12">${esc(fmtDate(t.deletedAt))}</td><td><button class="btn btn-ghost btn-sm" data-restore="${t.id}">${ico('check',12)} ফিরিয়ে আনুন</button></td></tr>`).join('')}</tbody></table></div>`}
    </div>
  `;
}

/* ============ SETTINGS ============ */
function settingsHtml(m){
  const s=state.db.settings;
  const curr=state.db.settings.currencyCode||'BDT';
  return `
    <div class="card mb-16">
      <div class="card-header"><div class="card-title">${ico('settings',18)} দোকানের তথ্য</div></div>
      <div class="form-grid">
        <div class="form-row"><label>দোকানের নাম</label><input value="${esc(s.shopName)}" oninput="window.__setting('shopName',this.value)" /></div>
        <div class="form-row"><label>সাবটাইটেল</label><input value="${esc(s.shopSubtitle)}" oninput="window.__setting('shopSubtitle',this.value)" /></div>
        <div class="form-row"><label>মোবাইল</label><input value="${esc(s.phone)}" oninput="window.__setting('phone',this.value)" /></div>
        <div class="form-row"><label>ঠিকানা</label><input value="${esc(s.address)}" oninput="window.__setting('address',this.value)" /></div>
        <div class="form-row"><label>কম স্টক সীমা</label><input type="number" value="${esc(s.lowStockDefault)}" oninput="window.__setting('lowStockDefault',this.value)" /></div>
      </div>
    </div>
    <div class="card mb-16">
      <div class="card-header"><div class="card-title">${ico('globe',18)} মুদ্রা (Multi-Currency)</div></div>
      <div class="form-row">
        <label>মুদ্রা নির্বাচন করুন</label>
        <select onchange="window.__setCurrency(this.value)">
          ${CURRENCIES.map(c=>`<option value="${c.code}" ${curr===c.code?'selected':''}>${c.symbol} — ${esc(c.name)}</option>`).join('')}
        </select>
      </div>
    </div>
    <div class="card mb-16">
      <div class="card-header"><div class="card-title">${ico('bell',18)} নোটিফিকেশন</div></div>
      <p class="fs-12 text-subtle" style="margin-bottom:12px">স্টক কম হলে ব্রাউজার নোটিফিকেশন পাবেন।</p>
      <button class="btn ${s.notifications?'btn-secondary':'btn-primary'}" id="request-notif">${ico('bell',14)} ${s.notifications?'নোটিফিকেশন চালু আছে':'নোটিফিকেশন চালু করুন'}</button>
      ${s.notifications?`<button class="btn btn-ghost" style="margin-left:8px" id="test-notif">${ico('bell',14)} টেস্ট</button>`:''}
    </div>
    <div class="card mb-16">
      <div class="card-header"><div class="card-title">${ico('downloadCloud',18)} অটো ব্যাকআপ</div></div>
      <p class="fs-12 text-subtle" style="margin-bottom:12px">প্রতি ৭ দিনে স্বয়ংক্রিয়ভাবে ব্যাকআপ ডাউনলোড হবে।</p>
      <label style="display:flex;gap:8px;align-items:center;font-size:13px;cursor:pointer">
        <input type="checkbox" style="width:auto" ${s.autoBackup?'checked':''} onchange="window.__setting('autoBackup',this.checked)" />
        <span>অটো ব্যাকআপ সক্রিয় করুন</span>
      </label>
      ${s.lastBackup?`<div class="fs-11 text-subtle" style="margin-top:8px">সর্বশেষ ব্যাকআপ: ${esc(fmtDate(s.lastBackup))}</div>`:''}
    </div>
    <div class="card">
      <div class="card-header"><div class="card-title">${ico('database',18)} ডেটা</div></div>
      <div style="display:flex;gap:8px;flex-wrap:wrap">
        <button class="btn btn-secondary" data-export="backup">${ico('download',14)} ব্যাকআপ ডাউনলোড</button>
        <button class="btn btn-secondary" id="restore-backup">${ico('upload',14)} রিস্টোর</button>
        <button class="btn btn-danger" id="wipe-data">${ico('trash',14)} সব ডেটা মুছুন</button>
      </div>
      <input type="file" id="restore-file" accept=".json" style="display:none" />
    </div>
  `;
}

/* ============ ADMIN ============ */
function adminDashboardHtml(m){
  return `
    <div class="card mb-16">
      <div class="card-header"><div class="card-title">${ico('shield',18)} ${t('admin_dashboard')}</div></div>
      <div class="admin-stat">
        <div><div class="fs-11 text-subtle">মোট ইউজার</div><div style="font-size:22px;font-weight:800" class="mono">${state.adminUsers.length}</div></div>
        <div><div class="fs-11 text-subtle">আজ অ্যাক্টিভ</div><div style="font-size:22px;font-weight:800" class="mono">${state.adminUsers.filter(u=>u.data?.sales?.some(s=>s.dateKey===dateKey())).length}</div></div>
        <div><div class="fs-11 text-subtle">ব্যান করা</div><div style="font-size:22px;font-weight:800" class="mono text-rose">${state.adminUsers.filter(u=>u.profile?.banned).length}</div></div>
      </div>
    </div>
  `;
}
function adminUsersHtml(){
  if(state.adminLoading)return `<div class="card"><div class="card-title">${ico('users2',18)} ${t('admin_users')}</div><p class="empty-state">লোড হচ্ছে...</p></div>`;
  const q=state.adminSearch.toLowerCase();
  const list=state.adminUsers.filter(u=>{
    if(!q)return true;
    return (u.profile?.email||'').toLowerCase().includes(q)||(u.profile?.name||'').toLowerCase().includes(q)||(u.uid||'').toLowerCase().includes(q);
  });
  return `
    <div class="card">
      <div class="card-header"><div class="card-title">${ico('users2',18)} ${t('admin_users')} (${list.length})</div><button class="btn btn-secondary btn-sm" id="admin-refresh">${ico('rotateCcw',14)} রিফ্রেশ</button></div>
      <div class="filters-bar"><input placeholder="🔍 ইমেইল/নাম/UID..." value="${esc(state.adminSearch)}" oninput="window.__adminSearch(this.value)" /></div>
      ${list.length===0?'<p class="empty-state">ইউজার পাওয়া যায়নি</p>':list.map(u=>`<div class="admin-user-row">
        <div style="flex:1;min-width:200px">
          <div class="fw-700">${esc(u.profile?.name||'নাম নেই')} ${u.profile?.banned?'<span class="badge rose">ব্যান</span>':''} ${u.profile?.role==='admin'?'<span class="badge violet">অ্যাডমিন</span>':''}</div>
          <div class="fs-12 text-subtle">${esc(u.profile?.email||'—')}</div>
          <div class="fs-11 text-subtle mono">UID: ${esc(u.uid)}</div>
        </div>
        <div style="display:flex;gap:6px;flex-wrap:wrap">
          <button class="btn btn-ghost btn-sm" data-admin-view="${u.uid}">${ico('database',12)} ডেটা</button>
          ${u.profile?.banned?`<button class="btn btn-secondary btn-sm" data-admin-unban="${u.uid}">${ico('check',12)} আনব্যান</button>`:`<button class="btn btn-danger btn-sm" data-admin-ban="${u.uid}">${ico('ban',12)} ব্যান</button>`}
        </div>
      </div>`).join('')}
    </div>
  `;
}
function adminDataHtml(){
  if(!state.adminSelectedUser)return `<div class="card"><div class="card-header"><div class="card-title">${ico('database',18)} ${t('admin_data')}</div></div><p class="empty-state">ইউজার সিলেক্ট করুন</p></div>`;
  const u=state.adminSelectedUser;const d=state.adminUserData;
  if(!d)return `<div class="card"><div class="card-title">${ico('database',18)} ডেটা</div><p class="empty-state">লোড হচ্ছে...</p></div>`;
  const stats=[
    ['পণ্য',d.products?.length||0],['বিক্রি',d.sales?.length||0],['ক্রয়',d.purchases?.length||0],
    ['খরচ',d.expenses?.length||0],['কাস্টমার',(d.parties||[]).filter(p=>p.type==='customer').length],['সাপ্লায়ার',(d.parties||[]).filter(p=>p.type==='supplier').length],
  ];
  const totalSales=(d.sales||[]).reduce((a,b)=>a+b.totalAmount,0);
  return `
    <div class="card mb-16">
      <div class="card-header"><div class="card-title">${ico('database',18)} ${esc(u.profile?.name||u.uid)}</div><button class="btn btn-ghost btn-sm" id="admin-back-users">${ico('rotateCcw',12)} ফিরুন</button></div>
      <div class="fs-12 text-subtle" style="margin-bottom:12px">${esc(u.profile?.email||'')} · UID: ${esc(u.uid)}</div>
      <div class="admin-stat">${stats.map(([l,v])=>`<div><div class="fs-11 text-subtle">${l}</div><div class="fw-700 mono" style="font-size:18px">${v}</div></div>`).join('')}</div>
      <div class="card" style="background:var(--grad);color:#fff;border:none"><div class="fs-12" style="opacity:.85">মোট বিক্রি</div><div style="font-size:24px;font-weight:800" class="mono">${esc(money(totalSales))}</div></div>
    </div>
    <div class="card"><div class="card-header"><div class="card-title">${ico('fileText',16)} সম্পূর্ণ ডেটা (JSON)</div></div>
      <pre style="background:var(--surface-muted);border-radius:10px;padding:14px;font-size:11px;overflow:auto;max-height:400px" class="mono">${esc(JSON.stringify(d,null,2).slice(0,5000))}${JSON.stringify(d,null,2).length>5000?'\n... (truncated)':''}</pre>
    </div>
  `;
}
async function loadAdminUsers(){
  if(!state.isAdmin||!firebaseReady)return;
  state.adminLoading=true;
  try{
    const usersSnap=await get(ref(rtdb,'users'));
    if(!usersSnap.exists()){state.adminUsers=[];state.adminLoading=false;return}
    const val=usersSnap.val();const arr=[];
    for(const [uid,data] of Object.entries(val))arr.push({uid,profile:data.profile||{},data:data.data||{}});
    state.adminUsers=arr;
  }catch(e){console.error(e);notify('error','ইউজার লোড হয়নি')}
  state.adminLoading=false;renderMain();
}
async function loadAdminUserData(uid){
  try{const snap=await get(ref(rtdb,`users/${uid}/data`));state.adminUserData=snap.exists()?snap.val():null;renderMain()}
  catch(e){notify('error','ডেটা লোড হয়নি')}
}
async function adminBanUser(uid,banned){
  try{await update(ref(rtdb,`users/${uid}/profile`),{banned});notify('success',banned?'ব্যান':'আনব্যান');await loadAdminUsers()}
  catch(e){notify('error','ব্যর্থ',e.message)}
}

/* ============ A4 INVOICE + SHARE ============ */
function a4InvoiceHtml(sale){
  const s=state.db.settings;const sym2=s.currencySymbol||'৳';
  return `
    <div class="a4-invoice">
      <div class="inv-header">
        <div>
          <div class="inv-shop-name">${esc(s.shopName)}</div>
          <div class="inv-shop-meta">${esc(s.shopSubtitle||'')}${s.phone?'<br>📞 '+esc(s.phone):''}${s.address?'<br>📍 '+esc(s.address):''}</div>
        </div>
        <div>
          <div class="inv-title">INVOICE</div>
          <div class="inv-number">#${esc(sale.invoiceNo)}</div>
          <div class="inv-number">${esc(fmtDate(sale.dateKey))}</div>
        </div>
      </div>
      <div class="inv-billto">
        <div class="box">
          <div class="box-title">ক্রেতা / Bill To</div>
          <div style="font-weight:700;font-size:15px">${esc(sale.customerName)}</div>
          ${sale.customerPhone?`<div style="font-size:12px;color:#666">📞 ${esc(sale.customerPhone)}</div>`:''}
        </div>
        <div class="box">
          <div class="box-title">পেমেন্ট / Payment</div>
          <div style="font-size:13px">${esc(PAY[sale.paymentMethod]||sale.paymentMethod)}</div>
          <div style="font-size:12px;color:#666">পরিশোধ: ${esc(money(sale.paidAmount,sym2))}</div>
        </div>
      </div>
      <table>
        <thead><tr><th>#</th><th>পণ্য</th><th>পরিমাণ</th><th>দর</th><th style="text-align:right">মোট</th></tr></thead>
        <tbody>
          ${sale.items.map((it,i)=>`<tr>
            <td>${i+1}</td>
            <td><strong>${esc(it.productName)}</strong></td>
            <td>${it.qty} ${esc(it.unit)}</td>
            <td>${money(it.unitPrice,sym2)}</td>
            <td style="text-align:right"><strong>${money(it.lineTotal,sym2)}</strong></td>
          </tr>`).join('')}
        </tbody>
      </table>
      <div class="inv-totals">
        <div class="row"><span>উপমোট</span><span>${money(sale.subtotal,sym2)}</span></div>
        ${sale.discount>0?`<div class="row"><span>ছাড়</span><span>− ${money(sale.discount,sym2)}</span></div>`:''}
        <div class="row grand"><span>সর্বমোট</span><span>${money(sale.totalAmount,sym2)}</span></div>
        <div class="row"><span>পরিশোধিত</span><span>${money(sale.paidAmount,sym2)}</span></div>
        ${sale.dueAmount>0?`<div class="row due"><span>বাকি</span><span>${money(sale.dueAmount,sym2)}</span></div>`:''}
      </div>
      ${sale.note?`<div class="inv-note"><strong>নোট:</strong> ${esc(sale.note)}</div>`:''}
      <div class="inv-footer">
        <div><strong>ধন্যবাদ!</strong><br>আবার আসবেন 🌸</div>
        <div class="signature"><div class="sig-line">স্বাক্ষর</div></div>
      </div>
    </div>
  `;
}
function printInvoiceA4(sale){
  const root=document.getElementById('print-root');if(!root){notify('error','প্রিন্ট রুট নেই');return}
  root.innerHTML=a4InvoiceHtml(sale);
  setTimeout(()=>window.print(),120);
}

function saleToText(sale){
  const s=state.db.settings;const sym2=s.currencySymbol||'৳';
  let txt=`🧾 *${s.shopName}*\n`;
  if(s.phone)txt+=`📞 ${s.phone}\n`;
  if(s.address)txt+=`📍 ${s.address}\n`;
  txt+=`\n━━━━━━━━━━━━━━━━━━\n`;
  txt+=`📄 চালান: ${sale.invoiceNo}\n`;
  txt+=`📅 তারিখ: ${fmtDate(sale.dateKey)}\n`;
  txt+=`👤 ক্রেতা: ${sale.customerName}\n`;
  if(sale.customerPhone)txt+=`📱 ${sale.customerPhone}\n`;
  txt+=`━━━━━━━━━━━━━━━━━━\n\n`;
  txt+=`*পণ্যের তালিকা:*\n`;
  sale.items.forEach((it,i)=>{
    txt+=`${i+1}. ${it.productName}\n   ${it.qty} ${it.unit} × ${money(it.unitPrice,sym2)} = *${money(it.lineTotal,sym2)}*\n`;
  });
  txt+=`\n━━━━━━━━━━━━━━━━━━\n`;
  txt+=`উপমোট: ${money(sale.subtotal,sym2)}\n`;
  if(sale.discount>0)txt+=`ছাড়: − ${money(sale.discount,sym2)}\n`;
  txt+=`*সর্বমোট: ${money(sale.totalAmount,sym2)}*\n`;
  txt+=`পরিশোধিত: ${money(sale.paidAmount,sym2)}\n`;
  if(sale.dueAmount>0)txt+=`*⚠ বাকি: ${money(sale.dueAmount,sym2)}*\n`;
  txt+=`\nপেমেন্ট: ${PAY[sale.paymentMethod]||sale.paymentMethod}\n`;
  if(sale.note)txt+=`নোট: ${sale.note}\n`;
  txt+=`\nধন্যবাদ! আবার আসবেন 🌸`;
  return txt;
}

function dueReminderText(party){
  const s=state.db.settings;const sym2=s.currencySymbol||'৳';
  const sales=state.db.sales.filter(x=>x.customerPhone===party.phone&&x.dueAmount>0).sort((a,b)=>a.dateKey.localeCompare(b.dateKey));
  const oldest=sales[0]?.dateKey||dateKey();
  const days=daysBetween(oldest,dateKey());
  let txt=`🔔 *বাকি রিমাইন্ডার*\n\n`;
  txt+=`প্রিয় ${party.name},\n\n`;
  txt+=`আপনার কাছে আমাদের দোকানে *${money(party.balance,sym2)}* বাকি রয়েছে।\n`;
  if(days>0)txt+=`বাকিটি প্রায় ${days} দিন পুরনো।\n`;
  txt+=`\nঅনুগ্রহ করে দ্রুত পরিশোধ করুন।\n\n`;
  txt+=`📞 যোগাযোগ: ${s.phone||'—'}\n`;
  txt+=`🏪 ${s.shopName}`;
  return txt;
}

function openShareModal(sale){
  const s=sym();
  const text=saleToText(sale);
  const html=`
    <div class="modal-header"><div class="modal-title">${ico('share',18)} ${t('share')}</div><button class="btn btn-ghost btn-icon" id="modal-close">${ico('x',18)}</button></div>
    <div class="modal-body">
      <div class="fs-12 text-subtle" style="margin-bottom:12px">${sale.invoiceNo} — ${sale.customerName} · ${money(sale.totalAmount,s)}</div>
      <div class="share-menu">
        <button class="share-btn" onclick="window.__share('whatsapp',${JSON.stringify(sale.id)})"><div class="si wa">${ico('whatsapp',20)}</div><div><div class="fw-700">WhatsApp</div><div class="fs-11 text-subtle">হোয়াটসঅ্যাপে পাঠান</div></div></button>
        <button class="share-btn" onclick="window.__share('sms',${JSON.stringify(sale.id)})"><div class="si sms">${ico('sms',20)}</div><div><div class="fw-700">SMS</div><div class="fs-11 text-subtle">মেসেজে পাঠান</div></div></button>
        <button class="share-btn" onclick="window.__share('copy',${JSON.stringify(sale.id)})"><div class="si copy">${ico('copy',20)}</div><div><div class="fw-700">টেক্সট কপি</div><div class="fs-11 text-subtle">ক্লিপবোর্ডে কপি</div></div></button>
        <button class="share-btn" onclick="window.__share('pdf',${JSON.stringify(sale.id)})"><div class="si pdf">${ico('printer',20)}</div><div><div class="fw-700">PDF / প্রিন্ট</div><div class="fs-11 text-subtle">A4 ইনভয়েস প্রিন্ট</div></div></button>
        <button class="share-btn" onclick="window.__share('native',${JSON.stringify(sale.id)})"><div class="si text">${ico('share',20)}</div><div><div class="fw-700">অন্যান্য</div><div class="fs-11 text-subtle">শেয়ার মেনু (মোবাইল)</div></div></button>
      </div>
      <div style="margin-top:16px">
        <div class="fs-11 text-subtle fw-700" style="margin-bottom:6px">প্রিভিউ:</div>
        <pre style="background:var(--surface-muted);border-radius:10px;padding:12px;font-size:11px;white-space:pre-wrap;max-height:200px;overflow:auto">${esc(text)}</pre>
      </div>
    </div>
  `;
  openModal(html);
}
function openDueReminderModal(party){
  const text=dueReminderText(party);
  openModal(`
    <div class="modal-header"><div class="modal-title">${ico('share',18)} রিমাইন্ডার</div><button class="btn btn-ghost btn-icon" id="modal-close">${ico('x',18)}</button></div>
    <div class="modal-body">
      <div class="fs-12 text-subtle" style="margin-bottom:12px">${party.name} — বাকি ${money(party.balance)}</div>
      <div class="share-menu">
        <button class="share-btn" onclick="window.__shareDue('whatsapp',${JSON.stringify(party.id)})"><div class="si wa">${ico('whatsapp',20)}</div><div><div class="fw-700">WhatsApp</div><div class="fs-11 text-subtle">${esc(party.phone||'—')}</div></div></button>
        <button class="share-btn" onclick="window.__shareDue('sms',${JSON.stringify(party.id)})"><div class="si sms">${ico('sms',20)}</div><div><div class="fw-700">SMS</div><div class="fs-11 text-subtle">${esc(party.phone||'—')}</div></div></button>
        <button class="share-btn" onclick="window.__shareDue('copy',${JSON.stringify(party.id)})"><div class="si copy">${ico('copy',20)}</div><div><div class="fw-700">টেক্সট কপি</div><div class="fs-11 text-subtle">ক্লিপবোর্ডে কপি</div></div></button>
      </div>
      <div style="margin-top:16px">
        <pre style="background:var(--surface-muted);border-radius:10px;padding:12px;font-size:11px;white-space:pre-wrap">${esc(text)}</pre>
      </div>
    </div>
  `);
}

window.__share=async(type,saleId)=>{
  const sale=state.db.sales.find(s=>s.id===saleId);if(!sale)return;
  const text=saleToText(sale);
  const phone=sale.customerPhone?String(sale.customerPhone).replace(/[^0-9]/g,''):'';
  if(type==='whatsapp'){
    const waPhone=phone?(phone.startsWith('0')?'880'+phone.slice(1):phone):'';
    const url=waPhone?`https://wa.me/${waPhone}?text=${encodeURIComponent(text)}`:`https://wa.me/?text=${encodeURIComponent(text)}`;
    window.open(url,'_blank');closeModal();
  }
  else if(type==='sms'){
    const url=phone?`sms:${phone}?body=${encodeURIComponent(text)}`:`sms:?body=${encodeURIComponent(text)}`;
    window.location.href=url;closeModal();
  }
  else if(type==='copy'){
    try{await navigator.clipboard.writeText(text);notify('success','কপি হয়েছে')}catch{notify('error','কপি ব্যর্থ')}
    closeModal();
  }
  else if(type==='pdf'){printInvoiceA4(sale);closeModal()}
  else if(type==='native'){
    if(navigator.share){try{await navigator.share({title:`চালান ${sale.invoiceNo}`,text});closeModal()}catch{}}
    else notify('info','এই ব্রাউজারে share নেই — কপি ব্যবহার করুন');
  }
};
window.__shareDue=async(type,partyId)=>{
  const party=state.db.parties.find(p=>p.id===partyId);if(!party)return;
  const text=dueReminderText(party);
  const phone=party.phone?String(party.phone).replace(/[^0-9]/g,''):'';
  if(type==='whatsapp'){
    const waPhone=phone?(phone.startsWith('0')?'880'+phone.slice(1):phone):'';
    const url=waPhone?`https://wa.me/${waPhone}?text=${encodeURIComponent(text)}`:`https://wa.me/?text=${encodeURIComponent(text)}`;
    window.open(url,'_blank');closeModal();
  } else if(type==='sms'){
    const url=phone?`sms:${phone}?body=${encodeURIComponent(text)}`:`sms:?body=${encodeURIComponent(text)}`;
    window.location.href=url;closeModal();
  } else if(type==='copy'){
    try{await navigator.clipboard.writeText(text);notify('success','কপি হয়েছে')}catch{notify('error','কপি ব্যর্থ')}
    closeModal();
  }
};

/* ============ HANDLERS ============ */
function attachHandlers(){
  window.__setter=(k,v)=>{state[k]=v;renderMain()};
  window.__setting=(k,v)=>{const val=k==='lowStockDefault'?Number(v)||5:v;updateDB(p=>({...p,settings:{...p.settings,[k]:val}}))};
  window.__setCurrency=(code)=>{const c=CURRENCIES.find(x=>x.code===code);if(!c)return;updateDB(p=>({...p,settings:{...p.settings,currencyCode:c.code,currencySymbol:c.symbol}}));notify('success','মুদ্রা পরিবর্তন হয়েছে')};
  window.__adminSearch=(v)=>{state.adminSearch=v;renderMain()};

  document.querySelectorAll('[data-cd]').forEach(b=>{b.onclick=()=>{state.chartDays=Number(b.dataset.cd);renderMain()}});
  document.querySelectorAll('[data-rp]').forEach(b=>{b.onclick=()=>{state.reportPeriod=b.dataset.rp;renderMain()}});
  document.querySelectorAll('[data-export]').forEach(b=>{b.onclick=()=>handleExport(b.dataset.export)});

  document.querySelectorAll('[data-add-pos]').forEach(b=>{b.onclick=()=>addToPos(b.dataset.addPos)});
  document.querySelectorAll('[data-pos-q]').forEach(b=>{b.onclick=()=>{const id=b.dataset.posQ;const d=Number(b.dataset.d);const it=state.posCart.find(i=>i.productId===id);if(it)updatePosQty(id,it.qty+d)}});
  document.querySelectorAll('[data-sale]').forEach(b=>{b.onclick=()=>completeSale(b.dataset.sale)});
  const posClear=document.getElementById('pos-clear');if(posClear)posClear.onclick=()=>{state.posCart=[];renderMain()};
  const posClearAll=document.getElementById('pos-clear-all');if(posClearAll)posClearAll.onclick=()=>{state.posCart=[];state.posDiscount='0';state.posPaidInput='';state.posNote='';state.posCustomerName='';state.posCustomerPhone='';state.posPaymentMethod='cash';renderMain()};
  const posNewCust=document.getElementById('pos-new-cust');if(posNewCust)posNewCust.onclick=()=>{
    openPartyModal('customer');
  };

  document.querySelectorAll('[data-add-buy]').forEach(b=>{b.onclick=()=>addToBuy(b.dataset.addBuy)});
  document.querySelectorAll('[data-buy-q]').forEach(b=>{b.onclick=()=>{const id=b.dataset.buyQ;const d=Number(b.dataset.d);const it=state.buyItems.find(i=>i.productId===id);if(it)updateBuyQty(id,it.qty+d)}});
  const cp=document.getElementById('complete-purchase');if(cp)cp.onclick=completePurchase;

  const ap=document.getElementById('add-product');if(ap)ap.onclick=()=>openProductModal();
  document.querySelectorAll('[data-edit-prod]').forEach(b=>{b.onclick=()=>openProductModal(b.dataset.editProd)});
  document.querySelectorAll('[data-del-prod]').forEach(b=>{b.onclick=()=>{if(confirm('পণ্যটি মুছবেন?'))deleteProduct(b.dataset.delProd)}});

  document.querySelectorAll('[data-print-sale]').forEach(b=>{b.onclick=()=>{const s=state.db.sales.find(x=>x.id===b.dataset.printSale);if(s)printInvoiceA4(s)}});
  document.querySelectorAll('[data-share-sale]').forEach(b=>{b.onclick=()=>{const s=state.db.sales.find(x=>x.id===b.dataset.shareSale);if(s)openShareModal(s)}});
  document.querySelectorAll('[data-del-sale]').forEach(b=>{b.onclick=()=>{if(confirm('রিসাইকেল বিনে পাঠাবেন?'))softDelete('sale',b.dataset.delSale)}});

  document.querySelectorAll('[data-add-party]').forEach(b=>{b.onclick=()=>openPartyModal(b.dataset.addParty)});
  document.querySelectorAll('[data-settle-party]').forEach(b=>{b.onclick=()=>openSettlementModal(b.dataset.settleParty)});
  document.querySelectorAll('[data-share-due]').forEach(b=>{b.onclick=()=>{const p=state.db.parties.find(x=>x.id===b.dataset.shareDue);if(p)openDueReminderModal(p)}});
  document.querySelectorAll('[data-due-customer]').forEach(b=>{b.onclick=(e)=>{if(e.target.closest('button'))return;const p=state.db.parties.find(x=>x.id===b.dataset.dueCustomer);if(p)openSettlementModal(p.id)}});
  document.querySelectorAll('[data-del-party]').forEach(b=>{b.onclick=()=>{if(confirm('মুছবেন?'))softDelete('party',b.dataset.delParty)}});

  const as=document.getElementById('add-settlement');if(as)as.onclick=()=>openSettlementModal();
  const ae=document.getElementById('add-expense');if(ae)ae.onclick=openExpenseModal;
  document.querySelectorAll('[data-del-exp]').forEach(b=>{b.onclick=()=>{if(confirm('মুছবেন?'))softDelete('expense',b.dataset.delExp)}});

  document.querySelectorAll('[data-ckey]').forEach(b=>{b.onclick=()=>calcKey(b.dataset.ckey)});
  const ch=document.getElementById('calc-clear-hist');if(ch)ch.onclick=()=>{state.calcHistory=[];saveCalcHistory();renderMain()};
  document.querySelectorAll('[data-hist]').forEach(b=>{b.onclick=()=>{const h=state.calcHistory[Number(b.dataset.hist)];if(h){state.calcExpr=h.expr;state.calcResult=h.result;renderMain()}}});

  const et=document.getElementById('empty-trash');if(et)et.onclick=()=>{if(confirm('সব মুছবেন?')){updateDB(p=>({...p,trash:[]}));notify('success','রিসাইকেল বিন খালি')}};
  document.querySelectorAll('[data-restore]').forEach(b=>{b.onclick=()=>restoreFromTrash(b.dataset.restore)});

  const rb=document.getElementById('restore-backup');if(rb)rb.onclick=()=>{document.getElementById('restore-file').click()};
  const rf=document.getElementById('restore-file');if(rf)rf.onchange=(e)=>{const file=e.target.files[0];if(!file)return;const reader=new FileReader();reader.onload=()=>{try{const data=JSON.parse(reader.result);if(data.version){updateDB(()=>data);notify('success','রিস্টোর সফল')}else notify('error','অবৈধ ব্যাকআপ')}catch{notify('error','ফাইল পড়া যায়নি')}};reader.readAsText(file)};
  const wd=document.getElementById('wipe-data');if(wd)wd.onclick=()=>{if(confirm('সব ডেটা মুছে যাবে! নিশ্চিত?')){updateDB(()=>emptyDB(state.db.settings.darkMode));notify('success','সব ডেটা মুছে ফেলা হয়েছে')}};

  const so=document.getElementById('sidebar-overlay');if(so)so.onclick=closeSidebar;

  const rn=document.getElementById('request-notif');if(rn)rn.onclick=requestNotificationPermission;
  const tn=document.getElementById('test-notif');if(tn)tn.onclick=()=>{if('Notification' in window&&Notification.permission==='granted'){new Notification('✅ টেস্ট নোটিফিকেশন',{body:'হিসাবখাতা প্রো থেকে নোটিফিকেশন কাজ করছে!',icon:'./icons/icon.svg'})}else notify('warning','আগে নোটিফিকেশন চালু করুন')};

  const ar=document.getElementById('admin-refresh');if(ar)ar.onclick=loadAdminUsers;
  document.querySelectorAll('[data-admin-view]').forEach(b=>{b.onclick=async()=>{const uid=b.dataset.adminView;const u=state.adminUsers.find(x=>x.uid===uid);state.adminSelectedUser=u;state.adminUserData=null;state.activeTab='admin_data';renderMain();await loadAdminUserData(uid)}});
  document.querySelectorAll('[data-admin-ban]').forEach(b=>{b.onclick=()=>{if(confirm('ব্যান করবেন?'))adminBanUser(b.dataset.adminBan,true)}});
  document.querySelectorAll('[data-admin-unban]').forEach(b=>{b.onclick=()=>adminBanUser(b.dataset.adminUnban,false)});
  const ab=document.getElementById('admin-back-users');if(ab)ab.onclick=()=>{state.activeTab='admin_users';state.adminSelectedUser=null;state.adminUserData=null;renderMain()};

  attachModalHandlers();
}

function openModal(html){
  state.modal=html;
  const r=document.getElementById('modal-root');if(!r)return;
  r.innerHTML=`<div class="modal-backdrop" id="modal-bd"><div class="modal-box">${html}</div></div>`;
  document.body.classList.add('modal-open');
  const bd=document.getElementById('modal-bd');if(bd)bd.onclick=(e)=>{if(e.target===bd)closeModal()};
  attachModalHandlers();
}
function closeModal(){
  state.modal=null;
  const r=document.getElementById('modal-root');if(r)r.innerHTML='';
  document.body.classList.remove('modal-open');
}
function attachModalHandlers(){
  const mc=document.getElementById('modal-close');if(mc)mc.onclick=closeModal;
  const mc2=document.getElementById('modal-close-2');if(mc2)mc2.onclick=closeModal;
}

function openProductModal(id){
  const p=id?state.db.products.find(x=>x.id===id):null;
  openModal(`
    <div class="modal-header"><div class="modal-title">${p?'পণ্য সম্পাদনা':'নতুন পণ্য'}</div><button class="btn btn-ghost btn-icon" id="modal-close">${ico('x',18)}</button></div>
    <div class="modal-body">
      <div class="form-row"><label>পণ্যের নাম</label><input id="m-prod-name" value="${esc(p?.name||'')}" placeholder="যেমন: চিনি" /></div>
      <div class="form-grid">
        <div class="form-row"><label>ক্যাটাগরি</label><select id="m-prod-cat">${CATEGORIES.map(c=>`<option ${p?.category===c?'selected':''}>${esc(c)}</option>`).join('')}</select></div>
        <div class="form-row"><label>ইউনিট</label><select id="m-prod-unit">${UNITS.map(u=>`<option ${p?.unit===u?'selected':''}>${esc(u)}</option>`).join('')}</select></div>
        <div class="form-row"><label>ক্রয় মূল্য</label><input type="number" id="m-prod-buy" value="${esc(p?.purchasePrice||0)}" /></div>
        <div class="form-row"><label>বিক্রয় মূল্য</label><input type="number" id="m-prod-sell" value="${esc(p?.salePrice||0)}" /></div>
        <div class="form-row"><label>স্টক</label><input type="number" id="m-prod-stock" value="${esc(p?.stock||0)}" /></div>
        <div class="form-row"><label>মিন স্টক</label><input type="number" id="m-prod-min" value="${esc(p?.minStock||state.db.settings.lowStockDefault)}" /></div>
      </div>
      <div class="form-row"><label>SKU / কোড (ঐচ্ছিক)</label><input id="m-prod-sku" value="${esc(p?.sku||'')}" /></div>
    </div>
    <div class="modal-footer"><button class="btn btn-secondary" id="modal-close-2">বাতিল</button><button class="btn btn-primary" id="m-prod-save">${ico('save',14)} সংরক্ষণ</button></div>
  `);
  document.getElementById('m-prod-save').onclick=()=>{
    const name=document.getElementById('m-prod-name').value.trim();
    if(!name){notify('error','নাম দিন');return}
    const data={id:p?.id||uid('prod'),name,category:document.getElementById('m-prod-cat').value,unit:document.getElementById('m-prod-unit').value,purchasePrice:Number(document.getElementById('m-prod-buy').value)||0,salePrice:Number(document.getElementById('m-prod-sell').value)||0,stock:Number(document.getElementById('m-prod-stock').value)||0,minStock:Number(document.getElementById('m-prod-min').value)||5,sku:document.getElementById('m-prod-sku').value.trim(),createdAt:p?.createdAt||new Date().toISOString()};
    updateDB(db=>{if(p)return{...db,products:db.products.map(x=>x.id===p.id?data:x)};return{...db,products:[data,...db.products]}});
    closeModal();notify('success',p?'পণ্য আপডেট':'পণ্য যোগ হয়েছে');
  };
}
function openPartyModal(type){
  openModal(`
    <div class="modal-header"><div class="modal-title">${type==='customer'?'নতুন কাস্টমার':'নতুন সাপ্লায়ার'}</div><button class="btn btn-ghost btn-icon" id="modal-close">${ico('x',18)}</button></div>
    <div class="modal-body">
      <div class="form-row"><label>নাম</label><input id="m-party-name" placeholder="নাম" /></div>
      <div class="form-row"><label>মোবাইল</label><input id="m-party-phone" placeholder="01XXXXXXXXX" /></div>
      <div class="form-row"><label>প্রাথমিক ব্যালেন্স</label><input type="number" id="m-party-bal" value="0" /></div>
    </div>
    <div class="modal-footer"><button class="btn btn-secondary" id="modal-close-2">বাতিল</button><button class="btn btn-primary" id="m-party-save">${ico('save',14)} সংরক্ষণ</button></div>
  `);
  document.getElementById('m-party-save').onclick=()=>{
    const name=document.getElementById('m-party-name').value.trim();if(!name){notify('error','নাম দিন');return}
    const nowIso=new Date().toISOString();
    const data={id:uid(type),type,name,phone:document.getElementById('m-party-phone').value.trim(),balance:Number(document.getElementById('m-party-bal').value)||0,createdAt:nowIso,updatedAt:nowIso};
    updateDB(db=>({...db,parties:[data,...db.parties]}));
    closeModal();notify('success','সংরক্ষিত');
  };
}
function openSettlementModal(partyId){
  const party=partyId?state.db.parties.find(p=>p.id===partyId):null;
  const parties=state.db.parties;
  openModal(`
    <div class="modal-header"><div class="modal-title">${ico('handCoins',18)} বাকি আদায় / পরিশোধ</div><button class="btn btn-ghost btn-icon" id="modal-close">${ico('x',18)}</button></div>
    <div class="modal-body">
      <div class="form-row"><label>পার্টি</label><select id="m-set-party">${parties.map(p=>`<option value="${p.id}" ${party?.id===p.id?'selected':''}>${esc(p.name)} (${p.type==='customer'?'কাস্টমার':'সাপ্লায়ার'} · বাকি ${esc(money(p.balance))})</option>`).join('')}</select></div>
      <div class="form-row"><label>টাকার পরিমাণ</label><input type="number" id="m-set-amt" placeholder="০" /></div>
      <div class="form-row"><label>তারিখ</label><input type="datetime-local" id="m-set-date" value="${dtInput()}" /></div>
      <div class="form-row"><label>পেমেন্ট মাধ্যম</label><select id="m-set-pm">${Object.entries(PAY).filter(([k])=>k!=='due'&&k!=='partial').map(([k,v])=>`<option value="${k}">${v}</option>`).join('')}</select></div>
    </div>
    <div class="modal-footer"><button class="btn btn-secondary" id="modal-close-2">বাতিল</button><button class="btn btn-primary" id="m-set-save">${ico('save',14)} সংরক্ষণ</button></div>
  `);
  document.getElementById('m-set-save').onclick=()=>{
    const pid=document.getElementById('m-set-party').value;
    const party=state.db.parties.find(p=>p.id===pid);if(!party){notify('error','পার্টি নির্বাচন করুন');return}
    const amount=Number(document.getElementById('m-set-amt').value)||0;if(amount<=0){notify('error','সঠিক টাকা দিন');return}
    const{dateISO,dateKey:dKey}=parseDT(document.getElementById('m-set-date').value);
    const st={id:uid('set'),partyId:pid,partyName:party.name,partyType:party.type,amount,dateISO,dateKey:dKey,paymentMethod:document.getElementById('m-set-pm').value,createdAt:new Date().toISOString()};
    updateDB(db=>{const newBal=Math.max(0,party.balance-amount);return{...db,parties:db.parties.map(p=>p.id===pid?{...p,balance:newBal,updatedAt:dateISO}:p),settlements:[st,...db.settlements],activityLog:[{id:uid('act'),timestamp:dateISO,actionType:'settlement',title:`${party.type==='customer'?'আদায়':'পরিশোধ'} · ${party.name}`,details:money(amount),amount},...(db.activityLog||[]).slice(0,299)]}});
    closeModal();notify('success','লেনদেন সংরক্ষিত');
  };
}
function openExpenseModal(){
  openModal(`
    <div class="modal-header"><div class="modal-title">${ico('wallet',18)} নতুন খরচ</div><button class="btn btn-ghost btn-icon" id="modal-close">${ico('x',18)}</button></div>
    <div class="modal-body">
      <div class="form-row"><label>শিরোনাম</label><input id="m-exp-title" placeholder="যেমন: দোকান ভাড়া" /></div>
      <div class="form-grid">
        <div class="form-row"><label>খাত</label><select id="m-exp-cat">${EXP_CATS.map(c=>`<option>${esc(c)}</option>`).join('')}</select></div>
        <div class="form-row"><label>টাকার পরিমাণ</label><input type="number" id="m-exp-amt" placeholder="০" /></div>
        <div class="form-row"><label>তারিখ</label><input type="datetime-local" id="m-exp-date" value="${dtInput()}" /></div>
        <div class="form-row"><label>পেমেন্ট মাধ্যম</label><select id="m-exp-pm">${Object.entries(PAY).filter(([k])=>k!=='due'&&k!=='partial').map(([k,v])=>`<option value="${k}">${v}</option>`).join('')}</select></div>
      </div>
      <div class="form-row"><label>নোট (ঐচ্ছিক)</label><input id="m-exp-note" /></div>
    </div>
    <div class="modal-footer"><button class="btn btn-secondary" id="modal-close-2">বাতিল</button><button class="btn btn-primary" id="m-exp-save">${ico('save',14)} সংরক্ষণ</button></div>
  `);
  document.getElementById('m-exp-save').onclick=()=>{
    const title=document.getElementById('m-exp-title').value.trim();const amt=Number(document.getElementById('m-exp-amt').value)||0;
    if(!title||amt<=0){notify('error','শিরোনাম ও টাকা দিন');return}
    const{dateISO,dateKey:dKey}=parseDT(document.getElementById('m-exp-date').value);
    const ex={id:uid('exp'),title,category:document.getElementById('m-exp-cat').value,amount:amt,dateISO,dateKey:dKey,paymentMethod:document.getElementById('m-exp-pm').value,note:document.getElementById('m-exp-note').value.trim(),createdAt:new Date().toISOString()};
    updateDB(db=>({...db,expenses:[ex,...db.expenses],activityLog:[{id:uid('act'),timestamp:dateISO,actionType:'expense',title:`খরচ: ${title}`,details:`${ex.category} · ${money(amt)}`,amount:amt},...(db.activityLog||[]).slice(0,299)]}));
    closeModal();notify('success','খরচ সংরক্ষিত');
  };
}

function softDelete(type,id){
  updateDB(db=>{
    if(type==='sale'){const s=db.sales.find(x=>x.id===id);if(!s)return db;return{...db,sales:db.sales.filter(x=>x.id!==id),trash:[{id:uid('t'),type:'বিক্রি',name:s.invoiceNo,data:s,deletedAt:new Date().toISOString()},...db.trash]}}
    if(type==='party'){const p=db.parties.find(x=>x.id===id);if(!p)return db;return{...db,parties:db.parties.filter(x=>x.id!==id),trash:[{id:uid('t'),type:p.type==='customer'?'কাস্টমার':'সাপ্লায়ার',name:p.name,data:p,deletedAt:new Date().toISOString()},...db.trash]}}
    if(type==='expense'){const e=db.expenses.find(x=>x.id===id);if(!e)return db;return{...db,expenses:db.expenses.filter(x=>x.id!==id),trash:[{id:uid('t'),type:'খরচ',name:e.title,data:e,deletedAt:new Date().toISOString()},...db.trash]}}
    return db;
  });
  notify('info','রিসাইকেল বিনে পাঠানো হয়েছে');
}
function deleteProduct(id){updateDB(db=>({...db,products:db.products.filter(p=>p.id!==id)}));notify('success','পণ্য মুছে ফেলা হয়েছে')}
function restoreFromTrash(tid){
  updateDB(db=>{
    const t=(db.trash||[]).find(x=>x.id===tid);if(!t)return db;
    const nt=db.trash.filter(x=>x.id!==tid);
    if(t.type==='বিক্রি')return{...db,sales:[t.data,...db.sales],trash:nt};
    if(t.type==='কাস্টমার'||t.type==='সাপ্লায়ার')return{...db,parties:[t.data,...db.parties],trash:nt};
    if(t.type==='খরচ')return{...db,expenses:[t.data,...db.expenses],trash:nt};
    return{...db,trash:nt};
  });
  notify('success','ফিরিয়ে আনা হয়েছে');
}

function handleExport(type){
  if(type==='backup'){
    const blob=new Blob([JSON.stringify(state.db,null,2)],{type:'application/json'});
    downloadBlob(blob,`hisabkhata-backup-${dateKey()}.json`);notify('success','ব্যাকআপ ডাউনলোড');return;
  }
  let headers=[],rows=[];
  if(type==='products'){headers=['Name','Category','Unit','Purchase','Sale','Stock','MinStock','SKU'];rows=state.db.products.map(p=>[p.name,p.category,p.unit,p.purchasePrice,p.salePrice,p.stock,p.minStock,p.sku])}
  else if(type==='sales'){headers=['Invoice','Date','Customer','Phone','Total','Paid','Due','Profit'];rows=state.db.sales.map(s=>[s.invoiceNo,s.dateKey,s.customerName,s.customerPhone,s.totalAmount,s.paidAmount,s.dueAmount,s.profit])}
  else if(type==='purchases'){headers=['Bill','Date','Supplier','Total','Paid','Due'];rows=state.db.purchases.map(p=>[p.billNo,p.dateKey,p.supplierName,p.totalAmount,p.paidAmount,p.dueAmount])}
  else if(type==='expenses'){headers=['Title','Category','Date','Amount','Method','Note'];rows=state.db.expenses.map(e=>[e.title,e.category,e.dateKey,e.amount,e.paymentMethod,e.note])}
  const csv=[headers,...rows].map(r=>r.map(c=>`"${String(c??'').replace(/"/g,'""')}"`).join(',')).join('\n');
  const blob=new Blob(['\ufeff'+csv],{type:'text/csv;charset=utf-8'});
  downloadBlob(blob,`${type}-${dateKey()}.csv`);notify('success','এক্সপোর্ট সম্পন্ন');
}
function downloadBlob(blob,filename){
  const url=URL.createObjectURL(blob);const a=document.createElement('a');
  a.href=url;a.download=filename;a.click();
  setTimeout(()=>URL.revokeObjectURL(url),1000);
}

function calcKey(k){
  let e=state.calcExpr;
  if(k==='C'){state.calcExpr='';state.calcResult='0';renderMain();return}
  if(k==='⌫'){state.calcExpr=e.slice(0,-1);renderMain();return}
  if(k==='='){
    try{
      const expr=e.replace(/×/g,'*').replace(/÷/g,'/').replace(/−/g,'-');
      if(!/^[\d+\-*/.%() ]+$/.test(expr))throw new Error('invalid');
      const result=Function('"use strict";return('+expr+')')();
      const res=Number.isFinite(result)?Math.round(result*1e8)/1e8:0;
      state.calcResult=String(res);
      state.calcHistory=[{expr:e,result:String(res)},...state.calcHistory].slice(0,50);
      saveCalcHistory();renderMain();return;
    }catch{state.calcResult='Error';renderMain();return}
  }
  if(['+','−','×','÷','.'].includes(k)){if(e===''&&k!=='.'&&k!=='−')return;state.calcExpr=e+k;renderMain();return}
  if(k==='%'){state.calcExpr=e+'%';renderMain();return}
  state.calcExpr=e+k;renderMain();
}

/* ============ AUTH ============ */
function renderAuth(){
  const el=document.getElementById('auth-screen');if(!el)return;
  el.style.display='grid';const m=state.authMode;
  el.innerHTML=`
    <div class="auth-card">
      <div class="auth-logo">হি</div>
      <div class="auth-title">হিসাবখাতা প্রো</div>
      <div class="auth-sub">স্মার্ট ব্যবসা ম্যানেজমেন্ট</div>
      <div class="auth-tabs">
        <button class="auth-tab ${m==='login'?'active':''}" data-am="login">লগইন</button>
        <button class="auth-tab ${m==='signup'?'active':''}" data-am="signup">নতুন অ্যাকাউন্ট</button>
      </div>
      <div id="auth-msg"></div>
      <form id="auth-form">
        ${m==='signup'?`<div class="auth-field"><label>নাম</label><input id="af-name" placeholder="আপনার নাম" required /></div>`:''}
        <div class="auth-field"><label>ইমেইল</label><input id="af-email" type="email" placeholder="you@example.com" required /></div>
        <div class="auth-field"><label>পাসওয়ার্ড</label><input id="af-pass" type="password" placeholder="কমপক্ষে ৬ অক্ষর" required minlength="6" /></div>
        ${m==='signup'?`<div class="auth-field"><label>পাসওয়ার্ড নিশ্চিত করুন</label><input id="af-pass2" type="password" required minlength="6" /></div>`:''}
        <button class="auth-btn" type="submit" id="af-submit">${m==='login'?'লগইন':'অ্যাকাউন্ট তৈরি'}</button>
      </form>
      <div class="auth-link">${m==='login'?`পাসওয়ার্ড ভুলে গেছেন? <a id="af-forgot">রিসেট করুন</a>`:`<a id="af-back">লগইনে ফিরুন</a>`}</div>
    </div>
  `;
  el.querySelectorAll('[data-am]').forEach(b=>{b.onclick=()=>{state.authMode=b.dataset.am;renderAuth()}});
  const form=document.getElementById('auth-form');
  form.onsubmit=async(e)=>{
    e.preventDefault();
    const email=document.getElementById('af-email').value.trim();const pass=document.getElementById('af-pass').value;
    const msg=document.getElementById('auth-msg');const btn=document.getElementById('af-submit');
    if(!firebaseReady){msg.innerHTML='<div class="auth-error" style="display:block">Firebase সমস্যা</div>';return}
    btn.disabled=true;btn.textContent='অপেক্ষা...';
    try{
      if(m==='login'){await signInWithEmailAndPassword(auth,email,pass)}
      else{const name=document.getElementById('af-name').value.trim();const pass2=document.getElementById('af-pass2').value;if(pass!==pass2)throw new Error('পাসওয়ার্ড মিলছে না');const cred=await createUserWithEmailAndPassword(auth,email,pass);if(name){try{await updateProfile(cred.user,{displayName:name})}catch{}}}
    }catch(err){
      const m2={'auth/invalid-email':'ইমেইল সঠিক নয়','auth/user-not-found':'ইমেইল পাওয়া যায়নি','auth/wrong-password':'পাসওয়ার্ড ভুল','auth/email-already-in-use':'ইমেইল ইতিমধ্যে ব্যবহৃত','auth/weak-password':'পাসওয়ার্ড দুর্বল','auth/invalid-credential':'ইমেইল বা পাসওয়ার্ড ভুল'};
      msg.innerHTML=`<div class="auth-error" style="display:block">${m2[err.code]||err.message}</div>`;
      btn.disabled=false;btn.textContent=m==='login'?'লগইন':'অ্যাকাউন্ট তৈরি';
    }
  };
  const fg=document.getElementById('af-forgot');if(fg)fg.onclick=async()=>{const email=document.getElementById('af-email').value.trim();if(!email){notify('error','ইমেইল দিন');return}try{await sendPasswordResetEmail(auth,email);notify('success','রিসেট ইমেইল পাঠানো হয়েছে')}catch{notify('error','ইমেইল পাঠানো যায়নি')}};
  const bk=document.getElementById('af-back');if(bk)bk.onclick=()=>{state.authMode='login';renderAuth()};
}
function handleLogout(){if(!confirm('লগআউট করবেন?'))return;try{signOut(auth)}catch{}state.user=null;state.userProfile=null;state.isAdmin=false;renderAuth()}

function openSidebar(){document.getElementById('sidebar')?.classList.add('open');document.getElementById('sidebar-overlay')?.classList.add('active')}
function closeSidebar(){document.getElementById('sidebar')?.classList.remove('open');document.getElementById('sidebar-overlay')?.classList.remove('active')}

function openSearch(){state.searchOpen=true;renderSearch()}
function closeSearch(){state.searchOpen=false;state.searchQuery='';const r=document.getElementById('search-root');if(r)r.innerHTML=''}
function renderSearch(){
  const r=document.getElementById('search-root');if(!r)return;
  if(!state.searchOpen){r.innerHTML='';return}
  const q=state.searchQuery.toLowerCase().trim();const results=[];
  const add=(type,label,sub,icon,action)=>{if(!q||label.toLowerCase().includes(q)||(sub||'').toLowerCase().includes(q))results.push({type,label,sub,icon,action})};
  [...NAV_USER(),...NAV_ADMIN].flatMap(g=>g.items).forEach(it=>add('পেজ',it.l,'',it.i,()=>{state.activeTab=it.id;closeSearch();renderAll()}));
  state.db.products.forEach(p=>add('পণ্য',p.name,`স্টক ${p.stock} · ${money(p.salePrice)}`,'boxes',()=>{state.activeTab='products';state.productSearch=p.name;closeSearch();renderAll()}));
  state.db.parties.forEach(p=>add(p.type==='customer'?'কাস্টমার':'সাপ্লায়ার',p.name,`বাকি ${money(p.balance)}`,'users',()=>{state.activeTab=p.type==='customer'?'customers':'suppliers';closeSearch();renderAll()}));
  state.db.sales.slice(0,20).forEach(s=>add('বিক্রি',s.invoiceNo,`${s.customerName} · ${money(s.totalAmount)}`,'receipt',()=>{state.activeTab='sales';state.salesSearch=s.invoiceNo;closeSearch();renderAll()}));
  r.innerHTML=`
    <div class="search-overlay" id="search-bd">
      <div class="search-panel">
        <div class="search-input-wrap">${ico('search',20)}<input id="search-input" placeholder="পণ্য, কাস্টমার, বিক্রি, পেজ..." value="${esc(state.searchQuery)}" autofocus /><button class="btn btn-ghost btn-icon" id="search-close">${ico('x',18)}</button></div>
        <div class="search-results">${results.length===0?'<div class="search-empty">কিছু পাওয়া যায়নি</div>':results.slice(0,30).map((r,i)=>`<div class="search-result" data-sr="${i}"><div class="sr-icon">${ico(r.icon,18)}</div><div style="flex:1"><div class="fw-700 fs-12">${esc(r.label)}</div>${r.sub?`<div class="fs-11 text-subtle">${esc(r.sub)}</div>`:''}</div><div class="fs-11 text-subtle">${esc(r.type)}</div></div>`).join('')}</div>
      </div>
    </div>
  `;
  const inp=document.getElementById('search-input');
  if(inp){inp.focus();inp.oninput=()=>{state.searchQuery=inp.value;renderSearch();document.getElementById('search-input').focus()};inp.onkeydown=(e)=>{if(e.key==='Escape')closeSearch()}}
  document.getElementById('search-close').onclick=closeSearch;
  const bd=document.getElementById('search-bd');if(bd)bd.onclick=(e)=>{if(e.target===bd)closeSearch()};
  r.querySelectorAll('[data-sr]').forEach(el=>{el.onclick=()=>{const idx=Number(el.dataset.sr);results[idx]?.action?.()}});
}

document.addEventListener('keydown',(e)=>{
  if((e.ctrlKey||e.metaKey)&&e.key==='k'){e.preventDefault();openSearch();return}
  if(e.key==='Escape'){if(state.searchOpen)closeSearch();else if(state.modal)closeModal()}
});
window.addEventListener('online',()=>{state.isOnline=true;renderHeader();notify('success','অনলাইন হয়েছেন')});
window.addEventListener('offline',()=>{state.isOnline=false;renderHeader();notify('warning','অফলাইন মোড')});

/* ============ PWA INSTALL ============ */
window.addEventListener('beforeinstallprompt',(e)=>{
  e.preventDefault();state.deferredPrompt=e;
  const fab=document.getElementById('fab-install');
  if(fab){fab.style.display='flex';fab.onclick=async()=>{if(!state.deferredPrompt)return;state.deferredPrompt.prompt();const{outcome}=await state.deferredPrompt.userChoice;if(outcome==='accepted')notify('success','অ্যাপ ইনস্টল হয়েছে');state.deferredPrompt=null;fab.style.display='none'}}
});
window.addEventListener('appinstalled',()=>{notify('success','হিসাবখাতা প্রো ইনস্টল হয়েছে 🎉');const fab=document.getElementById('fab-install');if(fab)fab.style.display='none'});

/* ============ BOOT ============ */
function boot(){
  setTimeout(()=>{document.getElementById('splash')?.classList.add('hidden')},1200);
  if(firebaseReady){
    onAuthStateChanged(auth,async(user)=>{
      state.authLoading=false;
      if(user){
        state.user=user;const cached=loadCachedDB(user.uid);state.db=cached||emptyDB();
        renderAll();await initFirebaseUser(user.uid);
        setTimeout(()=>scheduleAutoBackup(),2000);
      } else {state.user=null;renderAuth()}
    });
  } else {state.authLoading=false;renderAuth()}
}
boot();
