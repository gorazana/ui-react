package descriptionintegration

import (
	"encoding/json"
	"io/fs"
	"os"
	"reflect"
	"testing"

	"a4describedhost/bootstrap"

	"github.com/gorazana/core/contracts/security"
	"github.com/gorazana/core/i18n"
	"github.com/gorazana/core/module"
	"github.com/gorazana/core/testing/fakes"
	"github.com/gorazana/core/ui"
	"github.com/gorazana/core/uihttp"
	kit "github.com/gorazana/ui-react/contract"
	described "github.com/gorazana/ui-react/fixtures/described-module"
)

// Run inside the untouched generated application's complete builder:
// framework configuration, providers, real router, middleware, Finalize, Boot.
func TestGeneratedInstalledModuleBootCompilesDescribedList(t *testing.T) {
	app := bootstrap.Setup().Create()
	registry, err := module.Of(app)
	if err != nil {
		t.Fatal(err)
	}
	if err := registry.Err(); err != nil {
		t.Fatal(err)
	}
	if _, ok := registry.Module("core"); !ok {
		t.Fatal("generated application lost Core's authoritative manifest")
	}
	if _, ok := registry.Module(described.Key); !ok {
		t.Fatal("described fixture missing from generated application module list")
	}
	named, err := registry.NamedRoute(described.Key + ".records.list")
	if err != nil || named.Path != described.ListPath || named.Owner != described.Key {
		t.Fatalf("real installed route missing or wrong owner: %+v, %v", named, err)
	}
	if app.MakeGate() == nil {
		t.Fatal("real Gate was not initialized for the fixture's Boot registration")
	}
	ability := app.MakeGate().WithContext(t.Context()).Inspect(described.ViewPermission, nil)
	if ability == nil || ability.Allowed() ||
		ability.Message() == "ability doesn't exist: "+described.ViewPermission {
		t.Fatalf("the real Gate failed to register the fixture ability: %v", ability)
	}
	registered := security.Declarations.ByOwner(registry, described.Key)
	wantPermissions := []security.Permission{{
		Name: described.ViewPermission,
		Label: described.Key + ".permissions.records_view",
		Available: security.InstallationOnly,
	}}
	if !reflect.DeepEqual(registered, wantPermissions) {
		t.Fatalf("fixture permission catalogue differs from its Gate registration: %+v", registered)
	}
	if len(registered) != 1 || registered[0].Available != security.InstallationOnly {
		t.Fatalf("fixture permission must remain grantable only outside a tenant: %+v", registered)
	}
	if pages := ui.Pages.ByOwner(registry, described.Key); len(pages) != 1 || pages[0].ID != described.Key {
		t.Fatalf("fixture pages were not registered under their owner: %+v", pages)
	}
	catalogues := i18n.Catalogues.ByOwner(registry, described.Key)
	if len(catalogues) != 1 || catalogues[0].Namespace != described.Key {
		t.Fatalf("fixture owner catalogue missing: %+v", catalogues)
	}
	if _, err := fs.ReadFile(catalogues[0].Files, "en.json"); err != nil {
		t.Fatal(err)
	}

	clientManifestPath := os.Getenv("GORAZANA_UI_REACT_CLIENT_MANIFEST")
	if clientManifestPath == "" {
		t.Fatal("exact published React manifest path required in generated-host test")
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
		KitID: kit.KitID, BuildID: kit.BuildID, Types: kit.Types(),
		ClientManifest: manifest, Component: "kit/DescribedPage",
	})
	if err != nil {
		t.Fatal(err)
	}
	if err := adapter.Compile(); err != nil {
		t.Fatal(err)
	}
	page, err := adapter.Registry().Page(described.ListPageID)
	if err != nil {
		t.Fatal(err)
	}
	if page.DataType() != reflect.TypeFor[described.ListData]() ||
		page.Route() != ui.RouteName(described.Key+".records.list") {
		t.Fatalf("fixture data/route drifted: %v %v", page.DataType(), page.Route())
	}

	other := fakes.App(t)
	otherRegistry, err := module.Of(other)
	if err != nil {
		t.Fatal(err)
	}
	if len(ui.Pages.All(otherRegistry)) != 0 ||
		len(security.Declarations.All(otherRegistry)) != 0 {
		t.Fatal("fixture contributions leaked into another application")
	}
}
