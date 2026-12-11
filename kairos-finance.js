/* Kairos Finance Bridge — isolated InvestIQ account, shared read-only summaries. */
(function(){
'use strict';
const URL='https://nkkgzlxgtrnlgqmnvmjj.supabase.co';
const KEY='sb_publishable_j8DVQ7seI0aozKMDPT2Q5Q_O2zjRrhR';
const $=id=>document.getElementById(id);
const fmt=n=>'₹'+Number(n||0).toLocaleString('en-IN',{maximumFractionDigits:2});
let client=null,user=null,section='overview',cache={tx:[],manual:[],holdings:[],budgets:[],goals:[],bills:[],accounts:[]},busy=false;
function esc(s){return String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));}
function el(tag,attrs={},html=''){const n=document.createElement(tag);Object.entries(attrs).forEach(([k,v])=>n.setAttribute(k,v));n.innerHTML=html;return n;}
function setStatus(s){const n=$('kairos-finance-status');if(n)n.textContent=s;}
function showAuth(){
 const root=$('kairos-finance-app'); if(!root)return;
 root.innerHTML='<div class="kf-auth"><div class="kf-brand">InvestIQ <span>×</span> Understand Money</div><h2>Connect your financial workspace</h2><p>Your investments and money records use a separate, private InvestIQ account. Sign in here; this does not change your Kairos or Heaven login.</p><form id="kf-auth-form"><label>Email<input id="kf-email" type="email" autocomplete="username" required></label><label>Password<input id="kf-password" type="password" autocomplete="current-password" required></label><div class="kf-actions"><button type="submit">Sign in</button><button type="button" id="kf-signup">Create account</button></div><p id="kf-auth-message" aria-live="polite"></p></form></div>';
 $('kf-auth-form').addEventListener('submit',async e=>{e.preventDefault();const msg=$('kf-auth-message');msg.textContent='Signing in…';const {error}=await client.auth.signInWithPassword({email:$('kf-email').value.trim(),password:$('kf-password').value});msg.textContent=error?error.message:'Signed in.';});
 $('kf-signup').addEventListener('click',async()=>{const msg=$('kf-auth-message');msg.textContent='Creating account…';const {data,error}=await client.auth.signUp({email:$('kf-email').value.trim(),password:$('kf-password').value});msg.textContent=error?error.message:(data.session?'Account created.':'Check your email to verify the account.');});
}
function summary(){
 const income=cache.tx.filter(x=>x.direction==='INCOME').reduce((s,x)=>s+Number(x.amount),0)+cache.manual.filter(x=>x.direction==='INCOME').reduce((s,x)=>s+Number(x.amount),0);
 const expense=cache.tx.filter(x=>x.direction==='EXPENSE'&&x.category!=='Investment').reduce((s,x)=>s+Number(x.amount),0)+cache.manual.filter(x=>x.direction==='EXPENSE'&&x.category!=='Investment').reduce((s,x)=>s+Number(x.amount),0);
 const invested=cache.tx.filter(x=>x.direction==='EXPENSE'&&x.category==='Investment').reduce((s,x)=>s+Number(x.amount),0)+cache.manual.filter(x=>x.direction==='EXPENSE'&&x.category==='Investment').reduce((s,x)=>s+Number(x.amount),0);
 const cost=cache.holdings.reduce((s,x)=>s+Number(x.quantity)*Number(x.average_buy_price),0);
 const value=cache.holdings.reduce((s,x)=>s+Number(x.quantity)*Number(x.reference_price??x.average_buy_price),0);
 const bankTotal=cache.accounts.reduce((total,account)=>{const moves=cache.tx.filter(t=>t.bank_code===account.bank_code&&new Date(t.occurred_at)>=new Date(account.opening_balance_date)).reduce((sum,t)=>sum+(t.direction==='INCOME'?1:-1)*Number(t.amount),0);return total+Number(account.opening_balance)+moves;},0);
 return {income,expense,invested,cost,value,pnl:value-cost,bankTotal,openBills:cache.bills.filter(b=>!b.is_paid).length,goalCount:cache.goals.length,budgetCount:cache.budgets.length};
}
function render(){
 const root=$('kairos-finance-app');if(!root)return;
 if(!user){showAuth();setStatus('SIGN IN REQUIRED · FINANCIAL ACCOUNT');return;}
 const s=summary();
 root.innerHTML='<div class="kf-head"><div><div class="kf-brand">FINANCIAL COMMAND CENTRE</div><h2>Understand Money + InvestIQ</h2><p>Account: '+esc(user.email)+'</p></div><button id="kf-signout" class="kf-secondary">Sign out</button></div>'+
 '<nav class="kf-nav">'+[['overview','Overview'],['transactions','Transactions'],['budgets','Budgets'],['goals','Goals'],['bills','Bills'],['investments','InvestIQ']].map(([id,label])=>'<button data-kf-tab="'+id+'" class="'+(section===id?'active':'')+'">'+label+'</button>').join('')+'</nav>'+
 '<div id="kf-content"></div><p class="kf-foot">SMS entries are read from your existing Android-to-Supabase sync. A browser cannot read your phone SMS inbox directly. Market quotes and research can be delayed; no orders are placed.</p>';
 $('kf-signout').onclick=async()=>{await client.auth.signOut();};
 root.querySelectorAll('[data-kf-tab]').forEach(b=>b.onclick=()=>{section=b.dataset.kfTab;render();});
 const c=$('kf-content');
 if(section==='overview'){
 c.innerHTML='<div class="kf-metrics">'+[['Income',s.income],['Expenses',s.expense],['Investments detected',s.invested],['Portfolio cost',s.cost],['Portfolio reference value',s.value],['Unrealised P/L',s.pnl]].map(([k,v])=>'<article><small>'+k+'</small><strong>'+fmt(v)+'</strong></article>').join('')+'</div>'+
 '<div class="kf-grid"><section><h3>Bank balances</h3><div class="kf-row"><span><b>Combined tracked balance</b><small>Opening balances + detected SMS movements</small></span><strong>'+fmt(s.bankTotal)+'</strong></div>'+cache.accounts.map(ac=>{const moves=cache.tx.filter(t=>t.bank_code===ac.bank_code&&new Date(t.occurred_at)>=new Date(ac.opening_balance_date)).reduce((sum,t)=>sum+(t.direction==='INCOME'?1:-1)*Number(t.amount),0);return '<div class="kf-row"><span><b>'+esc(ac.bank_name)+'</b><small>Opening '+fmt(ac.opening_balance)+'</small></span><strong>'+fmt(Number(ac.opening_balance)+moves)+'</strong></div>';}).join('')+'</section><section><h3>Recent bank transactions</h3>'+rows(cache.tx.slice(0,8),true)+'</section><section><h3>Upcoming bills</h3>'+billRows(cache.bills.filter(x=>!x.is_paid).slice(0,8))+'</section></div>';
 }else if(section==='transactions'){
 c.innerHTML='<div class="kf-grid"><section><h3>Add transaction</h3><form id="kf-tx-form" class="kf-form"><label>Description<input name="title" required maxlength="160"></label><label>Amount (₹)<input name="amount" type="number" min=".01" step=".01" required></label><label>Type<select name="direction"><option value="EXPENSE">Expense</option><option value="INCOME">Income</option></select></label><label>Category<select name="category">'+['General','Salary','Food','Travel','Rent','Bills','Shopping','Health','Education','Investment','Other'].map(x=>'<option>'+x+'</option>').join('')+'</select></label><label>Date<input name="date" type="date" value="'+new Date().toISOString().slice(0,10)+'" required></label><button>Save transaction</button></form></section><section><h3>Recorded transactions</h3>'+rows([...cache.tx,...cache.manual].sort((a,b)=>new Date(b.occurred_at||b.occurred_on)-new Date(a.occurred_at||a.occurred_on)),false)+'</section></div>';
 $('kf-tx-form').onsubmit=async e=>{e.preventDefault();const f=new FormData(e.currentTarget);await insert('money_manual_transactions',{user_id:user.id,title:f.get('title'),amount:Number(f.get('amount')),direction:f.get('direction'),category:f.get('category'),occurred_on:f.get('date')});};
 }else if(section==='budgets'){
 c.innerHTML='<div class="kf-grid"><section><h3>Monthly budget</h3><form id="kf-budget-form" class="kf-form"><label>Category<input name="category" required maxlength="60"></label><label>Limit (₹)<input name="monthly_limit" type="number" min="1" required></label><label>Month<input name="month_start" type="month" value="'+new Date().toISOString().slice(0,7)+'" required></label><button>Save budget</button></form></section><section><h3>Your budgets</h3>'+cache.budgets.map(b=>{const ym=String(b.month_start).slice(0,7);const spent=[...cache.tx,...cache.manual].filter(t=>t.direction==='EXPENSE'&&t.category===b.category&&String(t.occurred_at||t.occurred_on||'').slice(0,7)===ym).reduce((sum,t)=>sum+Number(t.amount),0);const pct=Math.min(100,spent/Number(b.monthly_limit)*100);return '<div class="kf-budget"><b>'+esc(b.category)+' · '+ym+'</b><span>'+fmt(spent)+' / '+fmt(b.monthly_limit)+'</span><div><i style="width:'+pct+'%"></i></div></div>';}).join('')+'</section></div>';
 $('kf-budget-form').onsubmit=async e=>{e.preventDefault();const f=new FormData(e.currentTarget);await upsert('money_budgets',{user_id:user.id,category:f.get('category'),monthly_limit:Number(f.get('monthly_limit')),month_start:String(f.get('month_start'))+'-01'},'user_id,category,month_start');};
 }else if(section==='goals'){
 c.innerHTML='<div class="kf-grid"><section><h3>Savings goal</h3><form id="kf-goal-form" class="kf-form"><label>Goal<input name="title" required maxlength="120"></label><label>Target (₹)<input name="target_amount" type="number" min="1" required></label><label>Already saved (₹)<input name="saved_amount" type="number" min="0" value="0"></label><label>Target date<input name="target_date" type="date"></label><button>Save goal</button></form></section><section><h3>Your goals</h3>'+cache.goals.map(g=>'<p>'+esc(g.title)+' · '+fmt(g.saved_amount)+' / '+fmt(g.target_amount)+'</p>').join('')+'</section></div>';
 $('kf-goal-form').onsubmit=async e=>{e.preventDefault();const f=new FormData(e.currentTarget);await insert('money_goals',{user_id:user.id,title:f.get('title'),target_amount:Number(f.get('target_amount')),saved_amount:Number(f.get('saved_amount')||0),target_date:f.get('target_date')||null});};
 }else if(section==='bills'){
 c.innerHTML='<div class="kf-grid"><section><h3>Add a bill</h3><form id="kf-bill-form" class="kf-form"><label>Name<input name="title" required></label><label>Amount (₹)<input name="amount" type="number" min="1" required></label><label>Due date<input name="due_date" type="date" required></label><label>Frequency<select name="frequency"><option>ONCE</option><option>MONTHLY</option><option>QUARTERLY</option><option>YEARLY</option></select></label><button>Save bill</button></form></section><section><h3>Bill tracker</h3>'+billRows(cache.bills)+'</section></div>';
 $('kf-bill-form').onsubmit=async e=>{e.preventDefault();const f=new FormData(e.currentTarget);await insert('money_bills',{user_id:user.id,title:f.get('title'),amount:Number(f.get('amount')),due_date:f.get('due_date'),frequency:f.get('frequency'),category:'Bills'});};
 }else if(section==='investments'){
 c.innerHTML='<div class="kf-metrics">'+[['Holdings',cache.holdings.length],['Invested',fmt(s.cost)],['Reference value',fmt(s.value)],['P/L',fmt(s.pnl)]].map(([k,v])=>'<article><small>'+k+'</small><strong>'+v+'</strong></article>').join('')+'</div><section><h3>Portfolio holdings</h3>'+ (cache.holdings.length?'<div class="kf-table"><table><tr><th>Symbol</th><th>Qty</th><th>Avg buy</th><th>Reference</th><th>P/L</th></tr>'+cache.holdings.map(h=>'<tr><td>'+esc(h.symbol)+'</td><td>'+h.quantity+'</td><td>'+fmt(h.average_buy_price)+'</td><td>'+fmt(h.reference_price??h.average_buy_price)+'</td><td>'+fmt((Number(h.reference_price??h.average_buy_price)-Number(h.average_buy_price))*Number(h.quantity))+'</td></tr>').join('')+'</table></div>':'<p>No holdings found in your InvestIQ account.</p>')+'</section><section><h3>Market research</h3><p>Historical scanner uses the configured Groww connector. If the API token is not configured or expired, it will report that rather than invent data.</p><button id="kf-scan">Run NSE research scan</button><div id="kf-scan-result"></div></section>';
 $('kf-scan').onclick=async()=>{const out=$('kf-scan-result');out.textContent='Fetching market data…';try{const {data,error}=await client.functions.invoke('groww-market-data',{body:{action:'scan'}});if(error)throw error;if(!data?.configured){out.textContent=data?.error||'Market data is not configured.';return;}if(data.error)throw Error(data.error);out.innerHTML='<p>Fetched '+esc(data.fetchedAt)+' · '+esc(data.note||'')+'</p><h4>Intraday candidates</h4>'+((data.intradayTop||[]).map(x=>'<p>'+esc(x.symbol)+' · '+x.score+'/100 · '+esc(x.pattern)+'</p>').join('')||'<p>No confirmed candidates. WAIT.</p>')+'<h4>2–10 day watchlist</h4>'+((data.dailyTop||[]).map(x=>'<p>'+esc(x.symbol)+' · '+x.score+'/100 · '+esc(x.pattern)+'</p>').join('')||'<p>No confirmed candidates.</p>');}catch(e){out.textContent=e.message||'Market scan failed.';}};
 }
 root.querySelectorAll('[data-bill-paid]').forEach(b=>b.onclick=async()=>{const {error}=await client.from('money_bills').update({is_paid:true}).eq('id',b.dataset.billPaid).eq('user_id',user.id);if(error){alert(error.message);return;}await refresh();});
 setStatus('CONNECTED · INVESTIQ FINANCIAL DATA');
}
function rows(list,sms){if(!list.length)return '<p>No transactions recorded.</p>';return list.map(x=>'<div class="kf-row"><span><b>'+esc(x.merchant||x.title||'Transaction')+'</b><small>'+esc(x.category||'Other')+' · '+esc((x.occurred_at||x.occurred_on||'').slice(0,10))+' · '+(sms?'Bank sync':'Manual')+'</small></span><strong class="'+(x.direction==='INCOME'?'income':'expense')+'">'+(x.direction==='INCOME'?'+':'−')+fmt(x.amount)+'</strong></div>').join('');}
function billRows(list){return list.length?list.map(b=>'<div class="kf-row"><span><b>'+esc(b.title)+'</b><small>'+esc(b.due_date)+' · '+esc(b.frequency)+'</small></span><span>'+fmt(b.amount)+' <button data-bill-paid="'+b.id+'">'+(b.is_paid?'Paid':'Mark paid')+'</button></span></div>').join(''):'<p>No unpaid bills.</p>';}
async function refresh(){
 const tables=['money_transactions','money_manual_transactions','money_budgets','money_goals','money_bills','holdings','money_bank_accounts'];
 const qs=await Promise.all(tables.map(t=>client.from(t).select('*').eq('user_id',user.id).limit(1000)));
 if(qs.some(q=>q.error)){const err=qs.find(q=>q.error).error;setStatus('DATA ERROR · '+err.message);return;}
 [cache.tx,cache.manual,cache.budgets,cache.goals,cache.bills,cache.holdings,cache.accounts]=qs.map(q=>q.data||[]);
 // Render data from the signed-in account.
 render();
 window.KairosFinanceSnapshot=summary();
}
async function insert(table,row){const {error}=await client.from(table).insert(row);if(error){alert(error.message);return;}await refresh();}
async function upsert(table,row,onConflict){const {error}=await client.from(table).upsert(row,{onConflict});if(error){alert(error.message);return;}await refresh();}
async function boot(){
 if(!$('kairos-finance-app')||!window.supabase?.createClient){setStatus('FINANCE MODULE UNAVAILABLE');return;}
 client=window.supabase.createClient(URL,KEY,{auth:{persistSession:true,autoRefreshToken:true,storageKey:'investiq-auth-v1'}});
 const {data}=await client.auth.getSession();user=data.session?.user||null;
 client.auth.onAuthStateChange((_e,s)=>{user=s?.user||null;if(user)refresh();else{cache={tx:[],manual:[],holdings:[],budgets:[],goals:[],bills:[],accounts:[]};render();window.KairosFinanceSnapshot=null;}});
 if(user)await refresh();else showAuth();
}
window.KairosFinance={refresh:()=>user?refresh():showAuth(),summary:()=>window.KairosFinanceSnapshot||null};
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',boot);else boot();
})();