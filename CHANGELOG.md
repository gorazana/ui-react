# Changelog

## v0.3.0

- Requires Core `^0.9.0` (security ports, ADR-23 step 14) in
  `install/manifest.base.json` and the Go fixtures; `go.mod` pins the Core
  release candidate.
- Build `0.3.0` (`contract.BuildID`, `package.json`, installer manifest and the
  regenerated client manifest and wire contract).
- `fixtures/described-module` only declares its permission
  (`security.Declarations`); it no longer registers a Gate ability or its own
  permission checker (removed `authz.RegisterPermissions`, `http.UserID`,
  `contracts.PermissionChecker`). The host's `security.Permissions` port
  decides access; its test uses Core's security fake through `testing/fakes`.
- `HostTenantView` loses `logoUrl` (Core v0.9.0 `host_tenant` is
  `{ name }`, ADR-23 R60.6): `TopBar` shows the organisation's initials and
  `PublicLayout` the product mark beside a tenant's name. Tenant logos return
  with the shell's brand settings (step 20).
- Go fixtures pin the Core step-15 candidate; `testing/fakes.App` now binds
  the `tenancy.tenants` and `tenancy.stores` fakes, which the fixtures use
  unchanged.
- `internal/rendererfixture` permissions follow Core's
  `<module>.<resource>.<action>` rule (`fixture.records.read`, ...).
