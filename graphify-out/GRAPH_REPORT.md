# Graph Report - planner  (2026-12-19)

## Corpus Check
- 168 files · ~250,885 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 9 file(s) not represented in the graph (top: .woff2 6, .dot 1, .webmanifest 1)

## Summary
- 1603 nodes · 1956 edges · 148 communities (114 shown, 34 thin omitted)
- Extraction: 99% EXTRACTED · 1% INFERRED · 0% AMBIGUOUS · INFERRED: 18 edges (avg confidence: 0.87)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `ce2956c4`
- Run `git rev-parse HEAD` and compare to check if the graph is stale.
- Run `graphify update .` after code changes (no API cost).

## Community Hubs (Navigation)
- app-planner.js
- Lambda rendering on AWS
- Writing Skills
- subagent-driven-development/SKILL.md
- planner.js
- HyperFrames CLI
- Test-Driven Development (TDD)
- teach/SKILL.md
- server.cjs
- Executing Plans
- windows-exe-search.test.mjs
- Biennale Yellow — Frame (video / frame layer)
- BlockFrame — Frame (video / frame layer)
- Blue Professional — Frame (video / frame layer)
- Bold Poster — Frame (video / frame layer)
- Broadside — Frame (video / frame layer)
- Capsule — Frame (video / frame layer)
- Cartesian — Frame (video / frame layer)
- Cobalt Grid — Frame (video / frame layer)
- Code editorial — Frame (video / frame layer)
- Coral — Frame (video / frame layer)
- Creative Mode — Frame (video / frame layer)
- Daisy Days — Frame (video / frame layer)
- Editorial Forest — Frame (video / frame layer)
- plugin-cli.mjs
- bake-basemap.mjs
- Visual Companion Guide
- Session diagnosis: <session-id>
- locate.mjs
- trusted-package.mjs
- Story
- Code Review Reception
- Testing CLAUDE.md Skills Documentation
- Finishing a Development Branch
- literal-media-paths.test.mjs
- Root Cause Tracing
- Systematic Debugging
- Persuasion Principles for Skill Design
- Condition-Based Waiting
- Using Git Worktrees
- Dispatching Parallel Agents
- draw
- Testing Skills With Subagents
- Defense-in-Depth Validation
- Writing Plans
- helper.js
- handleRequest
- startServer
- Brainstorming
- preview, play, render, share, publish
- info, upgrade, compositions, timeline, docs, benchmark, telemetry, asset preprocessing
- issue.md
- lint, check, snapshot
- Verification Before Completion
- Skill structure
- maybeOpenBrowser
- The look
- Skill authoring best practices
- Advanced: Skills with executable code
- Skill Discovery Optimization (SDO)
- Films from a source: measured facts
- Explainers, tutorials and "how it works"
- bake-basemap.test.mjs
- Gemini CLI Tool Mapping
- render-graphs.js
- Life app (planner repo)
- stop-server.sh
- Diagnosing Superpowers
- Superpowers session diagnosis bundle
- Case: <session-id>
- Frontend Design
- Captions
- Motion
- Sound
- The spec
- Launch, promo and feature films
- Hermes Agent Tool Mapping
- writing-skills/SKILL.md
- REFACTOR Phase: Close Loopholes (Stay Green)
- GitHub issues
- interface
- Compare and batch rendering
- Path-traced 3D
- Review
- Animation runtimes
- 3D, simulations and generative pieces
- Music videos and films cut to a track
- Vertical and social clips (9:16)
- interface
- codex-tools.md
- Muse Tool Mapping
- using-superpowers/SKILL.md
- Bulletproofing Skills Against Rationalization
- package.json
- agent-browser
- renderBranding
- start-server.sh
- doctor, browser
- init, capture, skills
- Cards over talking-head footage
- Storyboard recipe — plan a video as stills the person approves
- Characters, mascots and story shorts
- Numbers, charts and data stories
- Ponytail
- VERIFY GREEN: Pressure Testing
- interface
- Pi Tool Mapping
- Evaluation and iteration
- Checklist for effective Skills
- Common patterns
- Core principles
- Example: TDD Skill Bulletproofing
- Antigravity CLI (`agy`) Tool Mapping
- Claude Code Tool Notes
- Anti-patterns to avoid
- Technical notes
- make-audio-lesson2.sh
- .claude/CLAUDE.md
- builder-check-prompt.md
- context-safety.md
- redaction-policy.md
- session-discovery.md
- beats.md
- conventions.md
- feedback.md
- find-polluter.sh
- vercel.json

## God Nodes (most connected - your core abstractions)
1. `Writing Skills` - 21 edges
2. `drawDay()` - 19 edges
3. `Testing Skills With Subagents` - 16 edges
4. `Biennale Yellow — Frame (video / frame layer)` - 15 edges
5. `BlockFrame — Frame (video / frame layer)` - 15 edges
6. `Blue Professional — Frame (video / frame layer)` - 15 edges
7. `Bold Poster — Frame (video / frame layer)` - 15 edges
8. `Broadside — Frame (video / frame layer)` - 15 edges
9. `Capsule — Frame (video / frame layer)` - 15 edges
10. `Cartesian — Frame (video / frame layer)` - 15 edges

