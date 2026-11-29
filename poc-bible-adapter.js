/* Kairos POC Bible adapter
 * Configure only with endpoint details and credentials supplied by POC/KCBC.
 * No scraping, third-party mirrors, or translation fallback is used.
 *
 * In config.js, after authorization:
 * window.KAIROS_POC_API = {
 *   booksUrl: "DOCUMENTED_BOOKS_ENDPOINT",
 *   chapterUrl: "DOCUMENTED_CHAPTER_ENDPOINT_WITH_{bookId}_AND_{chapter}",
 *   searchUrl: "DOCUMENTED_SEARCH_ENDPOINT_WITH_{query}", // optional
 *   headers: { Authorization: "Bearer YOUR_TOKEN" }       // if required
 * };
 */
(function(){
 'use strict';
 const cfg=()=>window.KAIROS_POC_API||{};
 const ready=()=>!!(cfg().booksUrl&&cfg().chapterUrl);
 const url=(template,values)=>String(template).replace(/\\{(bookId|chapter|query)\\}/g,(_,k)=>encodeURIComponent(values[k]??''));
 async function request(endpoint){
  const c=cfg(),res=await fetch(endpoint,{method:'GET',headers:Object.assign({Accept:'application/json'},c.headers||{}),credentials:c.credentials||'omit',cache:'no-store'});
  if(!res.ok)throw Error('POC API request failed (HTTP '+res.status+').');
  return res.json();
 }
 function list(payload){
  if(Array.isArray(payload))return payload;
  for(const k of ['books','data','results','items'])if(Array.isArray(payload&&payload[k]))return payload[k];
  return [];
 }
 function verses(payload){
  if(Array.isArray(payload))return payload;
  for(const k of ['verses','data','results'])if(Array.isArray(payload&&payload[k]))return payload[k];
  if(payload&&payload.chapter&&Array.isArray(payload.chapter.verses))return payload.chapter.verses;
  return [];
 }
 window.KairosPOC={
  isConfigured:ready,
  async getBooks(){
   if(!ready())throw Error('POC API configuration is missing. Add the authorized books and chapter endpoints to config.js.');
   const data=list(await request(cfg().booksUrl));
   if(!data.length)throw Error('The authorized POC API returned no books. Check its documented response format.');
   return data;
  },
  async getChapter(book,ch){
   if(!ready())throw Error('POC API is not configured.');
   const id=book.id??book.book_id??book.slug??book.code??book.name??book.book_name;
   if(!id)throw Error('The POC API book record has no usable identifier.');
   const payload=await request(url(cfg().chapterUrl,{bookId:id,chapter:ch}));
   const rows=verses(payload);
   return {book_title:payload.book_title||payload.book_name||book.name||book.book_name,verses:rows};
  },
  async search(query){
   if(!cfg().searchUrl)throw Error('The POC API does not have a configured search endpoint yet.');
   const payload=await request(url(cfg().searchUrl,{query}));
   return list(payload);
  }
 };
})();