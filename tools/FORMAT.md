# brief.json format (v2)

`brief.json` is written fresh each morning, sealed into `brief.enc.json` with
`node tools/seal.mjs`, and never committed itself. `seal.mjs` refuses a file that
breaks these rules. This file describes the data only.

All text is plain (no HTML or Markdown), Australian spelling, no em-dashes, in the
writer's own words. Every `url` is either `""` or a full `https://` address copied
exactly from its source. No codes, account numbers, card numbers, passwords or
amounts owed anywhere (any run of 6 or more digits outside a URL is rejected).

Times are ISO 8601 with their UTC offset (`2026-12-21T17:30:00+10:30`). The page
shows them in whatever time zone the reader's device is in, works out "today",
"tomorrow" and "next up" itself, shows sunrise and sunset for that time zone, and
picks the holidays for that state.

```jsonc
{
  "v": 2,
  "date": "2026-12-20",                      // the brief's day
  "tz": "Australia/Adelaide",                // time zone the brief was gathered in
  "prepared": "2026-12-20T04:12:00+10:30",   // when it was gathered
  "summary": "One calm sentence on the shape of the day.",          // <= 200 chars

  "verse": { "text": "…", "ref": "Psalm 118:24", "version": "NET" }, // or null
  "thought": "One to three short, bold sentences to carry into the day.", // <= 200 chars
  "gratitude": "Today's gratitude prompt, as a question.",           // <= 120 chars

  "tasks": [                                  // what the day asks for, in order; may be []
    { "text": "Check the fire ban for the trip",   // <= 90 chars, own words
      "at": "2026-12-21T17:30:00+10:30",              // "" if untimed
      "note": "Before Saturday's camping trip.",       // <= 200 chars, may be ""
      "kind": "prep",                                 // calendar | mail | job | prep | other
      "url": "" }
  ],

  "due": [                                    // job closing dates in the next 31 days
    { "date": "2027-01-06", "what": "Applications close", "where": "Role (Employer, place)", "url": "" }
  ],

  "holidays": [                               // public holidays in the next 7 days, per state
    { "date": "2026-12-25", "name": "Christmas Day", "states": ["SA", "QLD"] }
  ],

  "calendar": {
    "source": "your personal Outlook calendar",
    "events": [                               // today to 7 days ahead, oldest first
      { "start": "2026-12-21T17:30:00+10:30", "end": "2026-12-21T17:45:00+10:30", "allDay": false,
        "title": "…", "where": "", "url": "" },
      { "start": "2026-12-25", "allDay": true, "title": "…", "where": "", "url": "" }
    ]
  },

  "mail": {
    "since": "6 pm yesterday",
    "total": 2,                                // new threads since then
    "starred": [ { "from": "Name", "summary": "What they need, own words", "url": "https://mail.google.com/…", "flagged": true } ],  // starred threads in the inbox; flagged = starred by this run
    "look":    [ { "from": "Name", "summary": "What it says, own words",    "url": "https://mail.google.com/…" } ],
    "routine": [ { "group": "Newsletters and offers", "count": 3, "from": ["Sender", "Sender"] } ],
    "filed": { "count": 12, "labels": [ { "name": "Shopping", "count": 4 } ] }   // optional: threads this run filed into labels and archived (up to 8 labels)
  },

  "news": {
    "src": "ABC News, SBS News, Reuters", "at": "2026-12-20T04:15:00+10:30",   // outlets used, <= 120 chars
    "au": [
      { "h": "Neutral headline, own words",   // <= 90 chars
        "s": "One-line factual summary",      // <= 200 chars
        "u": "https://…",                     // the story itself, free to read where possible
        "src": "ABC News",                    // optional: the outlet that "u" points to
        "angles": [                           // optional, for political or contested stories: up to 3
          { "who": "Government", "s": "Its position, fairly and in comparable terms" }   // who <= 40, s <= 160
        ],
        "more": [                             // optional: up to 3 other outlets' coverage of the same story
          { "src": "The Australian", "u": "https://…" }
        ] }
    ],
    "world": [ … ],
    "light": [ … ]
  },

  "extras": [                                 // "Worth knowing": 0 to 4 items
    { "title": "…", "text": "…", "url": "" }
  ]
}
```

## Ezra's optional parts

The page works without any of these; add them when there is something true to say.

```jsonc
{
  "signoff": "One short, warm closing line.",  // <= 120, Ezra's closing line
  "answersTo": "you@example.com",       // where the page's "Send to Ezra" email goes (the reader's own address, given in the task)

  "ask": [                                    // 0 to 3 short, polite questions; only when an answer would change a future brief or reminder
    { "id": "campsite-booked-2027-01-09",  // lower-case, stable for the same question (the page hides ids already answered or skipped)
      "q": "Is your campsite booked?",   // <= 140
      "why": "Sites must be booked before you arrive.", // <= 120, optional
      "opts": ["Booked", "Not yet"] }                          // optional, up to 3 quick answers of <= 30
  ],

  "evening": {                                // what Today shows from 5 pm: tomorrow at a glance
    "summary": "One calm sentence about tomorrow.",            // <= 200
    "tonight": [ { "text": "Check the campsite booking", "note": "Why, in a line." } ],  // 0 to 4 things worth doing tonight for tomorrow
    "verse": { "text": "…", "ref": "Psalm 4:8", "version": "NET" },   // a short evening verse, or null
    "rest": "One quiet line to close the day."                 // <= 200, optional
  },

  "week": {                                   // Sundays only: the week ahead
    "ahead": [ { "t": "Saturday: camping", "s": "One line on it." } ],   // up to 6; t <= 60, s <= 200
    "focus": "One gentle line on what would make the week go well."         // <= 200, optional
  },

  "trips": [                                  // outdoor places on the calendar in the next 7 days, up to 3
    { "place": "Example National Park", "date": "2027-01-09", "what": "Camping",
      "district": "Example District",       // the fire weather district
      "rating": "",                           // "", "No rating", "Moderate", "High", "Extreme" or "Catastrophic" ("" = not issued yet)
      "ban": null,                            // true, false, or null if not declared yet
      "alerts": [ { "t": "Park closure, fire restriction or booking notice, in own words", "url": "https://…" } ],  // up to 4
      "src": "Checked 4:40 am with the parks service and fire service.", "url": "https://…" }
  ]
}
```

Job closing dates: one `due` item per role, so each can be marked Applied or Not for me on the page.

## Answers for Ezra

When the reader answers Ezra's questions or marks a role, the page opens an email to themselves
with the subject "Answers for Ezra". Each run reads those emails (from the reader's own address,
last 30 days) and uses them: it doesn't ask an answered question again, drops roles marked
Applied or Not for me from `due`, and lets the answers shape tasks, prep and trip checks.

## Verse log

`tools/verses-used.txt` lists past verse references (date and reference only).
Each run picks a verse not used in the last 90 days and appends `YYYY-MM-DD Book c:v`.
