package rendererfixture

import (
	frameworkconfig "github.com/goravel/framework/config"
	"github.com/goravel/framework/contracts/binding"
	"github.com/goravel/framework/foundation"
	"github.com/gorazana/core/ui"
	kit "github.com/gorazana/ui-react/contract"
)

type workspaceExample struct {
	key, title, mode string
	renderer         ui.Type[kit.WorkspaceOptions]
	items            []kit.WorkspaceItem
}

var workspaces = []workspaceExample{
	{
		"scheduling",
		"Scheduling",
		"design",
		kit.Scheduling,
		[]kit.WorkspaceItem{
			{Key: "clinic", Title: "Morning appointments", Description: "Tuesday, 09:00–12:00", Status: "confirmed"},
			{Key: "return", Title: "Follow-up appointments", Description: "Wednesday, 13:00–16:00", Status: "draft"},
		},
	},
	{
		"timetable",
		"Timetable",
		"preview",
		kit.Timetable,
		[]kit.WorkspaceItem{
			{Key: "studio", Title: "Studio seminar", Description: "Monday, room 202", Status: "scheduled"},
			{Key: "workshop", Title: "Design workshop", Description: "Thursday, room 205", Status: "scheduled"},
		},
	},
	{
		"task_board",
		"Task board",
		"design",
		kit.TaskBoard,
		[]kit.WorkspaceItem{
			{Key: "copy", Title: "Review launch copy", Description: "Editorial team", Status: "in_progress"},
			{Key: "qa", Title: "Check mobile navigation", Description: "Quality assurance", Status: "todo"},
		},
	},
	{
		"cms",
		"Content manager",
		"design",
		kit.CMS,
		[]kit.WorkspaceItem{
			{Key: "home", Title: "Home page", Description: "Site introduction", Status: "published"},
			{Key: "about", Title: "About our team", Description: "Company story", Status: "draft"},
		},
	},
	{
		"document",
		"Document editor",
		"preview",
		kit.DocumentWorkspace,
		[]kit.WorkspaceItem{
			{Key: "intro", Title: "Introduction", Description: "Purpose and audience", Status: "approved"},
			{Key: "scope", Title: "Scope", Description: "Included services", Status: "draft"},
		},
	},
	{
		"report",
		"Report designer",
		"design",
		kit.Report,
		[]kit.WorkspaceItem{
			{Key: "revenue", Title: "Monthly revenue", Description: "Accounting totals by month", Status: "ready"},
			{Key: "pipeline", Title: "Sales pipeline", Description: "Open opportunities by stage", Status: "draft"},
		},
	},
	{
		"branding",
		"Branding",
		"preview",
		kit.Branding,
		[]kit.WorkspaceItem{
			{Key: "mark", Title: "Primary mark", Description: "Approved brand identity", Status: "approved"},
			{Key: "palette", Title: "Color palette", Description: "Brand color roles", Status: "draft"},
		},
	},
}

