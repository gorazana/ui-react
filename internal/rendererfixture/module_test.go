package rendererfixture

import (
	"reflect"
	"testing"

	"github.com/goravel/framework/foundation"
	"github.com/gorazana/core/contracts/security"
	"github.com/gorazana/core/kernel/errs"
	"github.com/gorazana/core/module"
	"github.com/gorazana/core/ui"
	kit "github.com/gorazana/ui-react/contract"
)

func TestRegisteredFixtureUsesOnlyItsApplicationPoints(t *testing.T) {
	t.Parallel()
	manifest, err := ui.BuildManifest(kit.KitID, kit.BuildID, kit.Types())
	if err != nil {
		t.Fatal(err)
	}
	app := &foundation.Application{Container: foundation.NewContainer()}
	other := &foundation.Application{Container: foundation.NewContainer()}
	otherModules := module.NewRegistry()
	module.Bind(other, otherModules)
	if err := otherModules.Finalize(); err != nil {
		t.Fatal(err)
	}

	input, err := registeredApplication(app, Application(manifest))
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
	if metadata.Schema != 2 || metadata.Key != "fixture" || metadata.Core != "^0.8.0" || !metadata.UI.Pages {
		t.Fatalf("fixture descriptor does not declare its described pages: %+v", metadata)
	}
	pages := ui.Pages.All(modules)
	if len(pages) != 1 || pages[0].ID != "fixture" || len(pages[0].Resources) != 1 || len(pages[0].Resources[0].Pages) != 13 {
		t.Fatalf("registered fixture lost its owned pages: %+v", pages)
	}
	var permissions []ui.PermissionID
	for _, permission := range security.Declarations.All(modules) {
		permissions = append(permissions, ui.PermissionID(permission.Name))
	}
	wantPermissions := []ui.PermissionID{"fixture.read", "fixture.write", "fixture.export", "fixture.archive"}
	if !reflect.DeepEqual(permissions, wantPermissions) || !reflect.DeepEqual(input.Permissions, wantPermissions) {
		t.Fatalf("permission declarations or compiler inputs changed: %v / %v", permissions, input.Permissions)
	}
	if len(ui.RouteKeys.All(modules)) != 19 || len(input.Routes) != 19 {
		t.Fatalf("exposed fixture routes changed: %d / %d", len(ui.RouteKeys.All(modules)), len(input.Routes))
	}
	for _, point := range []string{ui.Pages.Name(), security.Declarations.Name(), ui.RouteKeys.Name()} {
		for _, contribution := range modules.Contributions(point) {
			if contribution.Owner != "fixture" {
				t.Fatalf("foreign contribution to %s: %s", point, contribution.Owner)
			}
		}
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
	app := &foundation.Application{Container: foundation.NewContainer()}
	if _, err := registeredApplication(app, input); errs.KindOf(err) != errs.Invalid {
		t.Fatalf("foreign page owner did not fail registration: %v", err)
	}
}
