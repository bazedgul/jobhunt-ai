# Feature 7: Auto-Follow-up Orchestrator

## 1. Goal
Cold outreach aur applications ke baad **structured multi-touch follow-up sequence** chalana: email, LinkedIn touch (manual reminder), value-add follow-up, soft close. Reply aaye to sequence auto-stop, reply ki sentiment classify ho, aur next step suggest ho.

Yeh sab se kam effort / foran faida wala feature hai: #12 mein drafter + follow-up date pehle se hai, #13 Gmail reply detect kar sakta hai. Bas **state machine + scheduler + classifier** chahiye.

Success metric: reply rate (sequence vs single email), time-to-follow-up, missed follow-ups = 0.

## 2. Maujooda base (reuse, #12 / #13 ka maujooda code pehle padho)
- #12 Recruiter Cold Outreach: contact directory, AI email drafter, follow-up date
- #13 Gmail Integration: Google OAuth, interview/rejection detection
- #8 Tracker: application stages
- #3 (Feature 3) Proof page link, #1 intro drafts (later integration)
- `aiClient.js`, `piiStripper.js`, `honestyGuard.js`

## 3. Scope
**In:** sequence templates, per-contact state machine, scheduler, Gmail draft creation (user approve), reply detection + auto-stop, sentiment/intent classification, next-action suggestions, daily send caps, tasks for manual LinkedIn touches, analytics.
**Out:** full auto-send by default, LinkedIn automation (ToS), bulk blasting.

## 4. System design

### 4.1 State machine (per enrollment)
```
drafted ──approve──► sent ──┬─ reply detected ─► replied ─► (classify) ─► closed_positive | closed_negative | paused
                            │
                            └─ no reply ─► follow_up_1 ─► follow_up_2 ─► soft_close ─► closed_no_response

Special: bounced, unsubscribed/"stop" detected, paused_by_user, auto_out_of_office (delay sequence)
```
Rules:
- Sequence har step par pehle check kare: reply aaya? bounce? user ne pause kiya? Haan to step skip.
- Out-of-office reply: sequence ko return date tak delay.
- "Not hiring now" reply: sequence close, contact ko "revisit in 60 days" tag.
- "Referral diya" reply: new contact create suggestion + thank-you draft.

### 4.2 Default sequence (editable template)
| Day | Channel | Type | Mode |
|---|---|---|---|
| 0 | Email | Initial outreach | Gmail draft → approve |
| 3 | LinkedIn | Connect note / view profile | **Manual task** |
| 7 | Email | Value-add follow-up (naya project, article, ya proof page link) | Draft → approve |
| 14 | Email | Short soft-close ("Agar abhi sahi waqt nahi to koi baat nahi...") | Draft → approve |
Business-day aware, recipient ke timezone ke hisaab se subah 9-11 ka send window.

### 4.3 Architecture
```
Enroll contact(s) + choose template
   │
   ▼
sequence_enrollments (state) + sequence_steps (planned, with due_at)
   │
   ▼
Scheduler (har 15 min): due steps uthao
   │   ├ pre-checks: reply? bounce? cap? paused?
   │   ├ email step ─► Draft Generator (aiClient + honestyGuard) ─► Gmail draft ─► notification "Approve karo"
   │   └ manual step ─► task create (LinkedIn / call)
   ▼
Gmail Sync (webhook ya polling) ─► message events ─► Reply Detector ─► Classifier ─► state transition + suggestion
```

### 4.4 Database
```sql
create table sequence_templates (
  id uuid primary key default gen_random_uuid(),
  user_id uuid,                              -- null = system default
  name text,
  steps jsonb not null                       -- [{offset_days, channel, type, tone, instructions}]
);

create table sequence_enrollments (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users,
  contact_id uuid not null,                  -- #12 contact
  application_id uuid,
  template_id uuid references sequence_templates,
  state text not null default 'drafted',
  paused boolean default false,
  stop_reason text,                          -- replied | bounced | user | no_response | not_hiring
  gmail_thread_id text,
  started_at timestamptz default now(),
  closed_at timestamptz
);

create table sequence_steps (
  id uuid primary key default gen_random_uuid(),
  enrollment_id uuid references sequence_enrollments on delete cascade,
  user_id uuid not null,
  step_index int, channel text, step_type text,
  due_at timestamptz not null,
  status text default 'planned',             -- planned | draft_ready | approved | sent | skipped | done
  draft_subject text, draft_body text,
  gmail_draft_id text, sent_at timestamptz
);

create table reply_events (
  id uuid primary key default gen_random_uuid(),
  enrollment_id uuid references sequence_enrollments,
  user_id uuid not null,
  gmail_message_id text unique,
  received_at timestamptz,
  classification text,                       -- interested | not_now | not_hiring | referral | ooo | unsubscribe | question | other
  confidence numeric,
  suggested_action text,
  suggested_reply_draft text
);

create table user_send_limits (
  user_id uuid primary key,
  daily_cap int default 20,
  sent_today int default 0,
  reset_at date
);
-- RLS har table par
```

