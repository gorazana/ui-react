package describedmodule

import (
	"os"
	"reflect"
	"testing"

	"github.com/goravel/framework/contracts/foundation"
	"github.com/gorazana/core/contracts/security"
	"github.com/gorazana/core/kernel/scope"
	"github.com/gorazana/core/module"
	"github.com/gorazana/core/module/manifest"
	"github.com/gorazana/core/providers"
	"github.com/gorazana/core/testing/fakes"
	"golang.org/x/mod/modfile"
)

func TestManifestPassesSelectedCorePreflight(t *testing.T) {
	metadata, err := os.Open("module.json")
	if err != nil {
		t.Fatal(err)
	}
	defer metadata.Close()
	spec, err := manifest.Decode(metadata)
	if err != nil {
		t.Fatal(err)
	}
	descriptor := Module()
	if spec.Core != "^0.9.0" || !reflect.DeepEqual(descriptor.Manifest(), spec) {
		t.Fatalf("embedded schema-2 descriptor differs from the installer manifest: %+v; %+v", descriptor.Manifest(), spec)
	}
	goMod, err := os.ReadFile("go.mod")
	if err != nil {
		t.Fatal(err)
	}
	if spec.Package != modfile.ModulePath(goMod) {
		t.Fatalf("manifest package %q differs from the Go module", spec.Package)
	}
	if err := module.NewRegistry(providers.Module(providers.Inputs{}), descriptor).Err(); err != nil {
		t.Fatalf("fixture is not installable on the selected Core: %v", err)
	}
}

func TestInstalledModuleBootCompilesDescribedList(t *testing.T) {
	descriptor := Module()
	metadata, err := os.Open("module.json")
	if err != nil {
		t.Fatal(err)
	}
	defer metadata.Close()
	spec, err := manifest.Decode(metadata)
	if err != nil {
		t.Fatal(err)
	}
	if spec.Key != descriptor.Manifest().Key || !spec.UI.Pages || len(spec.UI.Special) != 0 {
		t.Fatalf("fixture must declare described pages with no kit-specific special pages: %+v", spec)
	}
	// A finalized registry must be exercised through the generated application,
	// not this source-only fixture's former route/Gate doubles.
	verifyGeneratedHost(t)
}

// The host's security.Permissions port decides access to the fixture's
// declared permission; the fixture registers no Gate ability of its own.
func TestHostSecurityPermissionsDecideFixtureAccess(t *testing.T) {
	first, second := fakes.App(t), fakes.App(t)
	actor := fakes.Security(first).Account(0, "Operator", "operator@example.test")
	fakes.Security(first).Grant(0, actor.ID, ViewPermission)
	fakes.Security(second).Account(0, "Operator", "operator@example.test")
	ctx := scope.WithActor(t.Context(), actor)
	for _, test := range []struct {
		app  foundation.Application
		want bool
	}{{first, true}, {second, false}, {first, true}} {
		value, err := test.app.Make(security.PermissionsBinding)
		if err != nil {
			t.Fatal(err)
		}
		allowed, err := value.(security.Permissions).Allows(ctx, ViewPermission)
		if err != nil || allowed != test.want {
			t.Fatalf("application permission decision = %t, %v; want %t", allowed, err, test.want)
		}
	}
}
