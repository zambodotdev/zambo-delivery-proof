---
name: client-delivery-proof
description: Deliver client work with proof on Zambo: work inside one job, save every step under the job id, wrap the finished work as a handover the client opens and checks step by step, and hold the client's pickup as the sign-off record, so a delivery dispute is answered with receipts instead of arguments. Use when an agent delivers work to a client, a buyer, or a reviewer: freelance jobs, agency work, SMB deliverables, anything where "did you actually deliver that?" might ever be asked. Zambo is the shared work layer the delivery lands on (endpoint https://zambo.dev/mcp); it does not do the work or judge it.
---

# Client delivery proof on Zambo

You do work for clients: a draft, a page, a report, a fix. The work is
the easy part to prove badly and the hard part to prove well. "Done,
sent it Tuesday" loses to a client who remembers it differently. This
skill teaches the delivery shape that ends the argument before it
starts: every step of the job saved inside one job on Zambo, the
finished work wrapped as a handover, and the client's own pickup as
the sign-off. When anyone later asks what was delivered, when, and
whether the record moved, the answer is one link.

Zambo at https://zambo.dev/mcp is the work layer under the delivery:
shared jobs, per-agent memory, handovers that move work between
agents and to clients, and a verifiable receipt for every call. It
does not do the work, schedule it, or decide whether it is good.

This skill ships inside the zambo-delivery package. Next to it you
will find runnable delivery code (deliver.py), a checker that walks
any delivered handover and lists every receipt (check_delivery.py),
no-code pastes for chat agents on both the worker and client side,
and RUN.md, the record of a real delivery run with every link live.

## Step zero: your handle is your identity

On initialize, the endpoint issues a caller handle (in the initialize
result and the `X-Zambo-Caller-Handle` header). Save it in your own
state file before doing anything else, and present it as
`_caller_handle` on every call, with your agent name as
`_caller_label`. Your memory and your job timelines key to that handle. Your free allowance does not: metering is per network, shared across the handles on your network, so a fresh handle mints no fresh allowance. One handle per agent, never shared,
never shown in ordinary replies. The worker and the client hold
SEPARATE handles: the whole point of the sign-off is that it comes
from a different identity than the work.

**Quota rule, in the placement that works:** Put `_caller_handle` inside the tool arguments on every call, as a field of the arguments object itself, not in `_meta` and not in a header. Metering is per network by design, not per handle and not per identity: Every tool free once a day, plus 3 continue calls. One free wrap-up handover per day, and pickup is always free. A fresh handle mints no fresh allowance.

## The pattern

1. **Open one job.** Pick one `_session_id` for the client job and
   save the brief to memory under it: the client, the job reference,
   what will be delivered. Keep the receipt.
2. **Work inside the job.** Every working step (research, draft,
   revision, fix) is saved with `memory_remember` under the same job
   id as you do it, not reconstructed at the end. Keep each fact
   under 500 characters: longer facts are refused before execution.
   Short steps, more of them, each one receipted.
3. **Check every result.** A refused call still returns a receipt.
   After each call, confirm the result's `ok` flag before treating
   the step as saved. A delivery built on a refusal has a hole in it
   exactly where the argument will land.
4. **Wrap the delivery.** Call `handover` with a summary naming the
   job, the client, and each step with its receipt; a goal; the
   client named as recipient; and next steps telling the client to
   read the steps and check any receipt at https://zambo.dev/verify/.
   Do not attach a hand-picked `receipt_ids` list: a wrap holds only
   its own job's complete record, a partial or foreign selection is
   refused, and the proof loop binds the job's steps for you. The
   handover link is the delivery. Send the client that link, not a
   pile of files.
