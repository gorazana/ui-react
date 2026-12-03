package describedmodule

import (
	"context"
	"encoding/json"
	"io/fs"
	"os"
	"reflect"
	"testing"

	access "github.com/goravel/framework/contracts/auth/access"
	"github.com/goravel/framework/contracts/foundation"
	http "github.com/goravel/framework/contracts/http"
	"github.com/goravel/framework/contracts/log"
	"github.com/goravel/framework/contracts/route"
	"github.com/gorazana/core/contracts"
	"github.com/gorazana/core/contracts/security"
	"github.com/gorazana/core/http/pipeline"
	"github.com/gorazana/core/i18n"
	"github.com/gorazana/core/kernel/errs"
	"github.com/gorazana/core/module"
	"github.com/gorazana/core/module/manifest"
	"github.com/gorazana/core/testing/fakes"
	"github.com/gorazana/core/ui"
	"github.com/gorazana/core/uihttp"
	"github.com/gorazana/ui-react/contract"
	"golang.org/x/mod/modfile"
)

type bootApp struct {
	foundation.Application
	routes routeTable
	gate   registeredAbilities
}

func (app *bootApp) MakeRoute() route.Route { return &app.routes }
func (app *bootApp) MakeGate() access.Gate  { return &app.gate }
func (*bootApp) MakeLog() log.Log           { return nil }

type registeredAbilities struct {
	access.Gate
	names []string
}

func (a *registeredAbilities) Define(name string, _ func(context.Context, map[string]any) access.Response) {
	a.names = append(a.names, name)
}

type routeTable struct {
	route.Route
	routes []http.Info
}

func (r *routeTable) Get(path string, _ http.HandlerFunc) route.Action {
	r.routes = append(r.routes, http.Info{Method: http.MethodGet, Path: path})
	return &routeAction{info: &r.routes[len(r.routes)-1]}
}

func (r *routeTable) GetRoutes() []http.Info { return r.routes }

type routeAction struct {
	route.Action
	info *http.Info
}

func (a *routeAction) Name(name string) route.Action {
	a.info.Name = name
	return a
}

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
	if err := module.NewRegistry(descriptor).Err(); err != nil {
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
	app := &bootApp{Application: fakes.App(t)}
	registry := module.NewRegistry(descriptor)
	module.Bind(app, registry)
	if err := registry.Err(); err != nil {
		t.Fatal(err)
	}

	for _, provider := range descriptor.Providers() {
		provider.Register(app)
		provider.Boot(app)
	}
	for _, register := range pipeline.Routes.All(registry) {
		register(app.MakeRoute())
	}
	if err := registry.Finalize(); err != nil {
		t.Fatal(err)
	}
	if len(app.gate.names) != 1 || app.gate.names[0] != ViewPermission {
		t.Fatalf("fixture ability missing: %v", app.gate.names)
	}
	if got := security.Declarations.All(registry); !reflect.DeepEqual(got, permissions()) {
		t.Fatalf("fixture permission catalogue differs from its Gate registration: %+v", got)
	}
	if got := security.Declarations.All(registry); len(got) != 1 || got[0].Available != security.InstallationOnly {
		t.Fatalf("fixture permission must remain grantable only outside a tenant: %+v", got)
	}
	if pages := ui.Pages.All(registry); len(pages) != 1 || pages[0].ID != Key {
		t.Fatalf("fixture pages were not registered under their owner: %+v", pages)
	}
	catalogues := i18n.Catalogues.All(registry)
	if len(catalogues) != 1 || catalogues[0].Namespace != Key {
		t.Fatalf("fixture owner catalogue missing: %+v", catalogues)
	}
	if _, err := fs.ReadFile(catalogues[0].Files, "en.json"); err != nil {
		t.Fatal(err)
	}

	clientManifestPath := os.Getenv("GORAZANA_UI_REACT_CLIENT_MANIFEST")
	if clientManifestPath == "" {
		clientManifestPath = "../../src/renderers/generated/manifest.json"
	}
	manifestContent, err := os.ReadFile(clientManifestPath)
	if err != nil {
		t.Fatal(err)
	}
	var manifest ui.Manifest
	if err := json.Unmarshal(manifestContent, &manifest); err != nil {
		t.Fatal(err)
	}
	adapter, err := uihttp.New(app, uihttp.Configuration{
		KitID: contract.KitID, BuildID: contract.BuildID, Types: contract.Types(),
		ClientManifest: manifest, Component: "kit/DescribedPage",
	})
	if err != nil {
		t.Fatal(err)
	}
	if err := adapter.Compile(); err != nil {
		t.Fatal(err)
	}
	page, err := adapter.Registry().Page(ListPageID)
	if err != nil {
		t.Fatal(err)
	}
	if page.DataType() != reflect.TypeFor[ListData]() || page.Route() != listRouteName {
		t.Fatalf("fixture data/route drifted: %v %v", page.DataType(), page.Route())
	}
	other := fakes.App(t)
	otherRegistry, err := module.Of(other)
	if err != nil {
		t.Fatal(err)
	}
	if len(ui.Pages.All(otherRegistry)) != 0 || len(security.Declarations.All(otherRegistry)) != 0 {
		t.Fatal("fixture contributions leaked into another application")
	}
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