## Surprising Connections (you probably didn't know these)
- `Implementation` --references--> `waitForEvent()`  [INFERRED]
  .claude/skills/systematic-debugging/condition-based-waiting.md → .claude/skills/systematic-debugging/condition-based-waiting-example.ts
- `Implementation` --references--> `waitForEventCount()`  [INFERRED]
  .claude/skills/systematic-debugging/condition-based-waiting.md → .claude/skills/systematic-debugging/condition-based-waiting-example.ts
- `Implementation` --references--> `waitForEventMatch()`  [INFERRED]
  .claude/skills/systematic-debugging/condition-based-waiting.md → .claude/skills/systematic-debugging/condition-based-waiting-example.ts
- `ff()` --calls--> `replaceFileWith()`  [EXTRACTED]
  .claude/skills/hyperframes/scripts/locate.mjs → .claude/skills/hyperframes/scripts/lib/link-safe-write.mjs
- `probe()` --calls--> `selfContainedInput()`  [EXTRACTED]
  .claude/skills/hyperframes/scripts/locate.mjs → .claude/skills/hyperframes/scripts/lib/literal-media-input.mjs

## Import Cycles
- None detected.

## Communities (148 total, 34 thin omitted)

### Community 0 - "app-planner.js"
Cohesion: 0.11
Nodes (68): addDays(), applySettings(), applyTpl(), blockRow(), body(), build(), closeSheet(), col() (+60 more)

### Community 1 - "Lambda rendering on AWS"
Cohesion: 0.05
Nodes (38): Archive size and `.hyperframesignore`, Authentication, cloud — HeyGen-hosted rendering (zero-infra), Fire-and-forget and webhooks, Managing renders, Render options, Safe retries, Templates and variables (+30 more)

### Community 2 - "Writing Skills"
Cohesion: 0.05
Nodes (39): Anti-Patterns, Bulletproofing Against Rationalization, Code Examples, ❌ Code in Flowcharts, Common Rationalizations for Skipping Testing, Directory Structure, Discipline-Enforcing Skills (rules/requirements), Discovery Workflow (+31 more)

### Community 3 - "subagent-driven-development/SKILL.md"
Cohesion: 0.06
Nodes (25): Implementer Subagent Prompt Template, Scoped Re-Review Prompt Template, Batching Small Same-Shape Work, The Branch Guard, "Cannot Verify From Diff" Items, Final Review and Finish, Finish, The Fix Loop (+17 more)

### Community 4 - "planner.js"
Cohesion: 0.14
Nodes (35): ALIASES, blockOf(), blockProps(), checklist(), courseFromTitle(), createBlock(), dateOf(), dayPart() (+27 more)

### Community 5 - "HyperFrames CLI"
Cohesion: 0.06
Nodes (26): Bare `npx hyperframes` installs on every cold cache, Pin the release, Unattended runs, Verify the output before anything consumes it, Commands by job, Edit the timeline, HyperFrames CLI, Project history (+18 more)

### Community 6 - "Test-Driven Development (TDD)"
Cohesion: 0.06
Nodes (29): Common Rationalizations, Debugging Integration, Example: Bug Fix, Final Rule, Good Tests, GREEN - Minimal Code, Overview, Red Flags - STOP and Start Over (+21 more)

### Community 7 - "teach/SKILL.md"
Cohesion: 0.07
Nodes (25): Learning Record Format, Numbering, Optional sections, Supersession, Template, What does _not_ qualify, When to write a learning record, MISSION.md Format (+17 more)

### Community 8 - "server.cjs"
Cohesion: 0.08
Nodes (24): clients, CONTENT_DIR, crypto, debounceTimers, frameTemplate, fs, helperScript, http (+16 more)

### Community 9 - "Executing Plans"
Cohesion: 0.07
Nodes (24): 1. Take the task, 2. Work the steps, 3. The completion contract, 4. Complete the task, Common Rationalizations, Executing Plans, Final Review, Finish (+16 more)

### Community 10 - "windows-exe-search.test.mjs"
Cohesion: 0.12
Nodes (12): isMainModule(), CLI_MEDIA_USE, SKILLS, skillScripts(), guards, here, readdirTree(), scripts() (+4 more)

### Community 11 - "Biennale Yellow — Frame (video / frame layer)"
Cohesion: 0.08
Nodes (24): 1 · Cover (identity · move: display + sun bloom · left), 2 · Chapter Divider (section · move: jumbo numeral · vertical rail), 3 · Ledger (catalog · move: hairline tabular rows · the dense frame), 4 · Manifesto / Quote (quote · move: italic serif · centered bloom), 5 · Poster Panel (statement · move: yellow panel · split), 6 · Strand List (programme · move: numbered editorial rows · left), Approved Entities, Aspect-Ratio Behavior (+16 more)

