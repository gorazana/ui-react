package rendererfixture

import (
	"reflect"
	"testing"

	"github.com/gorazana/core/contracts/security"
	"github.com/gorazana/core/kernel/errs"
	"github.com/gorazana/core/module"
	"github.com/gorazana/core/providers"
	"github.com/gorazana/core/testing/fakes"
	"github.com/gorazana/core/ui"
	kit "github.com/gorazana/ui-react/contract"
)

func TestRegisteredFixtureUsesOnlyItsApplicationPoints(t *testing.T) {
	t.Parallel()
	manifest, err := ui.BuildManifest(kit.KitID, kit.BuildID, kit.Types())
	if err != nil {
		t.Fatal(err)
	}
	app := fakes.App(t)
	other := fakes.App(t)
	otherModules, err := module.Of(other)
	if err != nil {
		t.Fatal(err)
	}

	input, err := registeredApplication(app, app.MakeConfig(), Application(manifest))
	if err != nil {
		t.Fatal(err)
	}
	modules, err := module.Of(app)
	if err != nil {
		t.Fatalf("fixture did not bind its application registry: %v", err)
	}
	installed, ok := modules.Module("fixture")
	if !ok {
		t.Fatal("fixture descriptor is not installed")
	}
	metadata := installed.Manifest()
	if metadata.Schema != 2 || metadata.Key != "fixture" || metadata.Core != "^0.9.0" || !metadata.UI.Pages {
		t.Fatalf("fixture descriptor does not declare its described pages: %+v", metadata)
	}
	pages := ui.Pages.ByOwner(modules, "fixture")
	if len(pages) != 1 || pages[0].ID != "fixture" || len(pages[0].Resources) != 1 || len(pages[0].Resources[0].Pages) != 13 {
		t.Fatalf("registered fixture lost its owned pages: %+v", pages)
	}
	var permissions []ui.PermissionID
	for _, permission := range security.Declarations.ByOwner(modules, "fixture") {
		permissions = append(permissions, ui.PermissionID(permission.Name))
	}
	wantPermissions := []ui.PermissionID{"fixture.records.read", "fixture.records.write", "fixture.records.export", "fixture.records.archive"}
	if !reflect.DeepEqual(permissions, wantPermissions) || !reflect.DeepEqual(input.Permissions, wantPermissions) {
		t.Fatalf("permission declarations or compiler inputs changed: %v / %v", permissions, input.Permissions)
	}
	if len(ui.RouteKeys.ByOwner(modules, "fixture")) != 19 || len(input.Routes) != 19 {
		t.Fatalf("exposed fixture routes changed: %d / %d", len(ui.RouteKeys.ByOwner(modules, "fixture")), len(input.Routes))
	}
	for _, point := range []string{ui.Pages.Name(), security.Declarations.Name(), ui.RouteKeys.Name()} {
		for _, contribution := range modules.Contributions(point) {
			if contribution.Owner != "fixture" && contribution.Owner != "core" {
				t.Fatalf("foreign contribution to %s: %s", point, contribution.Owner)
			}
		}
	}
	coreHome := false
	for _, permission := range security.Declarations.ByOwner(modules, "core") {
		if permission.Name == "core.home.view" {
			coreHome = true
		}
	}
	if !coreHome {
		t.Fatal("the real Core provider did not register its own permission")
	}
	if len(ui.Pages.All(otherModules)) != 0 || len(security.Declarations.All(otherModules)) != 0 || len(ui.RouteKeys.All(otherModules)) != 0 {
		t.Fatal("fixture contributions escaped into another application")
	}
	compiled, err := ui.Compile(input)
	if err != nil {
		t.Fatal(err)
	}
	if len(compiled.Pages()) != 13 || len(compiled.Types()) != 40 {
		t.Fatalf("registered input compiled %d pages and %d types", len(compiled.Pages()), len(compiled.Types()))
	}
}

func TestRegisteredFixtureRejectsForeignPageOwner(t *testing.T) {
	t.Parallel()
	input := Application(ui.Manifest{})
	input.Modules[0].ID = "foreign"
	app := fakes.App(t)
	if _, err := registeredApplication(app, app.MakeConfig(), input); errs.KindOf(err) != errs.Invalid {
		t.Fatalf("foreign page owner did not fail registration: %v", err)
	}
}

func TestRegisteredFixtureRequiresProviderSelection(t *testing.T) {
	t.Parallel()
	app := fakes.App(t)
	descriptor := module.New(moduleManifest, fixtureProvider{input: Application(ui.Manifest{})})
	registry := module.NewRegistry(providers.Module(providers.Inputs{}), descriptor)
	module.Bind(app, registry)
	// Missing selection is not an error until the boot boundary is checked.
	if err := registry.Finalize(); !errs.Is(err, "core.module.invalid_provider") {
		t.Fatalf("unselected providers did not fail finalization: %v", err)
	}
	if err := registry.Err(); !errs.Is(err, "core.module.invalid_provider") {
		t.Fatalf("registry lost the missing-selection error: %v", err)
	}
}

func TestRegisteredFixtureCompilerDoesNotFinalizeRoutes(t *testing.T) {
	t.Parallel()
	app := fakes.App(t)
	descriptor := module.New(moduleManifest, fixtureProvider{input: Application(ui.Manifest{})})
	registry := module.NewRegistry(providers.Module(providers.Inputs{}), descriptor)
	module.Bind(app, registry)
	for _, provider := range registry.Providers(app.MakeConfig()) {
		provider.Register(app)
	}
	if err := registry.Err(); err != nil {
		t.Fatalf("compiler provider registration failed before finalization: %v", err)
	}
	// Unlike the compiler, full application boot must supply real routes.
	if err := registry.Finalize(); !errs.Is(err, "core.routes.unavailable") {
		t.Fatalf("compiler fixture unexpectedly finalized without routes: %v", err)
	}
}
