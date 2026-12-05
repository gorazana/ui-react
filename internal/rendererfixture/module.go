package rendererfixture

import (
	_ "embed"

	"github.com/goravel/framework/contracts/config"
	"github.com/goravel/framework/contracts/foundation"
	frameworkdatabase "github.com/goravel/framework/database"
	frameworkroute "github.com/goravel/framework/route"
	"github.com/gorazana/core/contracts/security"
	"github.com/gorazana/core/http/pipeline"
	"github.com/gorazana/core/module"
	"github.com/gorazana/core/providers"
	"github.com/gorazana/core/ui"
)

//go:embed module.json
var moduleManifest []byte

type fixtureProvider struct{ input ui.Application }

func (p fixtureProvider) Register(app foundation.Application) {
	registrar := module.For(app, "fixture")
	ui.Pages.Add(registrar, p.input.Modules...)
	for _, permission := range p.input.Permissions {
		security.Declarations.Add(registrar, security.Permission{Name: string(permission), Label: string(permission), Available: security.TenantOnly})
	}
	for _, route := range p.input.Routes {
		if route.Exposed {
			ui.RouteKeys.Add(registrar, ui.RouteKey{Key: string(route.Name), Route: string(route.Name)})
		}
	}
}

func (fixtureProvider) Boot(foundation.Application) {}

// registeredApplication exercises the module and contribution boundary for the
// compiler fixture. Its neutral route definitions are compiler inputs, not an
// HTTP application: no router, Gate, UI transport or runtime providers are booted.
func registeredApplication(app foundation.Application, cfg config.Config, input ui.Application) (ui.Application, error) {
	descriptor := module.New(moduleManifest, fixtureProvider{input: input})
	// Match generated bootstrap.Modules(): Core is first, followed by installed descriptors.
	modules := module.NewRegistry(providers.Module(providers.Inputs{}), descriptor)
	module.Bind(app, modules)
	// As in generated bootstrap, selection and configuration precede Register.
	// Only selected providers participate; the compiler does not run Boot.
	selected := modules.Providers(cfg)
	if err := modules.Err(); err != nil {
		return ui.Application{}, err
	}
	// Generated bootstrap registers framework providers before selected modules.
	// Real database/route registrations supply Core's declared dependencies;
	// no database, router, HTTP server, or module provider is booted here.
	(&frameworkdatabase.ServiceProvider{}).Register(app)
	(&frameworkroute.ServiceProvider{}).Register(app)
	for _, provider := range selected {
		provider.Register(app)
	}
	// Generated bootstrap.routing runs contributed route callbacks before
	// finalization. Register routes without starting any provider Boot method.
	for _, register := range pipeline.Routes.All(modules) {
		register(app.MakeRoute())
	}
	registered, err := module.Of(app)
	if err != nil {
		return ui.Application{}, err
	}
	if err := registered.Finalize(); err != nil {
		return ui.Application{}, err
	}

	input.Modules = ui.Pages.ByOwner(registered, "fixture")
	input.Permissions = nil
	for _, permission := range security.Declarations.ByOwner(registered, "fixture") {
		input.Permissions = append(input.Permissions, ui.PermissionID(permission.Name))
	}
	exposed := map[string]bool{}
	for _, key := range ui.RouteKeys.ByOwner(registered, "fixture") {
		exposed[key.Route] = true
	}
	input.Routes = append([]ui.RouteDefinition(nil), input.Routes...)
	for index := range input.Routes {
		input.Routes[index].Exposed = exposed[string(input.Routes[index].Name)]
	}
	return input, nil
}
