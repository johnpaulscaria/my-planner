# Kairos Malayalam POC Bible integration

Kairos now has a POC-only adapter boundary. It does not scrape Thiruvachanam.in, use a scraped mirror, or substitute another Malayalam translation.

## What is ready
- Scripture Library loads the POC adapter before the reader.
- Malayalam chapter reading calls the adapter and validates sequential, non-empty verse data before displaying a chapter.
- Malayalam search calls the adapter's optional search endpoint.
- English remains on the separate Douay-Rheims source.
- The official Thiruvachanam.in reader is linked as a fallback.

## What is still required
The site FAQ says programmatic verse access is for registered users. Obtain API access and the current API documentation from POC/KCBC first. Do not put a private API token in a public repository. If a token is required, use a server-side proxy or a private deployment secret.

## Configure after receiving the official API documentation
In the private deployment configuration loaded by index.html (currently config.js), set:

```js
window.KAIROS_POC_API = {
  booksUrl: "EXACT_BOOKS_ENDPOINT_FROM_POC_DOCUMENTATION",
  chapterUrl: "EXACT_CHAPTER_ENDPOINT_WITH_{bookId}_AND_{chapter}",
  searchUrl: "EXACT_SEARCH_ENDPOINT_WITH_{query}", // optional
  headers: { Authorization: "Bearer YOUR_PRIVATE_TOKEN" }, // only if required
  credentials: "omit"
};
```

The chapter URL template must contain `{bookId}` and `{chapter}`; the search URL template must contain `{query}`. The adapter accepts a JSON array or an object containing `books`, `data`, `results`, or `items` for the book/search list, and a chapter array or an object containing `verses`, `data`, `results`, or `chapter.verses`. Verse records should expose a verse number (`verse`, `verse_number`, or `number`) and text (`text`, `verse_text`, or `content`).

These are Kairos' adapter expectations, not claims about Thiruvachanam's actual API schema. Map the documented POC response to this contract after API access is granted.