### Community 12 - "BlockFrame — Frame (video / frame layer)"
Cohesion: 0.08
Nodes (24): 1 · Cover (identity · move: decorations puncture · left), 2 · Feature Cards (catalog · move: 3-up bordered grid · blue ground), 3 · Stat Grid (data · move: tilted stat cards · green ground), 4 · Closing Plate (closer · move: inverted black · centered), 5 · Quote (quote · move: bordered quote frame · pink ground), 6 · Timeline (process · move: stepped bordered cards · offwhite), Approved Entities, Aspect-Ratio Behavior (+16 more)

### Community 13 - "Blue Professional — Frame (video / frame layer)"
Cohesion: 0.08
Nodes (24): 1 · Cover (identity · move: diagonal accent · left), 2 · Dashboard (data · move: 3-up metric grid · the dense frame), 3 · Bar Ranking (data · move: cobalt bars · left), 4 · Pull Quote (quote · move: concentric rings · centered), 5 · Split + Highlight (content · move: asymmetric split · left), 6 · Closing / CTA (closer · move: centered rings + CTA), Approved Entities, Aspect-Ratio Behavior (+16 more)

### Community 14 - "Bold Poster — Frame (video / frame layer)"
Cohesion: 0.08
Nodes (24): 1 · Hero Stack (identity · move: 3-line tilted stack · left), 2 · Hero Stat (statement · move: poster numeral · red panel · centered), 3 · Financial Grid (data · move: double-border matrix · the dense frame), 4 · Pull Quote (quote · move: tilted/stacked display · red panel · left), 5 · Editorial Cards (content · move: red leftbar cards · left), 6 · Closing Statement (closer · move: tilted close-big · centered/left), Approved Entities, Aspect-Ratio Behavior (+16 more)

### Community 15 - "Broadside — Frame (video / frame layer)"
Cohesion: 0.08
Nodes (24): 1 · Cover (identity · move: massive type · ORANGE register · left), 2 · Statement (declarative · move: type IS composition · DARK register · left), 3 · Stat Grid (data · move: top-border cards · DARK · the dense frame), 4 · Fadelist (narrative · move: opacity stack · DARK), 5 · Pull Quote (quote · move: oversized mark · DARK · left), 6 · Compare (argument · move: split + orange payoff · DARK→ORANGE), Approved Entities, Aspect-Ratio Behavior (+16 more)

### Community 16 - "Capsule — Frame (video / frame layer)"
Cohesion: 0.08
Nodes (24): 1 · Cover (identity · move: title pill + display · centered), 2 · Pillar Cards (catalog · move: 3-up grid · left — the dense frame), 3 · Stat Grid (data · move: stat pills · centered head), 4 · Pull Quote (quote · move: highlight pill · left), 5 · Orbit (concept · move: gravitational pills · centered), 6 · Closing Plate (closer · move: title pill + display · centered), Approved Entities, Aspect-Ratio Behavior (+16 more)

### Community 17 - "Cartesian — Frame (video / frame layer)"
Cohesion: 0.08
Nodes (24): 1 · Cover (identity · move: serif + compass ring · left), 2 · Agenda / Index (index · move: hairline list · left), 3 · Pull Quote (quote · move: centered statement · compass ring), 4 · Closing Plate (closer · move: centered ring · centered), 5 · Two-Column Editorial (content · move: asymmetric split · left), 6 · Stats / Timeline (data · move: hairline rail · left), Approved Entities, Aspect-Ratio Behavior (+16 more)

### Community 18 - "Cobalt Grid — Frame (video / frame layer)"
Cohesion: 0.08
Nodes (24): 1 · Hero Cover (identity · move: serif + glitch · left), 2 · Index Ledger (catalog · move: dense matrix · left — the dense frame), 3 · Chapter Opener (section · move: scale · sparse · left), 4 · Data Frame (chart · move: pixel-stack · left), 5 · Manifesto / Quote (quote · move: centered statement · sparse), 6 · Colophon (closer · move: right-aligned close · sparse), Approved Entities, Aspect-Ratio Behavior (+16 more)

### Community 19 - "Code editorial — Frame (video / frame layer)"
Cohesion: 0.08
Nodes (24): 1 · Cover (identity · move: oversized EB Garamond · cream), 2 · Statement (statement · move: single EB Garamond line · cream or navy), 3 · Code Surface (code · move: warm-navy code window · the PR-critical frame), 4 · Number / Impact (data · move: oversized figure · cream), 5 · Pull-quote (quote · move: EB Garamond italic · cream), 6 · Closing / CTA (closer · move: coral voltage · cream or navy), Approved Real Entities, Aspect-Ratio Behavior (+16 more)