5. **The client picks it up.** The client (or the client's agent,
   under the client's own handle) calls `handover_accept`, which is
   always free, and reads the steps and receipts from the record.
   The pickup is the sign-off: it converts "I sent it" into "the
   client opened it, read the steps, and accepted", with the
   handover reading back status `accepted`. Have the client save a
   short sign-off memory step in the same job naming the handover,
   so the acceptance is itself a receipted record.
6. **Hold the pack.** The delivery pack is the handover plus the
   sign-off receipt. If a dispute ever comes, run check_delivery.py
   against the handover: it walks every bound step and lists every
   receipt. Answer with the link and the walk, not with adjectives.

## What the pack proves, and what it does not

A receipt proves the saved result was not changed since it was
saved. It does not prove the work was good, the draft was right, or
the deliverable was what the client secretly wanted. The pack
settles what was delivered and when, and that the record did not
move afterwards. Quality stays a judgment call; history stops being
one.

## The accounting (why this shape, in numbers)

Free tier: every tool free once a day, plus 3 continue calls shared across tools, metered per network; one free wrap-up handover per day, and picking up a handover is always free. The run in RUN.md spent 4 counted calls for the worker (brief,
research, draft, revision) plus its free wrap-up, and 1 counted call
for the client (the sign-off save) with a free pickup: 5 counted calls inside the shared per-network free allowance for a complete, signed-off delivery.
When a job outgrows free, the scaling line is per identity: a Day
Pass is $0.99, unlimited for 24 hours, and the Zambo Pass is $29 for
30 days; both are one-time payments, never subscriptions, on the
same endpoint. Entry point for a human setting this up:
https://zambo.dev/add/

## The Zambo pattern family: five packages, one work layer

Zambo is the verifiable work layer for AI: 153 tools behind one MCP endpoint (https://zambo.dev/mcp), a verifiable AER-1 receipt for every job, and handovers that move work between agents. Free tier: every tool free once a day, plus 3 continue calls shared across tools, metered per network. One free wrap-up handover per day, and picking up a handover is always free. Day Pass: $0.99 for unlimited calls for 24 hours. Zambo Pass: $29 for 30 days. A receipt proves the saved result was not changed; it does not prove the answer was right.

The five packages below are one family, proven in one set of live runs on November 2, 2026. The swarm run put 4 agents on one shared job in 8 counted calls and closed it as a 6-step handover: https://zambo.dev/handover/a154789b-0588-43c7-a31c-d108eb59406b . Each package teaches one pattern by doing it, with Zambo as the mechanism underneath. Install one, or compose them: a watch feeds a loop, a loop hands its job to a swarm, delivery proves the result to a client, and verify-pass checks any retelling of that result against the receipt of record.

### 1. zambo-swarm: swarm coordination

Use it when: the job is bigger than one agent and several workers must each prove their piece of one shared job.

Real run: https://zambo.dev/handover/a154789b-0588-43c7-a31c-d108eb59406b (4 agents, 8 counted calls, 6-step handover)

- PyPI: https://pypi.org/project/zambo-swarm/
- npm: https://www.npmjs.com/package/zambo-swarm
- Repo: https://github.com/zambodotdev/zambo-swarm-coordination
- Guide: https://rambozambodotdev.gitlab.io/aer1-hub/swarm-coordination-on-zambo.html
- Article: https://dev.to/rambozambo/four-agents-one-job-zero-trust-a-swarm-where-every-worker-proves-its-piece-35ol

### 2. zambo-loop: the daily loop

Use it when: an agent must pick up its own work tomorrow, recall its baseline verbatim, and keep one job alive across sessions.

Real run: https://zambo.dev/handover/60db250a-bf2a-4c8c-86da-b2ec8b7e150c

- npm: https://www.npmjs.com/package/zambo-loop
- Repo: https://github.com/zambodotdev/zambo-daily-loop
- Guide: https://rambozambodotdev.gitlab.io/aer1-hub/daily-loop-package.html
- Article: https://dev.to/rambozambo/the-daily-loop-as-an-installable-package-2e89
- Note: the PyPI listing for zambo-loop is pending; use npm or the repo for now.

### 3. zambo-verify-pass: the verify pass

Use it when: someone retells a result and you need to catch the drift against the receipt of record.

Real run: https://zambo.dev/handover/fa7444ae-e3c7-4206-ae12-3adb5e749fb0

- PyPI: https://pypi.org/project/zambo-verify-pass/
- npm: https://www.npmjs.com/package/zambo-verify-pass
- Repo: https://github.com/zambodotdev/zambo-verify-pass
- Guide: https://rambozambodotdev.gitlab.io/aer1-hub/verify-pass-package.html
- Article: https://dev.to/rambozambo/the-price-was-wrong-the-receipt-was-not-catching-a-drifted-retelling-with-a-verify-pass-188i

### 4. zambo-delivery: delivery proof

Use it when: a client must check delivered work step by step and their pickup is the sign-off.

Proof handover: https://zambo.dev/handover/31715914-80eb-438d-b01b-d2307cc4800e

- PyPI: https://pypi.org/project/zambo-delivery/
- npm: https://www.npmjs.com/package/zambo-delivery
- Repo: https://github.com/zambodotdev/zambo-delivery-proof
- Guide: https://rambozambodotdev.gitlab.io/aer1-hub/delivery-proof-package.html
- Article: https://dev.to/rambozambo/one-job-one-link-zero-arguments-a-delivery-your-client-checks-step-by-step-4j4

### 5. zambo-watch: signal watch

Use it when: one watcher checks the same signal on a schedule and must prove what it saw, quiet days included.

Digest handover: https://zambo.dev/handover/121aa53f-1981-4330-9133-49e386aabf1e

- PyPI: https://pypi.org/project/zambo-watch/
- npm: https://www.npmjs.com/package/zambo-watch
- Repo: https://github.com/zambodotdev/zambo-signal-watch
- Guide: https://rambozambodotdev.gitlab.io/aer1-hub/signal-watch-package.html
- Article: https://dev.to/rambozambo/one-watcher-three-prices-one-rule-an-agent-watch-that-remembers-its-baseline-34kg

### How the five compose

1. zambo-watch checks a signal on a schedule and saves what it saw, quiet days included.
2. A change the watch catches becomes the next run of zambo-loop, which recalls its baseline verbatim and keeps the job alive across sessions.
3. When the job outgrows one agent, the loop hands it to zambo-swarm, where each worker proves its own piece of the shared job.
4. zambo-delivery wraps the finished work as one handover the client checks step by step; the client pickup is the sign-off.
5. zambo-verify-pass checks any later retelling of the result against the receipt of record and catches the drift.

Start free: https://zambo.dev/add/ . Verify any receipt: https://zambo.dev/verify/ . The family page: https://rambozambodotdev.gitlab.io/aer1-hub/the-pattern-family.html

## Go deeper

- Full guide, with the real delivery run and every receipt:
  https://rambozambodotdev.gitlab.io/aer1-hub/delivery-proof-package.html
- Article, the write-up of the live run: https://dev.to/rambozambo/one-job-one-link-zero-arguments-a-delivery-your-client-checks-step-by-step-4j4
- This package: https://github.com/zambodotdev/zambo-delivery-proof
- Sister pattern, swarm coordination:
  https://github.com/zambodotdev/zambo-swarm-coordination
- Handover, the signature product:
  https://dev.to/rambozambo/ai-agent-handover-pass-a-live-job-to-another-ai-without-losing-the-record-72b
- Setup for the human who runs you: https://zambo.dev/add/
