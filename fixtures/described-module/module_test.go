package describedmodule

import (
	"context"
	"os"
	"reflect"
	"testing"

	access "github.com/goravel/framework/contracts/auth/access"
	"github.com/goravel/framework/contracts/foundation"
	http "github.com/goravel/framework/contracts/http"
	"github.com/gorazana/core/contracts"
	"github.com/gorazana/core/kernel/errs"
	"github.com/gorazana/core/module"
	"github.com/gorazana/core/providers"
	"github.com/gorazana/core/module/manifest"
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
	if spec.Core != "^0.8.0" || !reflect.DeepEqual(descriptor.Manifest(), spec) {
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

type hostPermissions bool

func (allowed hostPermissions) Allows(context.Context, uint, string) (bool, error) {
	return bool(allowed), nil
}

type pointerHostPermissions struct{ allowed bool }

func (host *pointerHostPermissions) Allows(context.Context, uint, string) (bool, error) {
	return host.allowed, nil
}

func TestPermissionCheckerUsesOwningApplication(t *testing.T) {
	first, second := fakes.App(t), fakes.App(t)
	first.Instance(contracts.PermissionCheckerBinding, hostPermissions(true))
	second.Instance(contracts.PermissionCheckerBinding, hostPermissions(false))
	for _, test := range []struct {
		app  foundation.Application
		want bool
	}{{first, true}, {second, false}, {first, true}} {
		allowed, err := (permissionChecker{app: test.app}).Allows(t.Context(), 7, ViewPermission)
		if err != nil || allowed != test.want {
			t.Fatalf("application permission decision = %t, %v; want %t", allowed, err, test.want)
		}
	}
	for _, test := range []struct {
		name    string
		service any
	}{
		{"wrong-type", "invalid"},
		{"typed-nil", (*pointerHostPermissions)(nil)},
	} {
		t.Run(test.name, func(t *testing.T) {
			second.Instance(contracts.PermissionCheckerBinding, test.service)
			second.Fresh(contracts.PermissionCheckerBinding)
			if allowed, err := (permissionChecker{app: second}).Allows(t.Context(), 7, ViewPermission); allowed || !errs.Is(err, Key+".permissions.unavailable") || errs.KindOf(err) != errs.Unavailable {
				t.Fatalf("invalid host permission service must fail closed: %t, %v", allowed, err)
			}
		})
	}
}