### Community 20 - "Coral — Frame (video / frame layer)"
Cohesion: 0.08
Nodes (24): 1 · Region-Split Cover (identity · move: hard region edge · left), 2 · Feature Stat (anchor · move: scale · coral environment · left), 3 · Quote Layout (quote · move: panel split · giant mark), 4 · Closing Plate (closer · move: cream field + coral band · centered), 5 · Three-Column Catalog (catalog · move: density — the dense frame · centered head), 6 · Timeline (process · move: horizontal rail · left), Approved Entities, Aspect-Ratio Behavior (+16 more)

### Community 21 - "Creative Mode — Frame (video / frame layer)"
Cohesion: 0.08
Nodes (24): 1 · Wordmark Cover (identity · move: full-frame lockup · centered), 2 · Big Claim (oversized statement · move: scale · left), 3 · Stat Grid (catalog · move: density — the one dense frame · centered), 4 · Closing Plate (closer · move: ground-swap · centered), 5 · Featured Marker (callout · move: hard-shadow focal · left/asymmetric), 6 · Comparison Ledger (data · move: matrix · left), Approved Entities, Aspect-Ratio Behavior (+16 more)

### Community 22 - "Daisy Days — Frame (video / frame layer)"
Cohesion: 0.08
Nodes (24): 1 · Cover (identity · move: ornament wreath · saturated · centered), 2 · Info Cards (catalog · move: 3-up white cards · cream · the dense frame), 3 · Process Steps (sequence · move: rotating circle markers · peach · centered), 4 · Quote (quote · move: quote-mark anchor · soft-pink · centered), 5 · Framed Section (feature · move: cap+body card · cream), 6 · Closing (closer · move: ornament wreath · saturated · centered), Approved Real Entities, Aspect-Ratio Behavior (+16 more)

### Community 23 - "Editorial Forest — Frame (video / frame layer)"
Cohesion: 0.08
Nodes (24): 1 · Cover (identity · move: oversized serif · green · left), 2 · Topic Tiles (catalog · move: rotating-fill grid · cream · the dense frame), 3 · KPI Stat (data · move: oversized figure · green), 4 · Statement (quote · move: display serif · cream · left), 5 · Step Framework (process · move: 8px step tiles · cream/green), 6 · Chart (data · move: bars + meta · green), Approved Real Entities, Aspect-Ratio Behavior (+16 more)

### Community 24 - "plugin-cli.mjs"
Cohesion: 0.15
Nodes (19): defaultPluginVersion(), directRoot, invocation(), isBelowFloor(), isExactRelease(), isOutside(), isPluginBundle(), manifests (+11 more)

### Community 25 - "bake-basemap.mjs"
Cohesion: 0.14
Nodes (15): CENTER, COUNTRIES, framesDir, MARGIN, N, puppeteerEntry, HOLD_BACKOFF_MS, ownFolder() (+7 more)

### Community 26 - "Visual Companion Guide"
Cohesion: 0.10
Nodes (19): Browser Events Format, Cards (visual designs), Cleaning Up, CSS Classes Available, Design Tips, File Naming, How It Works, Mock elements (wireframe building blocks) (+11 more)

### Community 27 - "Session diagnosis: <session-id>"
Cohesion: 0.11
Nodes (18): 1. Problem statement (REQUIRED), 2. Triage verdict (REQUIRED), 3. Environment (REQUIRED), 4. Sessions examined (REQUIRED), 5. Timeline (REQUIRED), 6.1 Skill timeline, 6.2 Plan adherence, 6.3 Repeated work (+10 more)

### Community 28 - "locate.mjs"
Cohesion: 0.14
Nodes (12): assertLiteralMediaPath(), SELF_CONTAINED_FORMATS, selfContainedInput(), [cmd, ...rest], ff(), FONT_FILES, fontOption(), gridFilters() (+4 more)

### Community 29 - "trusted-package.mjs"
Cohesion: 0.18
Nodes (16): askNpm(), assertOwnedChain(), checkedEntry(), entryOf(), guardedFolderOf(), guardedFolders, importEntry(), installFolderOf() (+8 more)

### Community 30 - "Story"
Cohesion: 0.11
Nodes (16): 1. The one thing, 2. Three storylines, then one, 3. The hook, 4. Beats, 5. Worlds, 6. Copy and voice, 7. The brand, 8. Tells of a generated film (+8 more)

### Community 31 - "Code Review Reception"
Cohesion: 0.12
Nodes (16): Acknowledging Correct Feedback, Code Review Reception, Common Mistakes, Forbidden Responses, From External Reviewers, From your human partner, GitHub Thread Replies, Gracefully Correcting Your Pushback (+8 more)

### Community 32 - "Testing CLAUDE.md Skills Documentation"
Cohesion: 0.12
Nodes (16): Documentation Variants to Test, Expected Results, Next Steps, NULL (Baseline - no skills doc), Scenario 1: Time Pressure + Confidence, Scenario 2: Sunk Cost + Works Already, Scenario 3: Authority + Speed Bias, Scenario 4: Familiarity + Efficiency (+8 more)