### 4.5 File structure
```
backend/services/followUp/
  stateMachine.js          // pure transitions, fully unit tested
  scheduler.js
  planner.js               // template + start date -> steps (business days, timezone)
  draftGenerator.js
  gmailBridge.js           // #13 ka OAuth reuse: createDraft, listThread, detect replies
  replyDetector.js
  classifier.js            // LLM + keyword fast-path
  suggestionEngine.js
  sendLimits.js
  tasks.js                 // manual LinkedIn tasks
backend/routes/followUp.js
frontend/pages/FollowUps/  // Today view, Sequences, Templates, Analytics
```

## 5. Phases

### Phase 1: State machine + data model
**Tasks**
- Migrations, `stateMachine.js` (pure functions: `transition(state, event) → state`), `planner.js`.
- Enroll API + default template seed.
- Business-day calculation, timezone-aware due_at.

**Acceptance criteria**
- Unit tests: har valid/invalid transition, reply par future steps skipped, pause/resume.
- Planner weekends skip kare; timezone sahi.

### Phase 2: Scheduler + drafts + approval
**Tasks**
- Scheduler (15 min): due steps → draft banao (`draftGenerator`): context = contact, company, job, previous messages, proof page link (agar ho). Har follow-up pichle message se **alag value** de ("bump" wali email nahi).
- Gmail draft create (#13 OAuth, scope `gmail.compose`; scope upgrade user consent ke saath). Same thread mein reply draft banao.
- "Today" screen: aaj ke approvals, manual tasks, snooze option.
- Send caps (default 20/din), warm-up note (naye account par kam).
- Honesty Guard + piiStripper.

**Acceptance criteria**
- Step due hone par draft ready aur notification.
- Auto-send **off** by default; approval ke baghair kuch nahi bhejta.
- Cap cross hone par steps next day shift hon.
- Draft mein naye claims na hon.

### Phase 3: Reply detection + auto-stop
**Tasks**
- Gmail sync: polling (har 10 min) ya Pub/Sub watch (agar available). Thread ID se enrollment match.
- Reply detect: incoming message jo user ka nahi; auto-reply/OOO headers (`Auto-Submitted`, `X-Autoreply`) alag.
- Bounce detect (mailer-daemon, delivery failure).
- State transition + future steps cancel.
- Idempotency (`gmail_message_id` unique).

**Acceptance criteria**
- Fixture emails: reply, OOO, bounce sab sahi detect.
- Dobara sync karne se duplicate events na bane.

### Phase 4: Classification + suggestions
**Tasks**
- `classifier.js`: pehle keyword fast-path (unsubscribe/stop/"not hiring"), phir LLM structured output `{classification, confidence, extracted: {return_date, referred_person, proposed_times}}`.
- `suggestionEngine.js`:
  - interested → "Call propose karo" + reply draft with 2-3 time slots
  - not_now → "60 din baad revisit" reminder
  - not_hiring → close, "future roles ke liye connected raho" + tag
  - referral → naya contact add + thank-you draft
  - question → answer draft
  - unsubscribe → hard stop, contact par do-not-contact flag
- Low confidence (<0.6) par user se confirm karwao, auto-action nahi.

**Acceptance criteria**
- 30 labeled sample replies par accuracy report (target ≥ 85% on clear cases).
- Unsubscribe par kabhi dobara email draft na bane.

### Phase 5: Application follow-ups + integrations
**Tasks**
- Tracker (#8): "Applied" ke 7 din baad (ya custom) follow-up reminder/draft for recruiter.
- Proof page (#3) link auto-insert option; warm intro (#1) context.
- Interview stage par sequence ruk jaye aur thank-you note draft ho (interview ke 2 ghante baad).

**Acceptance criteria:** applied card se ek click mein sequence enroll; interview move par outreach sequence pause.

### Phase 6: Analytics + A/B
- Dashboard: sent, reply rate, by template/step/day-of-week, median reply time.
- A/B (original list #9): do template variants random assign, reply rate compare; chhote sample par "kam data" warning.
- Optional later: opt-in auto-send (trusted template, strict caps, sirf follow-up steps).

## 6. Risks
| Risk | Mitigation |
|---|---|
| Spam/reputation | Draft-first, caps, unsubscribe respect, personalization |
| Wrong classification | Confidence threshold, user confirm |
| Gmail scope/consent | Incremental scope request, clear explanation |
| Duplicate/odd timing | Idempotent events, timezone + business-day logic |
| LinkedIn ToS | Sirf manual reminders |

## 7. Done definition
Phases 1-5 acceptance pass, tests green, koi email approval ke baghair na jaye, tier gating (Free: 1 active sequence, Pro: unlimited + classification, Master: A/B + analytics).
