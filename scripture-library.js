/* Kairos Scripture Library — Catholic 73-book canon, Original Douay-Rheims public-domain text */
(function(){
'use strict';
const THEMES=[{"id":"love","name":"Love · സ്നേഹം","desc":"God’s love and our love for one another.","source":"https://syromalabarbible.com/topics/sneham","refs":["John 3:16","1 Corinthians 13:4","1 Corinthians 13:13","1 John 4:7","1 John 4:19","John 15:12","John 13:34","Romans 5:8","1 Peter 4:8","Song of Songs 8:7"]},{"id":"comfort","name":"Comfort · ആശ്വാസം","desc":"God’s comfort in sorrow and difficulty.","source":"https://syromalabarbible.com/topics/aswasam","refs":["Matthew 11:28","Psalm 23:1","Psalm 34:18","John 14:1","John 14:27","2 Corinthians 1:3","Psalm 46:1","Isaiah 41:10"]},{"id":"hope","name":"Hope · പ്രത്യാശ","desc":"Hope and God’s promises for the future.","source":"https://syromalabarbible.com/topics/prathyasha","refs":["Jeremiah 29:11","Romans 15:13","Hebrews 11:1","Psalm 42:5","Lamentations 3:22","Romans 8:28","Isaiah 40:31"]},{"id":"faith","name":"Faith · വിശ്വാസം","desc":"Trusting God and growing in faith.","source":"https://syromalabarbible.com/topics/viswasam","refs":["Hebrews 11:1","Mark 11:24","Matthew 17:20","James 1:6","Romans 10:17","2 Corinthians 5:7","Luke 17:5"]},{"id":"prayer","name":"Prayer · പ്രാർത്ഥന","desc":"Prayer, asking, listening and seeking God.","source":"https://syromalabarbible.com/topics/prarthana","refs":["Matthew 7:7","Philippians 4:6","1 Thessalonians 5:17","Matthew 6:6","James 5:16","Luke 11:9"]},{"id":"peace","name":"Peace · സമാധാനം","desc":"The peace Christ gives to the heart.","source":"https://syromalabarbible.com/topics/samadhanam","refs":["John 14:27","Philippians 4:7","Isaiah 26:3","Psalm 4:8","Matthew 5:9","Colossians 3:15","John 16:33"]},{"id":"strength","name":"Strength · ശക്തി","desc":"Strength for the weary and courage in the Lord.","source":"https://syromalabarbible.com/topics/shakti","refs":["Philippians 4:13","Isaiah 40:31","Psalm 28:7","Ephesians 6:10","Isaiah 40:29","Psalm 46:1","2 Timothy 1:7"]},{"id":"wisdom","name":"Wisdom · ജ്ഞാനം","desc":"Wisdom that comes from God.","source":"https://syromalabarbible.com/topics/jnanam","refs":["James 1:5","Proverbs 3:5","Proverbs 9:10","Proverbs 2:6","Wisdom 7:7","Sirach 1:1","Psalm 111:10"]},{"id":"forgiveness","name":"Forgiveness · ക്ഷമ","desc":"Receiving forgiveness and forgiving one another.","source":"https://syromalabarbible.com/topics/kshama","refs":["Matthew 6:14","Ephesians 4:32","Colossians 3:13","Matthew 18:21","Matthew 18:22","Luke 6:37","1 John 1:9"]},{"id":"thanksgiving","name":"Thanksgiving · നന്ദി","desc":"Gratitude and praise in everyday life.","source":"https://syromalabarbible.com/topics/nandi","refs":["1 Thessalonians 5:18","Psalm 100:4","Colossians 3:17","Psalm 107:1","Philippians 4:6"]},{"id":"family","name":"Family · കുടുംബം","desc":"Family life, parents and children.","source":"https://syromalabarbible.com/topics/kudumbam","refs":["Joshua 24:15","Ephesians 6:1","Ephesians 6:4","Proverbs 22:6","Colossians 3:20","Psalm 127:3"]},{"id":"fear-not","name":"Fear Not · ഭയപ്പെടേണ്ടാ","desc":"God’s assurance when fear comes.","source":"https://syromalabarbible.com/topics/bhayam-venda","refs":["Isaiah 41:10","Joshua 1:9","Psalm 27:1","2 Timothy 1:7","Psalm 56:3","Deuteronomy 31:6","Matthew 10:28"]},{"id":"healing","name":"Healing · രോഗശാന്തി","desc":"Prayer and Scripture for healing.","source":"https://syromalabarbible.com/topics/rogashanti","refs":["Jeremiah 30:17","Psalm 103:3","James 5:15","Exodus 15:26","Isaiah 53:5","Matthew 8:17"]},{"id":"grace","name":"Grace · ദൈവകൃപ","desc":"The grace and strength God freely gives.","source":"https://syromalabarbible.com/topics/daivakrupa","refs":["Ephesians 2:8","2 Corinthians 12:9","Titus 2:11","Hebrews 4:16","John 1:16"]}];

const BOOKS=[["Genesis","genesis",50],["Exodus","exodus",40],["Leviticus","leviticus",27],["Numbers","numbers",36],["Deuteronomy","deuteronomy",34],["Joshua (Josue)","josue",24],["Judges","judges",21],["Ruth","ruth",4],["1 Samuel (1 Kings)","1-kings",31],["2 Samuel (2 Kings)","2-kings",24],["1 Kings (3 Kings)","3-kings",22],["2 Kings (4 Kings)","4-kings",25],["1 Chronicles","1-paralipomenon",29],["2 Chronicles","2-paralipomenon",36],["Ezra","1-esdras",10],["Nehemiah","2-esdras",13],["Tobit","tobias",14],["Judith","judith",16],["Esther","esther",16],["1 Maccabees","1-machabees",16],["2 Maccabees","2-machabees",15],["Job","job",42],["Psalms","psalms",150],["Proverbs","proverbs",31],["Ecclesiastes","ecclesiastes",12],["Song of Songs","canticle-of-canticles",8],["Wisdom","wisdom",19],["Sirach (Ecclesiasticus)","ecclesiasticus",51],["Isaiah","isaie",66],["Jeremiah","jeremie",52],["Lamentations","lamentations",5],["Baruch","baruch",6],["Ezekiel","ezechiel",48],["Daniel","daniel",14],["Hosea","osee",14],["Joel","joel",3],["Amos","amos",9],["Obadiah","abdias",1],["Jonah","jonas",4],["Micah","micheas",7],["Nahum","nahum",3],["Habakkuk","habacuc",3],["Zephaniah","sophonias",3],["Haggai","aggeus",2],["Zechariah","zacharias",14],["Malachi","malachie",4],["Matthew","matthew",28],["Mark","mark",16],["Luke","luke",24],["John","john",21],["Acts","acts",28],["Romans","romans",16],["1 Corinthians","1-corinthians",16],["2 Corinthians","2-corinthians",13],["Galatians","galatians",6],["Ephesians","ephesians",6],["Philippians","philippians",4],["Colossians","colossians",4],["1 Thessalonians","1-thessalonians",5],["2 Thessalonians","2-thessalonians",3],["1 Timothy","1-timothy",6],["2 Timothy","2-timothy",4],["Titus","titus",3],["Philemon","philemon",1],["Hebrews","hebrews",13],["James","james",5],["1 Peter","1-peter",5],["2 Peter","2-peter",3],["1 John","1-john",5],["2 John","2-john",1],["3 John","3-john",1],["Jude","jude",1],["Revelation (Apocalypse)","apocalypse",22]];
const KEY='kairos.scripture.saved.v1';
const $=(s,r=document)=>r.querySelector(s),esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
let root=null,mode='themes',theme='spirit',book='john',chapter=1,cache={};
const LANG_KEY='kairos.scripture.language.v2';
let language=localStorage.getItem(LANG_KEY)||'both',malBiblePromise=null;
const MAL_BOOK_ALIASES={'josue':'Joshua','1-kings':'1 Samuel','2-kings':'2 Samuel','3-kings':'1 Kings','4-kings':'2 Kings','1-paralipomenon':'1 Chronicles','2-paralipomenon':'2 Chronicles','1-esdras':'Ezra','2-esdras':'Nehemiah','tobias':'Tobit','1-machabees':'1 Maccabees','2-machabees':'2 Maccabees','psalms':'Psalms','canticle-of-canticles':'Song of Solomon','ecclesiasticus':'Sirach','isaie':'Isaiah','jeremie':'Jeremiah','ezechiel':'Ezekiel','osee':'Hosea','abdias':'Obadiah','jonas':'Jonah','micheas':'Micah','habacuc':'Habakkuk','sophonias':'Zephaniah','aggeus':'Haggai','zacharias':'Zechariah','malachie':'Malachi','apocalypse':'Revelation'};
function normBook(s){return String(s||'').toLowerCase().replace(/[^\\p{L}\\p{N}]/gu,'');}
async function loadMalayalamBible(){
 if(!window.KairosPOC||!window.KairosPOC.isConfigured())throw Error('POC Malayalam Bible API is not configured. Authorized API access and its endpoint documentation are required. Open Thiruvachanam.in to read the official text meanwhile.');
 if(!malBiblePromise)malBiblePromise=window.KairosPOC.getBooks();
 return malBiblePromise;
}
async function malChapter(slug,ch){
 const key='ml/'+slug+'/'+ch;if(cache[key])return cache[key];
 const books=await loadMalayalamBible();
 const wanted=MAL_BOOK_ALIASES[slug]||((BOOKS.find(b=>b[1]===slug)||[])[0]||slug).replace(/\\s*\\([^)]*\\)/g,'');
 const found=books.find(b=>normBook(b.name||b.book_name||b.long_name)===normBook(wanted)||normBook(b.slug||b.id)===normBook(slug))||(slug==='psalms'?books.find(b=>/സങ്കീർത്തന|സങ്കീര്‍ത്തന|സങ്കീർത്തങ്ങൾ|സങ്കീര്‍ത്തങ്ങള്/.test(String(b.name||b.book_name||b.long_name||''))):null);
 if(!found)throw Error('ഈ പുസ്തകം അംഗീകൃത POC API പട്ടികയിൽ കണ്ടെത്താനായില്ല.');
 const data=await window.KairosPOC.getChapter(found,ch);
 if(!data||!Array.isArray(data.verses)||!data.verses.length)throw Error('ഈ POC അധ്യായത്തിലെ വചനങ്ങൾ ലഭ്യമല്ല.');
 const normalized={book_title:data.book_title||found.name||wanted,verses:data.verses.map(v=>({verse:Number(v.verse||v.verse_number||v.number),text:String(v.text||v.verse_text||v.content||'').trim()})).filter(v=>v.text)};
 cache[key]=normalized;return normalized;
}

const saved=()=>{try{return JSON.parse(localStorage.getItem(KEY)||'[]')}catch{return []}};
const persist=x=>localStorage.setItem(KEY,JSON.stringify(x));
function shell(){if(root)return;root=document.createElement('div');root.className='ksl';root.innerHTML='<div class="ksl-head"><div><div class="ksl-kicker">KAIROS · FOR HEAVEN</div><h2>Scripture Library</h2><p>Let the Word meet you where you are.</p></div><div class="ksl-head-actions"><button class="ksl-close" aria-label="Close">×</button></div></div><div class="ksl-language-bar"><strong>ഭാഷ / Bible language</strong><label for="ksl-language-select">Choose language</label><select id="ksl-language-select" data-language aria-label="Bible language"><option value="both" '+(language==='both'?'selected':'')+'>മലയാളം + English</option><option value="ml" '+(language==='ml'?'selected':'')+'>മലയാളം</option><option value="en" '+(language==='en'?'selected':'')+'>English</option></select><span>English + Malayalam · translation availability shown in each reading</span></div><div class="ksl-tabs"><button data-mode="themes" class="active">Themes</button><button data-mode="saved">Saved verses</button></div><div class="ksl-body"></div><div class="ksl-credit">POC references sourced from SyroMalabarBible.com. Malayalam text remains on the original source website; Kairos stores references and source links only.</div>';document.body.appendChild(root);root.addEventListener('click',click);root.addEventListener('change',change);root.addEventListener('keydown',e=>{if(e.key==='Enter'&&e.target.matches('[data-search]'))search(e.target.value)});}
function open(){shell();root.classList.add('open');document.body.style.overflow='hidden';render();}
function close(){if(root)root.classList.remove('open');document.body.style.overflow='';}
function render(){if(!root)return;root.querySelectorAll('[data-mode]').forEach(b=>b.classList.toggle('active',b.dataset.mode===mode));const body=$('.ksl-body',root);if(mode==='themes')body.innerHTML='<div class="ksl-intro">A simple Scripture library organised by spiritual themes. These are the references currently listed in the P.O.C. Bible website’s own topic collections. Choose a theme, then open the original source to read the Malayalam passage.</div><div class="ksl-grid">'+THEMES.map(t=>'<button class="ksl-theme" data-theme="'+t.id+'"><strong>'+esc(t.name)+'</strong><span>'+esc(t.desc)+'</span><small>'+t.refs.length+' selected passages · Catholic Bible</small></button>').join('')+'</div>';
else if(mode==='books')body.innerHTML='<div class="ksl-intro">Explore the complete Catholic canon, including Tobit, Judith, Wisdom, Sirach and the other deuterocanonical books. <a href="https://thiruvachanam.in/" target="_blank" rel="noopener noreferrer">Open the official POC Malayalam Bible ↗</a></div><div class="ksl-bookpick"><select data-book>'+BOOKS.map(b=>'<option value="'+b[1]+'" '+(book===b[1]?'selected':'')+'>'+esc(b[0])+'</option>').join('')+'</select><select data-chapter>'+Array.from({length:(BOOKS.find(b=>b[1]===book)||BOOKS[0])[2]},(_,i)=>'<option '+(i+1===chapter?'selected':'')+' value="'+(i+1)+'">Chapter '+(i+1)+'</option>').join('')+'</select><button data-load>Read chapter</button></div><div class="ksl-verses" data-verses><p class="ksl-muted">Choose a book and chapter to read.</p></div>';
else if(mode==='saved')body.innerHTML='<div class="ksl-intro">Your personally saved passages stay on this device.</div><div class="ksl-list">'+saved().map(v=>'<article class="ksl-passage"><div class="ksl-ref">'+esc(v.ref)+'</div><p>'+esc(v.text)+'</p><button data-remove="'+esc(v.id)+'">Remove</button></article>').join('')+(saved().length?'':'<p class="ksl-muted">No saved passages yet. Save a verse from any theme or chapter.</p>')+'</div>';
else body.innerHTML='<div class="ksl-intro">Search words and phrases across the complete Douay-Rheims Bible.</div><div class="ksl-search"><input data-search placeholder="Search: Holy Spirit, wisdom, mercy…"><button data-search-go>Search</button></div><div class="ksl-results" data-results></div>';
}
function themeView(id){const t=THEMES.find(x=>x.id===id);if(!t)return;theme=id;mode='theme';render();const body=$('.ksl-body',root);body.innerHTML='<button class="ksl-back" data-back>← All themes</button><h3 class="ksl-theme-title">'+esc(t.name)+'</h3><p class="ksl-intro">'+esc(t.desc)+'</p><div class="ksl-theme-meta"><span>'+t.refs.length+' references listed by the POC Bible source</span><span>മലയാളം · P.O.C.</span></div><div class="ksl-list">'+t.refs.map((r,i)=>'<article class="ksl-passage ksl-theme-passage"><div class="ksl-ref"><span>'+(i+1)+'.</span> '+esc(r)+'</div><div class="ksl-passage-actions"><a class="ksl-read-button" href="'+esc(t.source)+'" target="_blank" rel="noopener noreferrer">Read POC passage ↗</a><button data-save-ref="'+esc(r)+'" aria-label="Save '+esc(r)+'">☆ Save</button></div></article>').join('')+'</div><p class="ksl-source-note">References are taken from the P.O.C. topic collection. Open the source page to read the Malayalam verse and follow its exact chapter link.</p><p><a href="'+esc(t.source)+'" target="_blank" rel="noopener noreferrer">Open original POC topic page ↗</a></p>';}
function parseRef(ref){const m=ref.match(/^(.+?)\s+(\d+)(?::(\d+)(?:[–-](\d+))?)?/);if(!m)return null;let name=m[1].toLowerCase().replace(/\s*\(.*\)/,'').replace(/\s+/g,' ');const alias={'psalm':'psalms','psalms':'psalms','1 samuel':'1-kings','2 samuel':'2-kings','1 kings':'3-kings','2 kings':'4-kings','joshua':'josue','ezra':'1-esdras','nehemiah':'2-esdras','1 chronicles':'1-paralipomenon','2 chronicles':'2-paralipomenon','song of songs':'canticle-of-canticles','sirach':'ecclesiasticus','ecclesiasticus':'ecclesiasticus','isaiah':'isaie','jeremiah':'jeremie','hosea':'osee','obadiah':'abdias','jonah':'jonas','micah':'micheas','habakkuk':'habacuc','zephaniah':'sophonias','haggai':'aggeus','zechariah':'zacharias','malachi':'malachie','revelation':'apocalypse'};const b=BOOKS.find(x=>x[0].toLowerCase()===name)||BOOKS.find(x=>x[1]===alias[name]);return b?{slug:b[1],name:b[0],chapter:Number(m[2]),verse:m[3]?Number(m[3]):null,verseEnd:m[4]?Number(m[4]):(m[3]?Number(m[3]):null)}:null;}
async function chapterLoad(slug,ch){
 const key=slug+'/'+ch;if(cache[key])return cache[key];
 const bookMeta=BOOKS.find(b=>b[1]===slug);
 const bookName=bookMeta?bookMeta[0].replace(/\\s*\\([^)]*\\)/g,''):slug;
 const isPsalm=slug==='psalms';
 const candidates=[
  'https://thedouayrheims.com/api/chapter/'+encodeURIComponent(slug)+'/'+encodeURIComponent(ch),
  ...(isPsalm?['https://thedouayrheims.com/api/chapter/psalm/'+encodeURIComponent(ch),'https://thedouayrheims.com/api/chapter/psalms/'+encodeURIComponent(ch)]:[]),
  'https://bible-api.com/'+encodeURIComponent(bookName+' '+ch)+'?translation=dra',
  ...(isPsalm?['https://bible-api.com/'+encodeURIComponent('Psalm '+ch)+'?translation=dra']:[])
 ];
 const errors=[];
 for(const url of candidates){
  try{
   const controller=typeof AbortController!=='undefined'?new AbortController():null;
   const timer=controller?setTimeout(()=>controller.abort(),15000):null;
   let response;
   try{response=await fetch(url,{method:'GET',headers:{Accept:'application/json'},cache:'no-cache',signal:controller?controller.signal:undefined});}
   finally{if(timer)clearTimeout(timer);}
   if(!response.ok)throw Error('HTTP '+response.status);
   const raw=await response.json();
   const rawVerses=Array.isArray(raw)?raw:(raw.verses||raw.data?.verses||raw.chapter?.verses);
   if(!Array.isArray(rawVerses)||!rawVerses.length)throw Error('Unexpected or empty chapter response');
   const normalized=rawVerses.map(v=>({verse:Number(v.verse||v.verse_number||v.number),text:String(v.text||v.verse_text||v.content||'').trim()})).filter(v=>v.text);
   if(!normalized.length)throw Error('No verse text in response');
   const data={book_title:raw.book_title||raw.book_name||raw.reference||bookName,chapter:Number(ch),verses:normalized};
   cache[key]=data;return data;
  }catch(e){errors.push(new URL(url).hostname+': '+(e.name==='AbortError'?'timed out':e.message||'network error'));}
 }
 throw Error('Unable to load '+bookName+' '+ch+'. Alternate sources failed: '+errors.join(' · ')+'. Please check internet or try again.');
}
async function readChapter(slug,ch,focus){
 const target=$('[data-verses]',root);if(!target)return;
 target.innerHTML='<p class="ksl-muted">'+(language==='ml'?'തിരുവചനം തുറക്കുന്നു…':'Opening Scripture…')+'</p>';
 try{
  let d,mlData=null,mlNotice='';
  if(language==='ml')d=await malChapter(slug,ch);
  else d=await chapterLoad(slug,ch);
  if(language==='both'){
   try{
    if(!window.KairosPOC||!window.KairosPOC.isConfigured())throw Error('Authorized POC API access is not configured yet.');
    mlData=await malChapter(slug,ch);
   }catch(e){mlNotice='Malayalam POC text is not connected yet. English is shown below; open the official Malayalam reader for now.';}
  }
  const bookMeta=BOOKS.find(b=>b[1]===slug),bookName=d.book_title||(bookMeta?bookMeta[0]:slug);
  const normalize=rows=>{const ordered=(Array.isArray(rows)?rows:[]).slice().sort((a,b)=>Number(a.verse)-Number(b.verse));if(!ordered.length)throw Error('This chapter returned no verses. Please retry.');if(ordered.some((v,i)=>!Number.isInteger(Number(v.verse))||Number(v.verse)!==i+1||!String(v.text||'').trim()))throw Error('The chapter data appears incomplete or out of order. It has not been displayed as a complete chapter.');return ordered;};
  const ordered=normalize(d.verses),mlOrdered=mlData?normalize(mlData.verses):null;
  const selected=focus?ordered.filter(v=>Number(v.verse)>=Number(focus.start)&&Number(v.verse)<=Number(focus.end)):ordered;
  if(focus&&!selected.length)throw Error('Verse '+focus+' was not found in '+bookName+' '+ch+'.');
  const mlSelected=mlOrdered?(focus?mlOrdered.filter(v=>Number(v.verse)>=Number(focus.start)&&Number(v.verse)<=Number(focus.end)):mlOrdered):[];
  const chapterCount=bookMeta?bookMeta[2]:ch;
  const verseHtml=selected.map(v=>{
   const ml=mlSelected.find(x=>Number(x.verse)===Number(v.verse));
   const enBlock=language==='both'?'<small class="ksl-translation-label">ENGLISH · DOUAY-RHEIMS</small>':'';
   const mlBlock=language==='both'?(ml?'<div class="ksl-translation"><small class="ksl-translation-label">മലയാളം · POC</small><p>'+esc(ml.text)+'</p></div>':''):'';
   const textBlock=language==='ml'?esc(v.text):'<div class="ksl-translation">'+enBlock+'<p>'+esc(v.text)+'</p></div>'+mlBlock;
   return '<article class="ksl-verse" id="ksl-v-'+v.verse+'"><sup>'+v.verse+'</sup><div class="ksl-verse-content">'+textBlock+'</div><button data-save-verse data-ref="'+esc(bookName+' '+ch+':'+v.verse)+'" data-text="'+esc(v.text)+'" title="Save verse">☆</button></article>';
  }).join('');
  const nav='<div class="ksl-chapter-nav">'+(ch>1?'<button data-chapter-nav="'+(ch-1)+'">← Previous chapter</button>':'<span></span>')+(ch<chapterCount?'<button data-chapter-nav="'+(ch+1)+'">Next chapter →</button>':'')+'</div>';
  target.innerHTML=(focus?'':'<div class="ksl-chapter-head"><h3>'+esc(bookName)+'</h3><span>Chapter '+ch+'</span></div>')+(mlNotice?'<p class="ksl-muted">'+esc(mlNotice)+' <a href="https://thiruvachanam.in/" target="_blank" rel="noopener noreferrer">Open POC Malayalam Bible ↗</a></p>':'')+verseHtml+(focus?'':'<div class="ksl-chapter-foot">'+ordered.length+' verses</div>'+nav);
 }catch(e){
  const msg=String(e.message||e);
  target.innerHTML='<p class="ksl-error">'+esc(msg)+'</p>'+(language!=='en'?'<p><a href="https://thiruvachanam.in/" target="_blank" rel="noopener noreferrer">Open official POC Malayalam Bible ↗</a></p>':'')+'<button data-retry-chapter>Retry</button>';
 }
}
async function openRef(ref){const p=parseRef(ref);if(!p)return;mode='books';book=p.slug;chapter=p.chapter;render();await readChapter(book,chapter,p.verse?{start:p.verse,end:p.verseEnd||p.verse}:null);}
async function search(q){
 const target=$('[data-results]',root);if(!q.trim())return;
 target.innerHTML='<p class="ksl-muted">Searching Scripture…</p>';
 if(language==='ml'){
  try{
   if(!window.KairosPOC||!window.KairosPOC.isConfigured())throw Error('Malayalam POC search requires authorized API access and a documented search endpoint. Open Thiruvachanam.in for the official reader meanwhile.');
   const rows=await window.KairosPOC.search(q);
   target.innerHTML=rows.map(x=>{
    const ref=x.reference||x.heading||[x.book_name||x.book||'',x.chapter||'',x.verse||''].filter(Boolean).join(' ');
    const txt=x.text||x.verse_text||x.content||'';
    return '<article class="ksl-passage"><div class="ksl-ref">'+esc(ref)+'</div><p>'+esc(txt)+'</p></article>';
   }).join('')||'<p class="ksl-muted">No matching POC verses found.</p>';
  }catch(e){target.innerHTML='<p class="ksl-error">'+esc(e.message)+'</p><p><a href="https://thiruvachanam.in/" target="_blank" rel="noopener noreferrer">Open official POC Malayalam Bible ↗</a></p>';}
  return;
 }
 try{
  const url='https://thedouayrheims.com/api/search?q='+encodeURIComponent(q)+'&scope=verses&limit=50';
  let r;
  try{r=await fetch(url,{headers:{Accept:'application/json'},cache:'no-store'});}
  catch(e){throw Error('Could not reach the Bible search service. Check your connection or content blocker, then retry.');}
  if(!r.ok)throw Error('Bible search service returned HTTP '+r.status+'.');
  const d=await r.json();
  if(!d||!Array.isArray(d.results))throw Error('Bible search returned an unexpected response.');
  target.innerHTML=d.results.map(x=>'<article class="ksl-passage"><div class="ksl-ref">'+esc(x.heading)+'</div>'+(x.verses||[]).map(v=>'<p>'+esc(v.text)+'</p>').join('')+'<button data-open-ref="'+esc(x.bookName+' '+x.chapter+':'+((x.verses||[])[0]?.verse||1))+'">Open chapter ↗</button></article>').join('')||'<p class="ksl-muted">No matching verses found.</p>';
 }catch(e){target.innerHTML='<p class="ksl-error">'+esc(e.message)+'</p>';}
}
function saveVerse(ref,text){const all=saved();if(all.some(x=>x.ref===ref))return;all.unshift({id:Date.now().toString(36)+Math.random().toString(36).slice(2,5),ref,text});persist(all);render();}
function click(e){const b=e.target.closest('button');if(!b)return;if(b.classList.contains('ksl-close')){close();return;}if(b.dataset.mode){mode=b.dataset.mode;render();return;}if(b.dataset.theme){themeView(b.dataset.theme);return;}if(b.hasAttribute('data-back')){mode='themes';render();return;}if(b.dataset.load){book=$('[data-book]',root).value;chapter=Number($('[data-chapter]',root).value);readChapter(book,chapter);return;}if(b.dataset.chapterNav){chapter=Number(b.dataset.chapterNav);const sel=$('[data-chapter]',root);if(sel)sel.value=String(chapter);readChapter(book,chapter);return;}if(b.hasAttribute('data-retry-chapter')){readChapter(book,chapter);return;}if(b.dataset.openRef){openRef(b.dataset.openRef);return;}if(b.dataset.saveRef){const ref=b.dataset.saveRef;saveVerse(ref,'Saved passage reference — open to read the full text.');b.textContent='Saved ✓';return;}if(b.hasAttribute('data-save-verse')){saveVerse(b.dataset.ref,b.dataset.text);b.textContent='★';return;}if(b.dataset.remove){persist(saved().filter(x=>x.id!==b.dataset.remove));render();return;}if(b.hasAttribute('data-search-go'))search($('[data-search]',root).value);}
function change(e){if(e.target.matches('[data-language]')){language=e.target.value;localStorage.setItem(LANG_KEY,language);render();if(mode==='books')readChapter(book,chapter);return;}if(e.target.matches('[data-book]')){book=e.target.value;const b=BOOKS.find(x=>x[1]===book);$('[data-chapter]',root).innerHTML=Array.from({length:b[2]},(_,i)=>'<option value="'+(i+1)+'">Chapter '+(i+1)+'</option>').join('');chapter=1;}}
window.KairosScripture={open,close};
})();