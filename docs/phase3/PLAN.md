# Phases 3 and 4 implementation plan

**Goal:** render every Core described page through the accepted React kit, then
prove its installation in a generated application. The owner authorized this
work after accepting Phase 2 at `9e0a0a289577f636e0ad33469afa48ee86a3587a`.

**Authority:** Core `docs/ui-react-plan.md`, Phase 0/1 contracts and the owner's
2026-11-30 Phase 3/4 instruction. Core contract files were compared with current
Core main `21b239ec37b683a52260c3e06f385674b625bfdb`; they match the approved
Phase 1 contract. The older written Phase 2 stop is superseded by that instruction.

## Global constraints

- Preserve `DESIGN.md`, `UX-CONTRACT.md`, canonical tokens and kit primitives.
- No module JSX/CSS/HTML/expression/options escape hatch. Typed kit/plugin Go
  definitions generate concrete client contracts. Unknown implementations fail.
- Each request replaces data, controls and errors atomically. Omitted controls
  revoke access. Scope changes and stale responses must not restore old state.
- The server owns routes, policies, CSRF, validation, paging and export. Renderers
  consume complete authorized controls; client state never grants permission.
- Every finished renderer is committed **and pushed** on `a1/ui-phase3-4` before
  the next renderer is considered complete. WIP is pushed during sustained work.
- Shared production browser checks cover every kind and workspace, light/dark,
  phone/desktop, axe and enforced strict CSP without unsafe-inline or nonces.
- Described list initial JavaScript, including initial vendors, is at most
  180,000 gzip bytes; local feedback paint at most 100 ms. The million-row proof
  uses the real renderer, bounded server pages and bounded DOM, with raw samples
  and explicit limitations.
- Core C1 owns `gorazana ui use react` and `gorazana new --ui react`. Publish an
  exact kit install contract for C1; do not overwrite B2's Core installer work.
- Stop at Phase 4. Do not convert Defender, Tenancy or other business packages.

## Architecture and rulings

1. `contract/` is the kit-owned Go package. It selects typed field, column,
   filter, widget, action and workspace options using Core `ui.DefineType`.
   Core's generator emits the actual TS wire definitions and strict decoders.
2. `src/renderers/` contains a registry, binding/controls/action coordinator and
   one renderer per Core kind. It composes the existing components directly;
   heavy workspaces and non-list renderers have independent lazy entry points.
3. Core describes model slots, but does not fix a pagination DTO location or
   encode action HTTP methods/URLs. An explicit typed host adapter supplies
   these from generated application DTOs and authorized route metadata. It does
   not infer object paths or add a second neutral wire contract.
4. Compound content is Core's sections/tabs/accessories; drawers are action
   destinations with independent transport instances, never invented page kinds.
5. Workspace v1 skeletons consume typed data and server-provided named actions.
   Full editing is deferred as requested; Core currently does not allow a
   special-page input model. Do not pretend an unsent local draft is saved.
6. Installation is an explicit versioned manifest plus trusted Go composition,
   npm build preparation, Vite aliases and special-plugin discovery. Described
   pages resolve through one shared entry without individual page files.

## Tasks and acceptance

- [ ] 1. Kit contracts, generated schemas, exact host interfaces and C1 handoff.
- [ ] 2. Runtime/registry/binding/action coordinator; list renderer with paging,
      keyset, search, filters, sorting, picker, views, row/bulk actions and export.
- [ ] 3. Form renderer: all kit field families, custom/regional values, sections,
      tabs, validation, complete access revocation and unsaved guard.
- [ ] 4. Detail renderer: record header/status/description, related lists,
      timeline and authorized actions.
- [ ] 5. Settings renderer using the same form runtime and grouped content.
- [ ] 6. Dashboard renderer with stat groups, charts and bounded record lists.
- [ ] 7. Wizard renderer with per-step validation and review/finish semantics.
- [ ] 8. Compound/drawer integration and seven lazy workspace plugin skeletons.
- [ ] 9. Shared browser suite, bundle budget and million-row real-renderer proof.
- [ ] 10. Install format, private Git consumer proof, C1 CLI integration proof,
      final review and hosted CI on exact pushed SHA.

## Verification strategy

Each renderer gets targeted behavior tests, malformed/missing-control cases and
production-browser checks before its checkpoint. Run the complete kit suite only
at integration gates. Keep Phase 2 evidence historical; write new evidence under
`docs/phase3/` and `docs/phase4/`. Report measured counts, scopes, failures and CI
SHAs rather than extrapolating from screenshots or synthetic timing.

## Review focus

Review the schema/host boundary, action authorization presentation, input/secret
revocation, stale async responses, drawers preserving the parent, lazy chunking,
pagination correctness and whether installation works from an actual package.