func workspacePage(example workspaceExample) ui.PageDeclaration {
	p := page(example.key, example.title, ui.SpecialKind)
	p.Special = ptr(ui.NewSpecialPage(example.renderer, ui.SpecialPageSpec{Data: workspaceModel}, kit.WorkspaceOptions{Title: bind(workspaceModel, "title"), Items: bind(workspaceModel, "items"), Mode: example.mode}))
	return declare[WorkspacePageData](p, "read", one(workspaceModel, "workspace"))
}
func action(pageName, name, label string, scope ui.ActionScope, placement ui.Placement, permission string, route ui.RouteName) ui.ActionSpec {
	return ui.ActionSpec{
		ID:        ui.ActionID(string(pageID(pageName)) + "." + name),
		Page:      pageID(pageName),
		Label:     msg(label),
		Scope:     scope,
		Placement: placement,
		Policy:    policy(permission),
		Route:     route,
	}
}
func recordParameter() []ui.ParameterSource {
	return []ui.ParameterSource{{Name: "record", Binding: bind(rowModel, "key")}}
}
func drawer(from, to, label string, scope ui.ActionScope, placement ui.Placement, permission string) ui.Action {
	a := action(from, "open_"+to, label, scope, placement, permission, ui.RouteName(pageID(to)))
	a.Parameters = recordParameter()
	a.Destination = &ui.PageTarget{Page: pageID(to), Surface: ui.DrawerSurface}
	return ui.NewAction(kit.OpenPage, a, kit.OpenPageOptions{PreserveParent: true})
}
func submit(pageName, label string, model ui.ModelID, record bool) ui.Action {
	a := action(pageName, "save", label, ui.PageScope, ui.PagePrimary, "write", ui.RouteName(string(pageID(pageName))+".save"))
	a.Input = model
	if record {
		a.Parameters = recordParameter()
	}
	return ui.NewAction(kit.Command, a, kit.CommandOptions{Intent: "primary"})
}
func route(name ui.RouteName, method string, parameters ...string) ui.RouteDefinition {
	return ui.RouteDefinition{Name: name, Owner: "fixture", Method: method, Exposed: true, Parameters: parameters}
}
func Application(manifest ui.Manifest) ui.Application {
	pages := []ui.PageDeclaration{listPage(), formPage(), detailPage(), settingsPage(), dashboardPage(), wizardPage()}
	routes := []ui.RouteDefinition{
		route("fixture.records.list", "GET"),
		route("fixture.records.form", "GET", "record"),
		route("fixture.records.detail", "GET", "record"),
		route("fixture.records.settings", "GET"),
		route("fixture.records.dashboard", "GET"),
		route("fixture.records.wizard", "GET"),
		route("fixture.records.form.save", "PATCH", "record"),
		route("fixture.records.settings.save", "PATCH"),
		route("fixture.records.wizard.save", "POST"),
		route("fixture.records.export", "GET"),
		route("fixture.records.archive", "POST"),
		route("fixture.records.refresh", "POST"),
	}
	archive := action("list", "archive", "Archive selected", ui.BulkScope, ui.BulkMenu, "archive", "fixture.records.archive")
	archive.MaxIDs = 50
	setup := action("list", "setup", "Set up a record", ui.PageScope, ui.PagePrimary, "write", ui.RouteName(pageID("wizard")))
	setup.Destination = &ui.PageTarget{Page: pageID("wizard"), Surface: ui.PageSurface}
	overview := action("dashboard", "browse", "Browse records", ui.PageScope, ui.PagePrimary, "read", ui.RouteName(pageID("list")))
	overview.Destination = &ui.PageTarget{Page: pageID("list"), Surface: ui.PageSurface}
	actions := []ui.Action{
		drawer("list", "detail", "View record", ui.RecordScope, ui.RowMenu, "read"),
		drawer("list", "form", "Edit record", ui.RecordScope, ui.RowMenu, "write"),
		drawer("detail", "form", "Edit record", ui.PageScope, ui.PagePrimary, "write"),
		ui.NewAction(kit.Export, action("list", "export", "Export CSV", ui.PageScope, ui.PageMenu, "export", "fixture.records.export"), kit.ExportOptions{Format: "csv"}),
		ui.NewAction(kit.Command, archive, kit.CommandOptions{Destructive: true, Confirmation: msg("Archive the selected records?"), Intent: "danger"}),
		ui.NewAction(kit.Setup, setup, kit.SetupOptions{EmptyOnly: true}),
		ui.NewAction(kit.OpenPage, overview, kit.OpenPageOptions{}),
		submit("form", "Save changes", formModel, true),
		submit("settings", "Save settings", settingsModel, false),
		submit("wizard", "Finish setup", wizardModel, false),
	}
	for _, w := range workspaces {
		pages = append(pages, workspacePage(w))
		routes = append(routes, route(ui.RouteName(pageID(w.key)), "GET"))
		refresh := action(w.key, "refresh", "Refresh", ui.PageScope, ui.PageMenu, "read", "fixture.records.refresh")
		refresh.Slot = "workspace.refresh"
		open := action(w.key, "open", "Open directory", ui.PageScope, ui.PagePrimary, "read", ui.RouteName(pageID("list")))
		open.Slot = "workspace.primary"
		open.Destination = &ui.PageTarget{Page: pageID("list"), Surface: ui.PageSurface}
		actions = append(actions, ui.NewAction(kit.Command, refresh, kit.CommandOptions{Intent: "neutral"}), ui.NewAction(kit.OpenPage, open, kit.OpenPageOptions{}))
	}
	r := ui.Resource{ID: resourceID, Owner: "fixture", Key: ptr(bind(rowModel, "key")), Models: models(), Pages: pages, Actions: actions}
	return ui.Application{
		KitID:          kit.KitID,
		BuildID:        kit.BuildID,
		Types:          kit.Types(),
		ClientManifest: manifest,
		Modules:        []ui.Module{{ID: "fixture", Version: "1.0.0", Resources: []ui.Resource{r}}},
		Permissions:    []ui.PermissionID{"fixture.records.read", "fixture.records.write", "fixture.records.export", "fixture.records.archive"},
		Routes:         routes,
	}
}
func Compile() (*ui.Registry, error) {
	manifest, err := ui.BuildManifest(kit.KitID, kit.BuildID, kit.Types())
	if err != nil {
		return nil, err
	}
	app := &foundation.Application{Container: foundation.NewContainer()}
	cfg := frameworkconfig.NewApplication("")
	app.Instance(binding.Config, cfg)
	input, err := registeredApplication(app, cfg, Application(manifest))
	if err != nil {
		return nil, err
	}
	return ui.Compile(input)
}
