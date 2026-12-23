---
layout: stream-entry
title: "Don't give your AI agent the master key"
source: "What I'd do again"
type: note
date: 2026-12-23
created_at: 2026-12-23T18:00:00+01:00
tags: [agents, ai, mcp, access-control, architecture, ai-native]
---

Call a hotel and ask which room Ana is in. A good receptionist won't tell you. An AI agent that can read every booking will, politely and in full sentences.

I have built access control for people and for the AI agents that work for them. The agent works for a person, so it should only see what that person could look up anyway.

**No master key.** If the agent has one account that can read everything, so does everybody who talks to it. Let it borrow the permissions of whoever is signed in, and ignore what people type about themselves (anyone can write "I'm her brother"). An agent that runs on its own, at night for example, gets its own account, with only what that job needs.

**You can't lock a door with a prompt.** "Never give out room numbers" is a request, and sooner or later somebody talks the model out of it. Check the permissions in code, before any data reaches the model. It can't repeat what it never saw.

**Start with everything closed.** Then open what each role needs (role-based access control, or RBAC), down to the single record and the single field on it. Housekeeping sees when room 12 can be cleaned, but not who slept there. If you forget to open something, you'll hear about it. The other way round, you probably won't.

**Correct the query before it runs.** When housekeeping asks for everything about room 12, the query that reaches the database shouldn't ask who slept there. So I built a query rewriter. It works like RuboCop, the Ruby linter: small cops walk the query's syntax tree (its AST), fix what they can and refuse the rest. The tree comes from FalkorDB's own C parser, the same one the database uses. Don't write your own: two parsers will disagree one day, and that's your open window.

**Let the people who own the data decide.** The hotel manager knows who needs what. Give them a screen where they can change it themselves, without waiting for an engineer, and log every change and every answer, so you can say who has seen what. (Lock the log too, it knows everything.)

**Test it as the wrong person.** Sign in as housekeeping and ask for Ana's bill. I let AI agents (Claude Haiku) do this for me. They play the users in three invented worlds, from small to large, and never see the code. The data is made up, so I know in advance what each of them may see, and anything more is a leak.

**Then test the tests.** Switch a rule off on purpose and see which test fails. If none does, you have no test for that rule. This is called mutation testing, and there are tools for it (mutmut for Python, mutant for Ruby). For the most important rules I also used a mathematical proof, written in Lean, because tests only cover the cases they try. The proof is about the rules, not the code, so I also ran the two side by side and compared the answers.

If you already have an agent, give a test account the permissions of your newest colleague and ask for something only the boss should see. If you get it, start there. And if you'd like a hand with it, [that's what I do](/services/#production).
