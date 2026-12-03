package describedmodule

import (
	"context"
	"encoding/json"
	"os"
	"reflect"
	"testing"

	access "github.com/goravel/framework/contracts/auth/access"
	"github.com/goravel/framework/contracts/database/schema"
	"github.com/goravel/framework/contracts/database/seeder"
	"github.com/goravel/framework/contracts/foundation"
	http "github.com/goravel/framework/contracts/http"
	"github.com/goravel/framework/contracts/log"
	"github.com/goravel/framework/contracts/route"
	"github.com/gorazana/core/console/moduletools/catalogue"
	"github.com/gorazana/core/module"
	"github.com/gorazana/core/ui"
	"github.com/gorazana/core/uihttp"
	"github.com/gorazana/ui-react/contract"
)

type bootApp struct {
	foundation.Application
	routes routeTable
	gate   registeredAbilities
}

func (app *bootApp) MakeRoute() route.Route    { return &app.routes }
func (app *bootApp) MakeSchema() schema.Schema { return schemaSink{} }
func (app *bootApp) MakeSeeder() seeder.Facade { return seederSink{} }
func (app *bootApp) MakeGate() access.Gate     { return &app.gate }
func (*bootApp) MakeLog() log.Log              { return nil }

type schemaSink struct{ schema.Schema }

func (schemaSink) Register([]schema.Migration) {}

type seederSink struct{ seeder.Facade }

func (seederSink) Register([]seeder.Seeder) {}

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

func TestManifestPassesReleasedCorePreflight(t *testing.T) {
	metadata, err := os.Open("module.json")
	if err != nil {
		t.Fatal(err)
	}
	defer metadata.Close()
	spec, err := catalogue.DecodeManifest(metadata)
	if err != nil {
		t.Fatal(err)
	}
	if diagnostics := catalogue.CheckManifests([]catalogue.Manifest{spec}, catalogue.ManifestCheckOptions{
		StarterVersion: module.StarterVersion,
	}); len(diagnostics) != 0 {
		t.Fatalf("fixture is not installable on the selected released Core: %+v", diagnostics)
	}
	provider, ok := Module().(module.MetadataProvider)
	if !ok {
		t.Fatal("fixture descriptor must expose its catalogue metadata")
	}
	live := provider.Metadata()
	if spec.Core != "^0.7.0" || live.Core != spec.Core || live.Starter != spec.Starter {
		t.Fatalf("Core and starter compatibility metadata differ: manifest Core=%q Starter=%q; descriptor Core=%q Starter=%q",
			spec.Core, spec.Starter, live.Core, live.Starter)
	}
}

func TestInstalledModuleBootCompilesDescribedList(t *testing.T) {
	descriptor := Module()
	metadata, err := os.Open("module.json")
	if err != nil {
		t.Fatal(err)
	}
	defer metadata.Close()
	spec, err := catalogue.DecodeManifest(metadata)
	if err != nil {
		t.Fatal(err)
	}
	if spec.Key != descriptor.Name() || spec.UI["react"] == nil || len(spec.UI["react"]) != 0 {
		t.Fatalf("fixture must declare a zero-page React install: %+v", spec)
	}
	module.Reset("core", descriptor.Name())
	t.Cleanup(func() { module.Reset("core") })
	registry := module.Current()
	descriptors := []module.Module{descriptor}
	registry.SetDescriptors(descriptors)
	registry.SetModules(module.DescribeModules(descriptors))
	if err := registry.CollectUIDescriptions(descriptors); err != nil {
		t.Fatal(err)
	}

	app := &bootApp{}
	for _, provider := range descriptor.Providers() {
		provider.Register(app)
		provider.Boot(app)
	}
	if err := registry.RegisterRoutes(app); err != nil {
		t.Fatal(err)
	}
	if err := registry.Finalize(app); err != nil {
		t.Fatal(err)
	}
	if len(app.gate.names) != 1 || app.gate.names[0] != ViewPermission {
		t.Fatalf("fixture ability missing: %v", app.gate.names)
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
	adapter, err := uihttp.New(uihttp.Configuration{
		KitID: contract.KitID, BuildID: contract.BuildID, Types: contract.Types(),
		ClientManifest: manifest, Component: "kit/DescribedPage",
	})
	if err != nil {
		t.Fatal(err)
	}
	if err := adapter.Compile(registry); err != nil {
		t.Fatal(err)
	}
	page, err := adapter.Registry().Page(ListPageID)
	if err != nil {
		t.Fatal(err)
	}
	if page.DataType() != reflect.TypeFor[ListData]() || page.Route() != listRouteName {
		t.Fatalf("fixture data/route drifted: %v %v", page.DataType(), page.Route())
	}
}
