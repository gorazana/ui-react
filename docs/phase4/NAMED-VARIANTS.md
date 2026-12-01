# Named schema variants and older Core compatibility

Decision date: 2026-12-01. C1 and A3 agreed in
[C1's proposal](https://github.com/gorazana/ui-react/issues/1#issuecomment-7305369075),
[A3's acceptance](https://github.com/gorazana/ui-react/issues/1#issuecomment-7305404382)
and [C1's confirmation](https://github.com/gorazana/ui-react/issues/1#issuecomment-7305831808).
The first stable release containing this API and its compatible generated
consumer is **Core v0.6.2**, at
`eac40b6d5fcd95525d9b69a4486378ff240191d6`. It was added after Core PR 3 and
is not present in v0.6.0 or v0.6.1.

C1 subsequently [reported the tested accessor](https://github.com/gorazana/ui-react/issues/1#issuecomment-7307274301)
on separate branch `cli/named-ui-variants` at
`d20a29015c8642234d1e9ef6fb0da3456eb6999e`, plus a prepared optional-interface
consumer checked against current Core and unreplaced v0.3.0. Core PR 5 merged
at `10b8ff99c5587e9a78940db439944faa92618c4c`; C1's
[final v0.6.2 handoff](https://github.com/gorazana/ui-react/issues/1#issuecomment-7312891009)
records the successful release and all tag verification jobs. A3 independently
resolved the public Go module to that exact version, origin hash and tag ref.

## Additive Core API

```go
func (p *CompiledPage) Variants() []VariantID
```

- Return all compiled named IDs in ascending lexical order.
- A nonempty result is a fresh caller-owned slice. Mutating it cannot change
  the page or later results.
- A nil receiver, zero-value page or page without named variants returns nil.
- Exclude the empty ID `""`, which identifies the default presentation. Include
  the legal named ID `"default"`; these are distinct selections.
- Enumeration grants no authorization and makes no promise about schema-major
  representability. `Schema(variant, major)` remains authoritative.
- A consumer may skip a particular variant/major pair on `ErrUnrepresentable`.
  Other errors propagate; they must not select a different variant silently.

## Generated application code

Keep the kit's neutral Core minimum at **`>=0.3.0`**. The generated Go command
uses a consumer-owned optional interface rather than an unconditional call to
the new method:

```go
type namedVariantSource interface {
    Variants() []ui.VariantID
}

variants := []ui.VariantID{""}
if source, ok := any(page).(namedVariantSource); ok {
    variants = append(variants, source.Variants()...)
}
```

Older cores retain their existing default-only lookup. Unknown or unsupported
named schema references continue to fail closed. With the accessor, generation
enumerates default plus named variants and probes supported majors separately.
The lookup key stays `schemaID@major`; its entry stores the actual page and
variant. Add a URL-encoded `variant` query parameter only for a named selection,
and retain the `version` parameter for every selection. Core still authorizes
the page and selected variant before serving schema bytes or a conditional 304.
No new wire format, React ownership boundary or application DTO scheme is added.

**Core v0.6.2** at `eac40b6d5fcd95525d9b69a4486378ff240191d6` is the minimum
released version for **named-variant generation**. The neutral kit minimum is
separate from the exact CLI/Core combinations proved by Phase 4 application
acceptance.

## C1 verification scope

Ship the small tested accessor first, then its separately tested consumer.
Cover ordering, caller-copy isolation, nil/zero/empty semantics, the named
`default`, and a v2-only named variant. Compile and exercise generated tools
both with the accessor and against an older supported Core without it. Verify
deterministic lookup output, named query parameters, per-major handling and
continued rejection of unknown references. Preserve Go 1.26.11, Goravel exactly
v1.18.0, React 19 and Inertia 3.
