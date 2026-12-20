# brief.json format

`brief.json` is written fresh each morning, sealed into `brief.enc.json` with
`node tools/seal.mjs`, and never committed itself. `seal.mjs` refuses a file that
breaks these rules. This file describes the data only.

All text is plain (no HTML or Markdown), Australian spelling, no em-dashes, in the
writer's own words. Times are Australia/Adelaide wall-clock, written like `5:30 pm`.
Every `url` is either `""` or a full `https://` address copied exactly from its source.
No codes, account numbers, card numbers, passwords or amounts owed anywhere
(any run of 6 or more digits outside a URL is rejected).

```jsonc
{
  "v": 1,
  "date": "2026-12-20",                      // the brief's day (Adelaide)
  "prepared": "4:42 am Sunday 20 December",  // when it was gathered
  "summary": "One calm sentence on the shape of the day.",          // <= 200 chars
  "verse": { "text": "…", "ref": "Psalm 118:24", "version": "NET" }, // or null

  "tasks": [                                  // what the day asks for, in order; may be []
    { "text": "Check the fire ban for the trip",   // <= 90 chars, own words
      "when": "5:30 pm",                              // "" if untimed
      "note": "Before Tuesday's camping trip.",       // <= 200 chars, may be ""
      "kind": "calendar",                             // calendar | mail | job | prep | other
      "url": "" }
  ],

  "due": [                                    // job closing dates in the next 31 days
    { "date": "2027-01-06", "what": "Applications close", "where": "Role (Employer, place)", "url": "" }
  ],

  "calendar": {
    "source": "your personal Outlook calendar",
    "next": { "title": "…", "when": "Tomorrow, 5:30 pm", "where": "", "url": "" },  // or null
    "days": [                                  // today, tomorrow, then "Later this week"
      { "label": "Today, Sunday", "items": [ { "time": "9:00 am", "title": "…", "where": "", "url": "" } ] }
    ]
  },

  "mail": {
    "since": "6 pm yesterday",
    "total": 2,                                // new threads since then
    "starred": [ { "from": "Name", "summary": "What they need, own words", "url": "https://mail.google.com/…" } ],
    "look":    [ { "from": "Name", "summary": "What it says, own words",    "url": "https://mail.google.com/…" } ],
    "routine": [ { "group": "Newsletters and offers", "count": 3, "from": ["Sender", "Sender"] } ]
  },

  "news": {
    "src": "ABC News", "at": "4:45 am Sunday 20 December",
    "au":    [ { "h": "Headline, own words", "s": "One-line summary", "u": "https://…" } ],
    "world": [ … ],
    "light": [ … ]
  },

  "extras": [                                 // "Worth knowing": 0 to 4 items
    { "title": "…", "text": "…", "url": "" }
  ]
}
```

## Verse log

`tools/verses-used.txt` lists past verse references (date and reference only).
Each run picks a verse not used in the last 90 days and appends `YYYY-MM-DD Book c:v`.
