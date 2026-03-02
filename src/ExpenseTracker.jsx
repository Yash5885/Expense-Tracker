import { useState, useEffect, useMemo, useCallback } from "react";
import { PieChart, Pie, Cell, Tooltip, ResponsiveContainer } from "recharts";
import { motion, AnimatePresence } from "framer-motion";
import {
  PlusCircle, Trash2, Download, RotateCcw, Moon, Sun,
  Wallet, TrendingDown, PiggyBank, BarChart3, ListChecks
} from "lucide-react";

const CATEGORIES = ["General", "Food", "Transport", "Shopping", "Bills"];
const COLORS = {
  General: "#0EA5E9",
  Food:     "#22C55E",
  Transport:"#F97316",
  Shopping: "#EAB308",
  Bills:    "#EF4444",
};

const fmt = (n) =>
  new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", minimumFractionDigits: 2 }).format(n);

const LS_EXPENSES = "exp_tracker_v1_expenses";
const LS_BALANCE  = "exp_tracker_v1_balance";

const safeLoad = (key, fallback) => {
  try {
    const raw = localStorage.getItem(key);
    if (raw === null) return fallback;
    return JSON.parse(raw);
  } catch {
    return fallback;
  }
};

/* ── Custom Tooltip ── */
const CustomTooltip = ({ active, payload }) => {
  if (!active || !payload?.length) return null;
  const { name, value } = payload[0];
  return (
    <div className="pie-tooltip">
      <span className="tooltip-cat">{name}</span>
      <span className="tooltip-val">{fmt(value)}</span>
    </div>
  );
};

/* ── Custom Pie Label ── */
const renderCustomLabel = ({ cx, cy, midAngle, innerRadius, outerRadius, percent, name }) => {
  const RADIAN = Math.PI / 180;
  const r = innerRadius + (outerRadius - innerRadius) * 0.5;
  const x = cx + r * Math.cos(-midAngle * RADIAN);
  const y = cy + r * Math.sin(-midAngle * RADIAN);
  if (percent < 0.06) return null;
  return (
    <text x={x} y={y} fill="#fff" textAnchor="middle" dominantBaseline="central"
      fontSize={11} fontWeight={700}>
      {(percent * 100).toFixed(0)}%
    </text>
  );
};

