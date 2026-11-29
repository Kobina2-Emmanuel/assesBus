# assesBus

**AI-assisted assessment and marking for mathematics teachers.**

assesBus lets teachers create tests, have students answer online or upload photos of their working, and mark against a teacher-approved marking scheme with AI assistance. The teacher always reviews and approves the final score. Results export to CSV with student names.

Built at the Swedru School of Business to make marking faster and more consistent, especially for interns marking mathematics scripts.

> **Status:** Under active development. Teacher accounts, classes, student login, objective tests, score export and AI-drafted marking schemes are in place. Photo upload and AI marking of worked solutions are in progress (see [Roadmap](#roadmap)).

## Features

### Available now
- Teacher sign-up and login (email and password)
- Create classes, each visible only to its owning teacher
- Upload a class list (CSV or text) with automatic short student codes (001, 002, ...)
- Reset a student's lost code
- Row-level security so teachers only see their own data
- Student login with class, name and code
- Objective tests with instant auto-marking
- CSV export of scores with student names
- AI-drafted questions and marking schemes, reviewed and edited by the teacher before publishing

### In progress
- Photo upload of handwritten working with in-browser compression and retake preview
- AI marking of worked solutions (method and answer marks, with a short reason and confidence flag)

### Planned
- Theory answer marking against a step-by-step marking scheme
- Teacher review queue to approve or adjust AI scores
- Maths rendering with KaTeX

## Tech stack

| Layer | Technology |
|---|---|
| Front end | React, Vite, Tailwind CSS, KaTeX |
| Database, auth, storage | Supabase (PostgreSQL with row-level security) |
| AI marking | Groq, called via a serverless function |
| Hosting and serverless | Vercel |

## Getting started

### Prerequisites
- Node.js 18 or later
- A free [Supabase](https://supabase.com) account

### Installation

```bash
git clone https://github.com/<your-username>/assessus.git
cd assessus
npm install
```

### Database setup

1. Create a new Supabase project.
2. Open **SQL Editor**, paste the contents of `supabase/schema.sql` and run it.
3. Go to **Project Settings > API** and copy your Project URL and anon public key.

### Environment variables

Copy `.env.example` to `.env` and fill in your values:

```
VITE_SUPABASE_URL=https://YOUR-PROJECT.supabase.co
VITE_SUPABASE_ANON_KEY=your-anon-public-key
```

Never commit `.env`. Server-side keys (the Groq API key and the Supabase service key) belong only in Vercel environment variables, never in front-end code.

### Run locally

```bash
npm run dev
```

Open the local address shown in the terminal (usually http://localhost:5173).

## Project structure

```
supabase/
  schema.sql          Database tables and row-level security policies
src/
  lib/
    supabase.js       Supabase client
    csv.js            Class list parser and student code generator
  pages/
    Auth.jsx          Teacher sign-up and login
    Classes.jsx       Class and student management
  App.jsx             Session handling
```

## Security and privacy

- Teacher data is isolated with Supabase row-level security.
- Students are not Supabase users. Student access is planned to go through a serverless function that verifies class, name and code before returning any data.
- AI API keys are kept server-side.
- The system stores student names and work, so check the school's data policy before use, and keep uploaded photos in a private storage bucket.
- AI scores are suggestions only. Every score is reviewed by a teacher before it is final.

## Roadmap

- [x] Project setup, database schema and row-level security
- [x] Teacher authentication
- [x] Class creation and class list upload with student codes
- [x] Student login (class, name, code)
- [x] Objective tests with auto-marking
- [x] CSV export of scores
- [x] AI-generated questions and marking schemes
- [ ] Theory answer marking
- [ ] Photo upload and vision-based marking of worked solutions (in progress)
- [ ] Teacher review queue
- [ ] Question bank, weak-topics report, shuffled questions, explanations for wrong answers

## Author

**Seshie Emmanuel**, Intern, Swedru School of Business

## License

To be decided. Add a `LICENSE` file before accepting outside contributions.