### Community 33 - "Finishing a Development Branch"
Cohesion: 0.12
Nodes (15): Common Rationalizations, Finishing a Development Branch, If your human partner asks to discard the work, Never-committed files are not yours to delete, Option 1: Merge Locally, Option 2: Push and Create PR, Option 3: Keep As-Is, Overview (+7 more)

### Community 34 - "literal-media-paths.test.mjs"
Cohesion: 0.15
Nodes (7): clipElsewhere(), listNamedAsMedia(), python, repo, runAsync(), runNode(), script()

### Community 35 - "Root Cause Tracing"
Cohesion: 0.12
Nodes (15): 1. Observe the Symptom, 2. Find Immediate Cause, 3. Ask: What Called This?, 4. Keep Tracing Up, 5. Find Original Trigger, Adding Stack Traces, Finding Which Test Causes Pollution, Key Principle (+7 more)

### Community 36 - "Systematic Debugging"
Cohesion: 0.12
Nodes (15): Common Rationalizations, Overview, Phase 1: Root Cause Investigation, Phase 2: Pattern Analysis, Phase 3: Hypothesis and Testing, Phase 4: Implementation, Quick Reference, Red Flags - STOP and Follow Process (+7 more)

### Community 37 - "Persuasion Principles for Skill Design"
Cohesion: 0.12
Nodes (15): 1. Authority, 2. Commitment, 3. Scarcity, 4. Social Proof, 5. Unity, 6. Reciprocity, 7. Liking, Ethical Use (+7 more)

### Community 38 - "Condition-Based Waiting"
Cohesion: 0.15
Nodes (12): Common Mistakes, Condition-Based Waiting, Core Pattern, waitForEvent(), waitForEventCount(), waitForEventMatch(), Implementation, Overview (+4 more)

### Community 39 - "Using Git Worktrees"
Cohesion: 0.13
Nodes (14): 1a. Native Worktree Tools (preferred), 1b. Git Worktree Fallback, Common Rationalizations, Create the Worktree, Directory Selection, Overview, Quick Reference, Report (+6 more)

### Community 40 - "Dispatching Parallel Agents"
Cohesion: 0.14
Nodes (13): 1. Identify Independent Domains, 2. Create Focused Agent Tasks, 3. Dispatch in Parallel, 4. Review and Integrate, Agent Prompt Structure, Common Mistakes, Dispatching Parallel Agents, Overview (+5 more)

### Community 41 - "draw"
Cohesion: 0.31
Nodes (11): addDays(), back(), draw(), due(), front(), nextNew(), save(), speak() (+3 more)