/* ── Main App ── */
export default function ExpenseTracker() {
  const [dark, setDark]           = useState(true);
  const [expenses, setExpenses]   = useState(() => safeLoad(LS_EXPENSES, []));
  const [balance, setBalance]     = useState(() => safeLoad(LS_BALANCE, ""));
  const [editingBalance, setEditingBalance] = useState(true);
  const [note, setNote]           = useState("");
  const [amount, setAmount]       = useState("");
  const [category, setCategory]   = useState("General");
  const [filterCat, setFilterCat] = useState("All");
  const [error, setError]         = useState("");
  const [confirmReset, setConfirmReset] = useState(false);

  /* persistence */
  useEffect(() => { localStorage.setItem(LS_EXPENSES, JSON.stringify(expenses)); }, [expenses]);
  useEffect(() => { localStorage.setItem(LS_BALANCE,  JSON.stringify(balance));  }, [balance]);

  /* derived */
  const totalSpent = useMemo(() => expenses.reduce((s, e) => s + e.amount, 0), [expenses]);
  const remaining  = useMemo(() => {
    const b = parseFloat(balance);
    return isNaN(b) ? null : b - totalSpent;
  }, [balance, totalSpent]);

  const chartData = useMemo(() => {
    const map = {};
    expenses.forEach(({ category: c, amount: a }) => {
      map[c] = (map[c] || 0) + a;
    });
    return Object.entries(map).map(([name, value]) => ({ name, value }));
  }, [expenses]);

  const filtered = useMemo(() =>
    filterCat === "All" ? expenses : expenses.filter(e => e.category === filterCat),
  [expenses, filterCat]);

  /* handlers */
  const addExpense = useCallback(() => {
    const trimNote = note.trim();
    const parsedAmt = parseFloat(amount);
    if (!trimNote)        { setError("Note cannot be empty."); return; }
    if (isNaN(parsedAmt) || parsedAmt <= 0) { setError("Enter a valid positive amount."); return; }
    setError("");
    const newExp = {
      id: Date.now(),
      note: trimNote,
      amount: parsedAmt,
      category,
      date: new Date().toLocaleDateString("en-IN", { day:"2-digit", month:"short", year:"numeric" }),
    };
    setExpenses(prev => [newExp, ...prev]);
    setNote(""); setAmount("");
  }, [note, amount, category]);

  const deleteExpense = useCallback((id) => {
    setExpenses(prev => prev.filter(e => e.id !== id));
  }, []);

  const handleReset = useCallback(() => {
    setExpenses([]);
    setBalance("");
    setNote(""); setAmount(""); setError("");
    setConfirmReset(false);
    localStorage.removeItem(LS_EXPENSES);
    localStorage.removeItem(LS_BALANCE);
  }, []);

  const exportCSV = useCallback(() => {
    if (!expenses.length) { alert("No expenses to export."); return; }
    const BOM = "\uFEFF";
    const header = "Note,Category,Amount,Date\n";
    const rows = expenses.map(e =>
      `"${e.note.replace(/"/g,'""')}",${e.category},${e.amount.toFixed(2)},${e.date}`
    ).join("\n");
    const blob = new Blob([BOM + header + rows], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url; a.download = "expenses_report.csv"; a.click();
    URL.revokeObjectURL(url);
  }, [expenses]);

  /* ── Render ── */
  return (
    <div className={`app-root ${dark ? "dark" : "light"}`}>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Syne:wght@400;600;700;800&family=DM+Mono:wght@400;500&display=swap');

        *, *::before, *::after { box-sizing: border-box; margin: 0; padding: 0; }

        .app-root {
          --bg:       #0b0f1a;
          --surface:  #111827;
          --surface2: #1a2235;
          --border:   #1f2d45;
          --text:     #e8edf5;
          --muted:    #8896a9;
          --accent:   #38bdf8;
          --accent2:  #818cf8;
          --green:    #22c55e;
          --red:      #ef4444;
          --yellow:   #eab308;
          --radius:   16px;
          --shadow:   0 4px 24px rgba(0,0,0,.4);
          min-height: 100vh;
          background: var(--bg);
          color: var(--text);
          font-family: 'Syne', sans-serif;
          transition: background .3s, color .3s;
        }

        .app-root.light {
          --bg:       #f0f4f9;
          --surface:  #ffffff;
          --surface2: #e8eef7;
          --border:   #d1dce9;
          --text:     #0f1a2e;
          --muted:    #64748b;
          --shadow:   0 4px 24px rgba(0,0,0,.08);
        }

        .container { max-width: 1240px; margin: 0 auto; padding: 0 24px 48px; }

        /* HEADER */
        .header {
          display: flex; align-items: center; justify-content: space-between;
          padding: 24px 0 32px;
          border-bottom: 1px solid var(--border);
          margin-bottom: 32px;
        }
        .header-brand { display: flex; align-items: center; gap: 12px; }
        .header-brand svg { color: var(--accent); }
        .brand-title {
          font-size: 22px; font-weight: 800; letter-spacing: -.5px;
          background: linear-gradient(135deg, var(--accent), var(--accent2));
          -webkit-background-clip: text; -webkit-text-fill-color: transparent;
        }
        .brand-sub { font-size: 12px; color: var(--muted); font-weight: 400; margin-top: 2px; }
        .header-actions { display: flex; gap: 10px; }
        .btn-icon {
          display: flex; align-items: center; gap: 7px;
          background: var(--surface); border: 1px solid var(--border);
          color: var(--text); border-radius: 10px; padding: 9px 16px;
          font-family: 'Syne', sans-serif; font-size: 13px; font-weight: 600;
          cursor: pointer; transition: all .2s;
        }
        .btn-icon:hover { background: var(--surface2); border-color: var(--accent); color: var(--accent); }
        .btn-icon.danger:hover { border-color: var(--red); color: var(--red); }

        /* CARDS */
        .cards-grid {
          display: grid; grid-template-columns: repeat(3, 1fr); gap: 16px; margin-bottom: 28px;
        }
        @media(max-width:700px){ .cards-grid { grid-template-columns: 1fr; } }
        .card {
          background: var(--surface); border: 1px solid var(--border);
          border-radius: var(--radius); padding: 22px 24px;
          box-shadow: var(--shadow); position: relative; overflow: hidden;
        }
        .card-label {
          font-size: 11px; font-weight: 700; letter-spacing: 1.2px;
          text-transform: uppercase; color: var(--muted); margin-bottom: 10px;
        }
        .card-value {
          font-family: 'DM Mono', monospace; font-size: 26px; font-weight: 700; letter-spacing: -.5px;
        }
        .card-value.green { color: var(--green); }
        .card-value.red   { color: var(--red); }
        .card-value.accent { color: var(--accent); }
        .card-icon {
          position: absolute; right: 20px; top: 50%; transform: translateY(-50%);
          opacity: .07; font-size: 56px; pointer-events: none;
        }
        .balance-input-row { display: flex; gap: 10px; margin-top: 10px; }
        .balance-input {
          flex: 1; background: var(--surface2); border: 1px solid var(--border);
          border-radius: 8px; padding: 8px 12px; color: var(--text);
          font-family: 'DM Mono', monospace; font-size: 15px;
          outline: none; transition: border-color .2s;
        }
        .balance-input:focus { border-color: var(--accent); }
        .btn-sm {
          background: var(--accent); color: #fff; border: none; border-radius: 8px;
          padding: 8px 16px; font-family: 'Syne', sans-serif; font-size: 13px; font-weight: 700;
          cursor: pointer; transition: opacity .2s; white-space: nowrap;
        }
        .btn-sm:hover { opacity: .85; }

        /* ADD EXPENSE */
        .add-section {
          background: var(--surface); border: 1px solid var(--border);
          border-radius: var(--radius); padding: 24px; margin-bottom: 28px;
          box-shadow: var(--shadow);
        }
        .section-title {
          font-size: 14px; font-weight: 700; letter-spacing: .8px; text-transform: uppercase;
          color: var(--muted); margin-bottom: 18px; display: flex; align-items: center; gap: 8px;
        }
        .section-title svg { color: var(--accent); }
        .form-grid {
          display: grid; grid-template-columns: 1fr 140px 160px auto; gap: 12px;
          align-items: start;
        }
        @media(max-width:800px){ .form-grid { grid-template-columns: 1fr 1fr; } }
        @media(max-width:500px){ .form-grid { grid-template-columns: 1fr; } }
        .input {
          background: var(--surface2); border: 1px solid var(--border);
          border-radius: 10px; padding: 11px 14px; color: var(--text);
          font-family: 'Syne', sans-serif; font-size: 14px;
          outline: none; transition: border-color .2s; width: 100%;
        }
        .input:focus { border-color: var(--accent); }
        .input::placeholder { color: var(--muted); }
        select.input { cursor: pointer; }
        .btn-add {
          display: flex; align-items: center; gap: 8px;
          background: linear-gradient(135deg, var(--accent), var(--accent2));
          color: #fff; border: none; border-radius: 10px;
          padding: 11px 22px; font-family: 'Syne', sans-serif; font-size: 14px; font-weight: 700;
          cursor: pointer; transition: opacity .2s; white-space: nowrap; width: 100%;
          justify-content: center;
        }
        .btn-add:hover { opacity: .88; }
        .error-msg { color: var(--red); font-size: 12px; margin-top: 10px; font-weight: 600; }

        /* LOWER GRID */
        .lower-grid {
          display: grid; grid-template-columns: 360px 1fr; gap: 20px;
        }
        @media(max-width:900px){ .lower-grid { grid-template-columns: 1fr; } }

        /* CHART PANEL */
        .panel {
          background: var(--surface); border: 1px solid var(--border);
          border-radius: var(--radius); padding: 24px; box-shadow: var(--shadow);
        }
        .pie-tooltip {
          background: var(--surface); border: 1px solid var(--border);
          border-radius: 8px; padding: 8px 14px; font-size: 13px;
          display: flex; flex-direction: column; gap: 2px;
        }
        .tooltip-cat { color: var(--muted); font-size: 11px; font-weight: 700; text-transform: uppercase; }
        .tooltip-val { color: var(--text); font-family: 'DM Mono', monospace; font-weight: 700; }
        .legend { display: flex; flex-wrap: wrap; gap: 10px; margin-top: 16px; }
        .legend-item { display: flex; align-items: center; gap: 6px; font-size: 12px; color: var(--muted); font-weight: 600; }
        .legend-dot { width: 10px; height: 10px; border-radius: 50%; flex-shrink: 0; }
        .no-data { text-align: center; color: var(--muted); font-size: 13px; padding: 40px 0; }

        /* EXPENSE LIST */
        .filter-row { display: flex; gap: 8px; margin-bottom: 16px; flex-wrap: wrap; }
        .filter-chip {
          padding: 5px 14px; border-radius: 20px; font-size: 12px; font-weight: 700;
          border: 1px solid var(--border); background: transparent;
          color: var(--muted); cursor: pointer; transition: all .18s; font-family: 'Syne', sans-serif;
        }
        .filter-chip.active, .filter-chip:hover {
          background: var(--accent); color: #fff; border-color: var(--accent);
        }
        .expense-list { max-height: 420px; overflow-y: auto; padding-right: 4px; }
        .expense-list::-webkit-scrollbar { width: 4px; }
        .expense-list::-webkit-scrollbar-track { background: transparent; }
        .expense-list::-webkit-scrollbar-thumb { background: var(--border); border-radius: 99px; }

        .expense-row {
          display: flex; align-items: center; gap: 14px;
          padding: 13px 0; border-bottom: 1px solid var(--border);
        }
        .expense-row:last-child { border-bottom: none; }
        .cat-dot { width: 9px; height: 9px; border-radius: 50%; flex-shrink: 0; }
        .exp-main { flex: 1; min-width: 0; }
        .exp-note { font-size: 14px; font-weight: 600; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
        .exp-meta { font-size: 11px; color: var(--muted); margin-top: 2px; }
        .exp-amount { font-family: 'DM Mono', monospace; font-size: 14px; font-weight: 700; color: var(--red); white-space: nowrap; }
        .btn-del {
          background: none; border: none; color: var(--muted); cursor: pointer;
          padding: 4px; border-radius: 6px; transition: color .2s; display: flex;
        }
        .btn-del:hover { color: var(--red); }
      `}</style>

      <div className="container">
        {/* HEADER */}
        <header className="header">
          <div className="header-brand">
            <Wallet size={26} />
            <div>
              <div className="brand-title">ExpenseIQ</div>
              <div className="brand-sub">Personal Finance Tracker</div>
            </div>
          </div>
          <div className="header-actions">
            <button className="btn-icon" onClick={exportCSV}>
              <Download size={14} /> Export CSV
            </button>
            <button className="btn-icon danger" onClick={() => setConfirmReset(true)}>
              <RotateCcw size={14} /> Reset
            </button>
            <button className="btn-icon" onClick={() => setDark(d => !d)}>
              {dark ? <Sun size={14} /> : <Moon size={14} />}
              {dark ? "Light" : "Dark"}
            </button>
          </div>
        </header>

        {/* OVERVIEW CARDS */}
        <div className="cards-grid">
          <motion.div className="card" initial={{opacity:0,y:20}} animate={{opacity:1,y:0}} transition={{delay:.0}}>
            <div className="card-label">Remaining Balance</div>
            <div className={`card-value ${remaining === null ? "" : remaining < 0 ? "red" : "green"}`}>
              {remaining === null ? "—" : fmt(remaining)}
            </div>
            <PiggyBank className="card-icon" size={64} />
          </motion.div>

          <motion.div className="card" initial={{opacity:0,y:20}} animate={{opacity:1,y:0}} transition={{delay:.08}}>
            <div className="card-label">Total Spent</div>
            <div className="card-value red">{fmt(totalSpent)}</div>
            <TrendingDown className="card-icon" size={64} />
          </motion.div>

          <motion.div className="card" initial={{opacity:0,y:20}} animate={{opacity:1,y:0}} transition={{delay:.16}}>
            <div className="card-label">Set Initial Balance</div>

{editingBalance ? (
  <div className="balance-input-row">
    <input
      className="balance-input"
      type="number"
      placeholder="₹ Enter balance"
      value={balance}
      onChange={e => setBalance(e.target.value)}
    />
    <button
      className="btn-sm"
      onClick={() => {
        if (balance !== "" && !isNaN(parseFloat(balance))) {
          setEditingBalance(false);
        }
      }}
    >
      Save
    </button>
  </div>
) : (
  <>
    <div className="card-value accent">
      {fmt(parseFloat(balance))}
    </div>
    <button
      className="btn-sm"
      style={{ marginTop: 10, fontSize: 11 }}
      onClick={() => setEditingBalance(true)}
    >
      Change
    </button>
  </>
)}
            <Wallet className="card-icon" size={64} />
          </motion.div>
        </div>

        {/* ADD EXPENSE */}
        <motion.div className="add-section" initial={{opacity:0}} animate={{opacity:1}} transition={{delay:.22}}>
          <div className="section-title"><PlusCircle size={15}/> Add Expense</div>
          <div className="form-grid">
            <input
              className="input" placeholder="Expense note…"
              value={note} onChange={e => setNote(e.target.value)}
              onKeyDown={e => e.key === "Enter" && addExpense()}
            />
            <input
              className="input" type="number" placeholder="₹ Amount"
              value={amount} onChange={e => setAmount(e.target.value)}
              onKeyDown={e => e.key === "Enter" && addExpense()}
            />
            <select className="input" value={category} onChange={e => setCategory(e.target.value)}>
              {CATEGORIES.map(c => <option key={c}>{c}</option>)}
            </select>
            <button className="btn-add" onClick={addExpense}>
              <PlusCircle size={16}/> Add
            </button>
          </div>
          {error && <div className="error-msg">⚠ {error}</div>}
        </motion.div>

        {/* LOWER SECTION */}
        <div className="lower-grid">
          {/* PIE CHART */}
          <motion.div className="panel" initial={{opacity:0,x:-20}} animate={{opacity:1,x:0}} transition={{delay:.28}}>
            <div className="section-title"><BarChart3 size={15}/> Spending by Category</div>
            {chartData.length === 0 ? (
              <div className="no-data">No data yet.<br/>Add expenses to see analytics.</div>
            ) : (
              <>
                <ResponsiveContainer width="100%" height={240}>
                  <PieChart>
                    <Pie
                      data={chartData} cx="50%" cy="50%"
                      outerRadius={100} dataKey="value"
                      labelLine={false} label={renderCustomLabel}
                    >
                      {chartData.map(entry => (
                        <Cell key={entry.name} fill={COLORS[entry.name] || "#8896a9"} stroke="transparent"/>
                      ))}
                    </Pie>
                    <Tooltip content={<CustomTooltip/>}/>
                  </PieChart>
                </ResponsiveContainer>
                <div className="legend">
                  {chartData.map(d => (
                    <div key={d.name} className="legend-item">
                      <div className="legend-dot" style={{background: COLORS[d.name]}}/>
                      {d.name} · {fmt(d.value)}
                    </div>
                  ))}
                </div>
              </>
            )}
          </motion.div>

          {/* EXPENSE LOG */}
          <motion.div className="panel" initial={{opacity:0,x:20}} animate={{opacity:1,x:0}} transition={{delay:.28}}>
            <div className="section-title"><ListChecks size={15}/> Expense Log</div>
            <div className="filter-row">
              {["All", ...CATEGORIES].map(c => (
                <button
                  key={c} className={`filter-chip ${filterCat === c ? "active" : ""}`}
                  onClick={() => setFilterCat(c)}
                >{c}</button>
              ))}
            </div>
            <div className="expense-list">
              {filtered.length === 0 ? (
                <div className="no-data">No expenses{filterCat !== "All" ? ` in ${filterCat}` : ""} yet.</div>
              ) : (
                <AnimatePresence initial={false}>
                  {filtered.map(exp => (
                    <motion.div
                      key={exp.id} className="expense-row"
                      initial={{opacity:0,height:0,paddingTop:0,paddingBottom:0}}
                      animate={{opacity:1,height:"auto",paddingTop:13,paddingBottom:13}}
                      exit={{opacity:0,height:0,paddingTop:0,paddingBottom:0}}
                      transition={{duration:.22}}
                    >
                      <div className="cat-dot" style={{background: COLORS[exp.category]}}/>
                      <div className="exp-main">
                        <div className="exp-note">{exp.note}</div>
                        <div className="exp-meta">{exp.category} · {exp.date}</div>
                      </div>
                      <div className="exp-amount">−{fmt(exp.amount)}</div>
                      <button className="btn-del" onClick={() => deleteExpense(exp.id)}>
                        <Trash2 size={14}/>
                      </button>
                    </motion.div>
                  ))}
                </AnimatePresence>
              )}
            </div>
          </motion.div>
        </div>
        {/* RESET CONFIRM MODAL */}
        <AnimatePresence>
          {confirmReset && (
            <motion.div
              initial={{opacity:0}} animate={{opacity:1}} exit={{opacity:0}}
              style={{
                position:"fixed",inset:0,background:"rgba(0,0,0,.55)",
                display:"flex",alignItems:"center",justifyContent:"center",zIndex:1000
              }}
            >
              <motion.div
                initial={{scale:.92,opacity:0}} animate={{scale:1,opacity:1}} exit={{scale:.92,opacity:0}}
                style={{
                  background:"var(--surface)",border:"1px solid var(--border)",
                  borderRadius:20,padding:"32px 36px",maxWidth:360,width:"90%",
                  boxShadow:"0 24px 64px rgba(0,0,0,.5)",textAlign:"center"
                }}
              >
                <RotateCcw size={32} style={{color:"var(--red)",margin:"0 auto 16px"}}/>
                <div style={{fontWeight:800,fontSize:17,marginBottom:8}}>Reset All Data?</div>
                <div style={{color:"var(--muted)",fontSize:13,marginBottom:24}}>
                  This will permanently clear all expenses and your balance. This cannot be undone.
                </div>
                <div style={{display:"flex",gap:10,justifyContent:"center"}}>
                  <button className="btn-icon" onClick={() => setConfirmReset(false)} style={{flex:1,justifyContent:"center"}}>
                    Cancel
                  </button>
                  <button
                    className="btn-icon danger" onClick={handleReset}
                    style={{flex:1,justifyContent:"center",background:"var(--red)",color:"#fff",borderColor:"var(--red)"}}
                  >
                    Yes, Reset
                  </button>
                </div>
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}