### Community 42 - "Testing Skills With Subagents"
Cohesion: 0.15
Nodes (13): Common Mistakes (Same as TDD), GREEN Phase: Write Minimal Skill (Make It Pass), Meta-Testing (When GREEN Isn't Working), Overview, Quick Reference (TDD Cycle), Real-World Impact, RED Phase: Baseline Testing (Watch It Fail), TDD Mapping for Skill Testing (+5 more)

### Community 43 - "Defense-in-Depth Validation"
Cohesion: 0.17
Nodes (11): Applying the Pattern, Defense-in-Depth Validation, Example from Session, Key Insight, Layer 1: Entry Point Validation, Layer 2: Business Logic Validation, Layer 3: Environment Guards, Layer 4: Debug Instrumentation (+3 more)

### Community 44 - "Writing Plans"
Cohesion: 0.17
Nodes (11): Execution Handoff, File Structure, Overview, Plan Document Header, Scope Check, Self-Review, Step Granularity, Task Right-Sizing (+3 more)

### Community 45 - "helper.js"
Cohesion: 0.33
Nodes (9): connect(), isNativeControl(), nextReconnectDelay(), reloadAfterRecovery(), sessionKey(), setStatus(), showTombstone(), syncAriaPressed() (+1 more)

### Community 46 - "handleRequest"
Cohesion: 0.22
Nodes (11): bootstrapPage(), getNewestScreen(), handleRequest(), isAuthorized(), isFullDocument(), isRegularFileInsideContentDir(), parseCookies(), pathnameOf() (+3 more)

### Community 47 - "startServer"
Cohesion: 0.22
Nodes (9): broadcast(), computeAcceptKey(), decodeFrame(), encodeFrame(), handleMessage(), handleUpgrade(), isAllowedWebSocketOrigin(), startServer() (+1 more)

### Community 48 - "Brainstorming"
Cohesion: 0.18
Nodes (10): Brainstorming, First: What Do You Actually Know?, Look Before You Ask, Play It Back, Red Flags, Size the Work, The Conversation, The Written Design (+2 more)

### Community 49 - "preview, play, render, share, publish"
Cohesion: 0.18
Nodes (10): Agent context from Studio selection, feedback (report after rendering), Launching with an external browser (preview + play), play (lightweight player), preview, preview, play, render, share, publish, publish, render (+2 more)

### Community 50 - "info, upgrade, compositions, timeline, docs, benchmark, telemetry, asset preprocessing"
Cohesion: 0.18
Nodes (10): Asset Preprocessing, benchmark, compositions, docs, info, info, upgrade, compositions, timeline, docs, benchmark, telemetry, asset preprocessing, Query one-liners (jq, node fallback if jq is absent), Remaining harness usage, telemetry (+2 more)

### Community 51 - "issue.md"
Cohesion: 0.20
Nodes (9): Actual behavior, Debug log or conversation transcript, Environment (required), Expected behavior, Human-authored summary (required, under 200 words), Is this a Superpowers issue or a platform issue?, Steps to reproduce, What happened? (+1 more)

### Community 52 - "lint, check, snapshot"
Cohesion: 0.20
Nodes (9): check, Deprecated: validate, inspect, layout, Discipline (motion-heavy work), Keep verification clean and inspect the actual pixels, lint, lint, check, snapshot, Motion verification (`*.motion.json` sidecar), snapshot (+1 more)

### Community 53 - "Verification Before Completion"
Cohesion: 0.20
Nodes (9): Common Failures, Key Patterns, Overview, Rationalization Prevention, Red Flags - STOP, The Gate Function, The Iron Law, Verification Before Completion (+1 more)

### Community 54 - "Skill structure"
Cohesion: 0.20
Nodes (10): Avoid deeply nested references, Naming conventions, Pattern 1: High-level guide with references, Pattern 2: Domain-specific organization, Pattern 3: Conditional details, Progressive disclosure patterns, Skill structure, Structure longer reference files with table of contents (+2 more)

### Community 55 - "maybeOpenBrowser"
Cohesion: 0.22
Nodes (8): browserLauncherForPlatform(), chmodOwnerOnly(), companionUrl(), generateToken(), initialToken(), maybeOpenBrowser(), onListen(), urlHostForHttp()

### Community 56 - "The look"
Cohesion: 0.22
Nodes (8): From a brand, From a reference, Make it re-brandable, Presets, The look, The LOOK line, The project's design spec, Video facts

### Community 57 - "Skill authoring best practices"
Cohesion: 0.22
Nodes (8): Avoid time-sensitive information, Content guidelines, Implement feedback loops, Next steps, Skill authoring best practices, Use consistent terminology, Use workflows for complex tasks, Workflows and feedback loops

### Community 58 - "Advanced: Skills with executable code"
Cohesion: 0.22
Nodes (9): Advanced: Skills with executable code, Avoid assuming tools are installed, Create verifiable intermediate outputs, MCP tool references, Package dependencies, Provide utility scripts, Runtime environment, Solve, don't punt (+1 more)

### Community 59 - "Skill Discovery Optimization (SDO)"
Cohesion: 0.22
Nodes (8): 1. Rich Description Field, 2. Keyword Coverage, 3. Descriptive Naming, 4. Token Efficiency (Critical), 5. Cross-Referencing Other Skills, Skill Discovery Optimization (SDO), SKILL.md Structure, Writing SKILL.md for Discovery

### Community 60 - "Films from a source: measured facts"
Cohesion: 0.25
Nodes (7): Films from a source: measured facts, From a pull request, From a website, Maps and real places, On music, Script and pacing, Short motion pieces

### Community 61 - "Explainers, tutorials and "how it works""
Cohesion: 0.25
Nodes (7): Devices that explain, Explainers, tutorials and "how it works", Getting it right, Ground it first, Shapes of information, Tells for this type, Words

### Community 62 - "bake-basemap.test.mjs"
Cohesion: 0.32
Nodes (6): globalCopy, markerPackage(), npmSkip, scripts, setup(), stubPackage()

### Community 63 - "Gemini CLI Tool Mapping"
Cohesion: 0.25
Nodes (7): Additional Gemini CLI tools, Gemini CLI Tool Mapping, Instructions file, Parallel dispatch, Personal skills directory, Prompt filling, Subagent support

### Community 64 - "render-graphs.js"
Cohesion: 0.39
Nodes (5): combineGraphs(), extractDotBlocks(), extractGraphBody(), main(), renderToSvg()

### Community 65 - "Life app (planner repo)"
Cohesion: 0.29
Nodes (6): graphify, Life app (planner repo), Next, Rules, Skills: use them without being asked, Writing to her

### Community 66 - "stop-server.sh"
Cohesion: 0.52
Nodes (6): command_has_server_id(), command_line_for_pid(), is_brainstorm_server(), mark_stopped(), read_expected_server_id(), stop-server.sh script

### Community 67 - "Diagnosing Superpowers"
Cohesion: 0.29
Nodes (6): Diagnosing Superpowers, Hard rules, Overview, Quick reference, Red Flags, Workflow

### Community 68 - "Superpowers session diagnosis bundle"
Cohesion: 0.29
Nodes (6): Files, How to read it, Producer instructions, Redaction, Superpowers session diagnosis bundle, What this is

### Community 69 - "Case: <session-id>"
Cohesion: 0.29
Nodes (6): Case: <session-id>, Context-safety rules for every reader of these files, Discovered sources and record meanings, Environment, Problem statement (agreed with your human partner), Sessions

### Community 70 - "Frontend Design"
Cohesion: 0.29
Nodes (6): Design principles, Frontend Design, Ground your designs in the subject matter, More on writing in design, Process: plan, review against the brief, build, critique, Restraint and self-critique

### Community 71 - "Captions"
Cohesion: 0.29
Nodes (6): Captions, Fit and place, Groups, Structure, Text behind the speaker, Words and timings

### Community 72 - "Motion"
Cohesion: 0.29
Nodes (6): Common faults, Motion, Motion craft, Seeing motion, The right mechanism, Transitions with a cause

### Community 73 - "Sound"
Cohesion: 0.29
Nodes (6): 1. The default, 2. The clock, 3. Music, 4. Effects, 5. Levels, Sound

### Community 74 - "The spec"
Cohesion: 0.29
Nodes (6): A look built from a medium, BANNED by default, Composition numbers, The spec, The template, Turning words into numbers

### Community 75 - "Launch, promo and feature films"
Cohesion: 0.29
Nodes (6): Launch, promo and feature films, Real UI, never a mockup, Tells for this type, The end card, The product on screen, Worlds and transitions

### Community 76 - "Hermes Agent Tool Mapping"
Cohesion: 0.29
Nodes (6): Hermes Agent Tool Mapping, Instructions file, Invoking a skill, Subagent dispatch, Task tracking, Tools

### Community 77 - "writing-skills/SKILL.md"
Cohesion: 0.33
Nodes (3): Bulletproofing Skills Against Rationalization, Flowchart Usage, Flowcharts in Skills

### Community 78 - "REFACTOR Phase: Close Loopholes (Stay Green)"
Cohesion: 0.29
Nodes (7): 1. Explicit Negation in Rules, 2. Entry in Rationalization Table, 3. Red Flag Entry, 4. Update description, Plugging Each Hole, Re-verify After Refactoring, REFACTOR Phase: Close Loopholes (Stay Green)

### Community 79 - "GitHub issues"
Cohesion: 0.33
Nodes (5): Comment, File, GitHub issues, Scrub, Search

### Community 80 - "interface"
Cohesion: 0.33
Nodes (5): interface, display_name, short_description, policy, allow_implicit_invocation

### Community 81 - "Compare and batch rendering"
Cohesion: 0.33
Nodes (5): Batch template renders, Compare and batch rendering, Compare color grades, Compare projects or variants, Contents

### Community 82 - "Path-traced 3D"
Cohesion: 0.33
Nodes (5): Check it, Path-traced 3D, Raster or path, The contract, The frozen clock

### Community 83 - "Review"
Cohesion: 0.33
Nodes (5): 1. Measure, then look, 2. What to look for, 3. Notes and fixes, 4. The delivery note, Review

### Community 84 - "Animation runtimes"
Cohesion: 0.33
Nodes (5): Animation runtimes, dotLottie browser setup, GSAP facts that bite, Other runtimes, The seek protocol

### Community 85 - "3D, simulations and generative pieces"
Cohesion: 0.33
Nodes (5): 3D, simulations and generative pieces, Camera and story, Check it, Deterministic by construction, Light and materials

### Community 86 - "Music videos and films cut to a track"
Cohesion: 0.33
Nodes (5): Music videos and films cut to a track, Pictures for the words, Song structure becomes edit structure, Tells for this type, The look

### Community 87 - "Vertical and social clips (9:16)"
Cohesion: 0.33
Nodes (5): Layout, Pacing, The first second, The platform's own UI, Vertical and social clips (9:16)

### Community 89 - "interface"
Cohesion: 0.33
Nodes (5): interface, display_name, short_description, policy, allow_implicit_invocation

### Community 90 - "codex-tools.md"
Cohesion: 0.33
Nodes (5): Codex App Finishing, Environment Detection, Model routing on spawns, Subagent dispatch requires multi-agent support, Waiting on children

### Community 91 - "Muse Tool Mapping"
Cohesion: 0.33
Nodes (5): Instructions file, Muse Tool Mapping, Skill invocation, Subagent dispatch, Task tracking

### Community 92 - "using-superpowers/SKILL.md"
Cohesion: 0.33
Nodes (5): Platform Adaptation, Red Flags, Skill Priority, The Rule, User Instructions

### Community 93 - "Bulletproofing Skills Against Rationalization"
Cohesion: 0.33
Nodes (6): Address "Spirit vs Letter" Arguments, Build Rationalization Table, Bulletproofing Skills Against Rationalization, Close Every Loophole Explicitly, Create Red Flags List, Update SDO for Violation Symptoms

### Community 94 - "package.json"
Cohesion: 0.33
Nodes (5): engines, node, name, private, version

### Community 95 - "agent-browser"
Cohesion: 0.40
Nodes (4): agent-browser, Specialized skills, Start here, Why agent-browser

### Community 96 - "renderBranding"
Cohesion: 0.40
Nodes (5): brandMarkup(), escapeHtmlText(), renderBranding(), waitingPage(), wrapInFrame()

### Community 97 - "start-server.sh"
Cohesion: 0.70
Nodes (4): is_cursor_agent(), is_windows_like_shell(), require_flag_value(), start-server.sh script

### Community 98 - "doctor, browser"
Cohesion: 0.40
Nodes (4): browser, Configure FFmpeg without a package manager, doctor, doctor, browser

### Community 99 - "init, capture, skills"
Cohesion: 0.40
Nodes (4): capture, init, init, capture, skills, skills

### Community 100 - "Cards over talking-head footage"
Cohesion: 0.40
Nodes (4): Cards over talking-head footage, Pitfalls, Timing, Where the video sits

### Community 101 - "Storyboard recipe — plan a video as stills the person approves"
Cohesion: 0.40
Nodes (4): 1. The run, 2. The page, 3. The plan beside it, Storyboard recipe — plan a video as stills the person approves

### Community 102 - "Characters, mascots and story shorts"
Cohesion: 0.40
Nodes (4): Acting, Build, Characters, mascots and story shorts, Reads

### Community 103 - "Numbers, charts and data stories"
Cohesion: 0.40
Nodes (4): Charts as pictures, Numbers, charts and data stories, One number at a time, Tells for this type

### Community 104 - "Ponytail"
Cohesion: 0.40
Nodes (4): Before you write, Levels, Ponytail, The smallest complete change

### Community 106 - "VERIFY GREEN: Pressure Testing"
Cohesion: 0.40
Nodes (5): Key Elements of Good Scenarios, Pressure Types, Testing Setup, VERIFY GREEN: Pressure Testing, Writing Pressure Scenarios

### Community 107 - "interface"
Cohesion: 0.50
Nodes (3): interface, display_name, short_description

### Community 108 - "Pi Tool Mapping"
Cohesion: 0.50
Nodes (3): Pi Tool Mapping, Subagents, Task lists

### Community 109 - "Evaluation and iteration"
Cohesion: 0.50
Nodes (4): Build evaluations first, Develop Skills iteratively with the agent, Evaluation and iteration, Observe how agents navigate Skills

### Community 110 - "Checklist for effective Skills"
Cohesion: 0.50
Nodes (4): Checklist for effective Skills, Code and scripts, Core quality, Testing

### Community 111 - "Common patterns"
Cohesion: 0.50
Nodes (4): Common patterns, Conditional workflow pattern, Examples pattern, Template pattern

### Community 112 - "Core principles"
Cohesion: 0.50
Nodes (4): Concise is key, Core principles, Set appropriate degrees of freedom, Test with all models you plan to use

### Community 113 - "Example: TDD Skill Bulletproofing"
Cohesion: 0.50
Nodes (4): Example: TDD Skill Bulletproofing, Initial Test (Failed), Iteration 1 - Add Counter, Iteration 2 - Add Foundational Principle

### Community 116 - "Anti-patterns to avoid"
Cohesion: 0.67
Nodes (3): Anti-patterns to avoid, Avoid offering too many options, Avoid Windows-style paths

### Community 117 - "Technical notes"
Cohesion: 0.67
Nodes (3): Technical notes, Token budgets, YAML frontmatter requirements

## Knowledge Gaps
- **1 isolated node(s):** `RFC-6455`
  These have ≤1 connection - possible missing edges or undocumented components. (Counts symbols only; 1093 node(s) total have ≤1 connection when file, concept and rationale nodes are included.)
- **34 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `Writing Skills` connect `Writing Skills` to `writing-skills/SKILL.md`?**
  _High betweenness centrality (0.004) - this node is a cross-community bridge._
- **What connects `RFC-6455` to the rest of the system?**
  _1 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `app-planner.js` be split into smaller, more focused modules?**
  _Cohesion score 0.10865191146881288 - nodes in this community are weakly interconnected._
- **Why does `Testing Skills With Subagents` connect `Testing Skills With Subagents` to `writing-skills/SKILL.md`, `REFACTOR Phase: Close Loopholes (Stay Green)`, `VERIFY GREEN: Pressure Testing`, `Example: TDD Skill Bulletproofing`?**
  _High betweenness centrality (0.002) - this node is a cross-community bridge._
- **Should `Lambda rendering on AWS` be split into smaller, more focused modules?**
  _Cohesion score 0.047619047619047616 - nodes in this community are weakly interconnected._
- **Why does `Bulletproofing Skills Against Rationalization` connect `Bulletproofing Skills Against Rationalization` to `writing-skills/SKILL.md`?**
  _High betweenness centrality (0.001) - this node is a cross-community bridge._
- **Should `Writing Skills` be split into smaller, more focused modules?**
  _Cohesion score 0.05128205128205128 - nodes in this community are weakly interconnected._