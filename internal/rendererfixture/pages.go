package rendererfixture

import (
	"github.com/gorazana/core/ui"
	kit "github.com/gorazana/ui-react/contract"
)

func msg(label string) ui.Message                       { return ui.Message{Key: label} }
func ptr[T any](v T) *T                                 { return &v }
func bind(model ui.ModelID, p ui.PropertyID) ui.Binding { return ui.Binding{Model: model, Property: p} }
func one(model ui.ModelID, slot string) ui.ModelSlot {
	return ui.ModelSlot{Model: model, Slot: slot, Cardinality: ui.OneObject}
}
func many(model ui.ModelID, slot string) ui.ModelSlot {
	return ui.ModelSlot{Model: model, Slot: slot, Cardinality: ui.ManyObjects}
}
func pageID(name string) ui.PageID { return ui.PageID(string(resourceID) + "." + name) }
func policy(permission string) ui.Policy {
	return ui.Policy{Permission: ui.PermissionID("fixture.records." + permission)}
}
func page(name, title string, kind ui.PageKind) ui.Page {
	return ui.Page{ID: pageID(name), Resource: resourceID, Kind: kind, Layout: ui.WorkspaceLayout, Title: msg(title)}
}
func declare[D any](p ui.Page, permission string, slots ...ui.ModelSlot) ui.PageDeclaration {
	return ui.DefinePage[D](ui.PageSpec{Page: p, Policy: policy(permission), Route: ui.RouteName(p.ID)}, slots...)
}
func choices() []kit.Choice {
	return []kit.Choice{{Value: "active", Label: msg("Active")}, {Value: "pending", Label: msg("Pending")}}
}
func statuses() []kit.StatusChoice {
	return []kit.StatusChoice{{Value: "active", Label: msg("Active"), Tone: "success"}, {Value: "pending", Label: msg("Pending"), Tone: "warning"}}
}
func column(id, label string, sortable bool) ui.ColumnSpec {
	return ui.ColumnSpec{ID: ui.NodeID(id), Value: bind(rowModel, ui.PropertyID(id)), Label: msg(label), Sortable: sortable}
}
func filter(id, label string, ops ...ui.Operator) ui.FilterSpec {
	return ui.FilterSpec{ID: ui.NodeID("filter_" + id), Parameter: bind(queryModel, ui.PropertyID(id)), Label: msg(label), Operators: ops}
}
func spec(id, label string, model ui.ModelID) ui.WidgetSpec {
	return ui.WidgetSpec{ID: ui.NodeID(id), Label: msg(label), Data: model}
}
func stat() ui.Widget {
	return ui.NewWidget(kit.Stat, spec("total", "Records", summaryModel), kit.StatOptions{Value: bind(summaryModel, "total"), Caption: msg("Total records"), Tone: "primary"})
}
func timeline() ui.Widget {
	return ui.NewWidget(kit.Timeline, spec("activity", "Recent activity", eventModel), kit.TimelineOptions{
		Title:       bind(eventModel, "title"),
		Description: ptr(bind(eventModel, "description")),
		OccurredAt:  bind(eventModel, "occurredAt"),
	})
}

func listPage() ui.PageDeclaration {
	p := page("list", "Records", ui.ListKind)
	p.RecordKey = ptr(bind(rowModel, "key"))
	p.List = &ui.ListPage{
		Rows:         rowModel,
		Query:        queryModel,
		Search:       ptr(bind(queryModel, "search")),
		Paging:       ui.CursorPaging,
		PageSize:     25,
		ColumnPicker: true,
		SavedViews:   true,
		DefaultSort:  []ui.Sort{{Column: "name", Direction: ui.Ascending}},
		Empty:        ui.EmptyState{Title: msg("No records"), Description: msg("Add a record to start your directory.")},
		Columns: []ui.Column{
			ui.NewColumn(kit.TextColumn, column("name", "Name", true), kit.TextColumnOptions{Truncate: true}),
			ui.NewColumn(kit.TextColumn, column("email", "Email", true), kit.TextColumnOptions{}),
			ui.NewColumn(kit.StatusColumn, column("status", "Status", true), kit.StatusColumnOptions{Statuses: statuses()}),
			ui.NewColumn(kit.NumberColumn, column("count", "Assignments", true), kit.NumberColumnOptions{}),
			ui.NewColumn(kit.DateColumn, column("date", "Joined", true), kit.DateColumnOptions{Kind: "date"}),
			ui.NewColumn(kit.BooleanColumn, column("active", "Enabled", false), kit.BooleanColumnOptions{TrueLabel: msg("Yes"), FalseLabel: msg("No")}),
			ui.NewColumn(kit.MoneyColumn, column("amount", "Balance", true), kit.MoneyColumnOptions{FractionDigits: 2}),
		},
		Filters: []ui.Filter{
			ui.NewFilter(kit.TextFilter, filter("name", "Name contains", ui.Contains, ui.Equal), kit.TextFilterOptions{Maximum: 100}),
			ui.NewFilter(kit.ChoiceFilter, filter("status", "Record status", ui.Equal), kit.ChoiceFilterOptions{Choices: choices()}),
			ui.NewFilter(kit.DateFilter, filter("date", "Join date", ui.Before, ui.After, ui.Equal), kit.DateFilterOptions{Kind: "date"}),
			ui.NewFilter(kit.BooleanFilter, filter("active", "Enabled records", ui.Equal), kit.BooleanFilterOptions{TrueLabel: msg("Yes"), FalseLabel: msg("No")}),
		},
		Accessories: []ui.Accessory{
			{Region: ui.SummaryRegion, Widgets: []ui.Widget{stat()}},
			{
				Region: ui.AfterTableRegion,
				Section: &ui.Section{
					ID:    "directory_health",
					Title: msg("Directory health"),
					Widgets: []ui.Widget{
						ui.NewWidget(kit.Status, spec("health", "Sync status", summaryModel), kit.StatusOptions{Value: bind(summaryModel, "status"), Statuses: statuses()}),
					},
				},
			},
		},
	}
	return declare[ListData](p, "read", many(rowModel, "rows"), one(queryModel, "query"), one(summaryModel, "summary"))
}

func inputField[O any](t ui.Type[O], model ui.ModelID, id, label string, required bool, o O) ui.Field {
	return ui.NewField(t, ui.FieldSpec{ID: ui.NodeID(id), Label: msg(label), Input: ptr(bind(model, ui.PropertyID(id))), Required: required}, o)
}
func fieldsSection(id, title string, fields ...ui.Field) ui.Section {
	return ui.Section{ID: ui.NodeID(id), Title: msg(title), Fields: fields}
}
func sectionContent(s ui.Section) ui.Content { return ui.Content{Sections: []ui.Section{s}} }
func text(purpose string) kit.TextOptions    { return kit.TextOptions{Purpose: purpose, Maximum: 150} }
func formPage() ui.PageDeclaration {
	p := page("form", "Edit record", ui.FormKind)
	p.RecordKey = ptr(bind(rowModel, "key"))
	identity := fieldsSection(
		"identity",
		"Identity",
		inputField(kit.Text, formModel, "name", "Name", true, text("plain")),
		inputField(kit.Secret, formModel, "password", "New password", false, kit.SecretOptions{Purpose: "new_password"}),
		inputField(kit.Boolean, formModel, "active", "Enabled", false, kit.BooleanOptions{Presentation: "switch"}),
		inputField(kit.ChoiceField, formModel, "status", "Status", true, kit.ChoiceOptions{Choices: choices()}),
		inputField(
			kit.Reference,
			formModel,
			"owner",
			"Owner",
			false,
			kit.ReferenceOptions{
				Searchable: true,
				Choices:    []kit.Choice{{Value: "owner_1", Label: msg("Ari Morgan")}, {Value: "owner_2", Label: msg("Sam Reed")}},
			},
		),
		inputField(
			kit.MultiChoice,
			formModel,
			"tags",
			"Teams",
			false,
			kit.ChoiceOptions{
				Multiple: true,
				Choices:  []kit.Choice{{Value: "support", Label: msg("Support")}, {Value: "operations", Label: msg("Operations")}},
			},
		),
	)
	metrics := fieldsSection(
		"details",
		"Account details",
		inputField(kit.Date, formModel, "date", "Join date", true, kit.DateOptions{Kind: "date"}),
		inputField(
			kit.Number,
			formModel,
			"count",
			"Assignments",
			true,
			kit.NumberOptions{Integer: true, Minimum: ptr(int64(0)), Maximum: ptr(int64(10000))},
		),
		inputField(kit.Number, formModel, "rate", "Hourly rate", false, kit.NumberOptions{Minimum: ptr(int64(0)), FractionDigits: 2}),
		inputField(kit.Money, formModel, "amount", "Balance", false, kit.MoneyOptions{Currency: "USD", FractionDigits: 2}),
	)
	custom := kit.CustomOptions{
		Fields: []kit.CustomDefinition{
			{Key: "contact", Label: msg("Support contact"), Kind: "email", Maximum: 254, Choices: []kit.Choice{}},
			{
				Key:      "level",
				Label:    msg("Service level"),
				Kind:     "choice",
				Maximum:  50,
				Required: true,
				Choices:  []kit.Choice{{Value: "standard", Label: msg("Standard")}, {Value: "priority", Label: msg("Priority")}},
			},
		},
		Sections: []kit.CustomSection{{Key: "service", Title: msg("Service information"), Fields: []string{"contact", "level"}}},
	}
	extra := fieldsSection(
		"preferences",
		"Preferences and files",
		inputField(kit.Document, formModel, "notes", "Notes", false, kit.DocumentOptions{Maximum: 2000}),
		inputField(kit.File, formModel, "attachment", "Identity document", false, kit.FileOptions{Accept: "pdf"}),
		inputField(kit.MultiFile, formModel, "attachments", "Supporting images", false, kit.FileOptions{Accept: "image", Multiple: true}),
		inputField(kit.Regional, formModel, "regional", "Regional preferences", false, kit.RegionalOptions{Automatic: true}),
		inputField(kit.Custom, formModel, "custom", "Service fields", false, custom),
	)
	p.Form = &ui.FormPage{
		Mode:         ui.EditForm,
		Input:        formModel,
		GuardUnsaved: true,
		Content: ui.Content{Tabs: []ui.Tab{
			{ID: "profile", Label: msg("Profile"), Sections: []ui.Section{identity, metrics}},
			{ID: "additional", Label: msg("Additional information"), Sections: []ui.Section{extra}},
		}},
	}
	return declare[FormData](p, "write", one(rowModel, "record"), one(formModel, "input"))
}
func detailPage() ui.PageDeclaration {
	p := page("detail", "Record details", ui.DetailKind)
	p.RecordKey = ptr(bind(rowModel, "key"))
	read := func(id, label string) ui.FieldSpec {
		return ui.FieldSpec{ID: ui.NodeID(id), Label: msg(label), Value: ptr(bind(rowModel, ui.PropertyID(id)))}
	}
	p.Detail = &ui.DetailPage{
		Record:  rowModel,
		Related: []ui.RelatedList{{ID: "directory", Label: msg("Related records"), Resource: resourceID, Page: pageID("list")}},
		Content: ui.Content{Sections: []ui.Section{
			{
				ID:      "overview",
				Title:   msg("Profile"),
				Fields:  []ui.Field{ui.NewField(kit.Text, read("name", "Name"), text("plain")), ui.NewField(kit.Text, read("email", "Email"), text("email"))},
				Widgets: []ui.Widget{ui.NewWidget(kit.Status, spec("profile_status", "Status", rowModel), kit.StatusOptions{Value: bind(rowModel, "status"), Statuses: statuses()})},
			},
			{ID: "history", Title: msg("Activity history"), Widgets: []ui.Widget{timeline()}},
		}},
	}
	return declare[DetailData](p, "read", one(rowModel, "record"), many(eventModel, "events"))
}
func settingsPage() ui.PageDeclaration {
	p := page("settings", "Directory settings", ui.SettingsKind)
	p.Settings = &ui.SettingsPage{
		Input: settingsModel,
		Groups: []ui.SettingsGroup{
			{
				ID:      "general",
				Label:   msg("General"),
				Content: sectionContent(fieldsSection("directory", "Directory", inputField(kit.Text, settingsModel, "name", "Directory name", true, text("plain")), inputField(kit.Boolean, settingsModel, "active", "Accept new records", false, kit.BooleanOptions{Presentation: "checkbox"}))),
			},
			{
				ID:      "localization",
				Label:   msg("Localization"),
				Content: sectionContent(fieldsSection("formats", "Language and formats", inputField(kit.Regional, settingsModel, "regional", "Regional preferences", false, kit.RegionalOptions{Automatic: true}))),
			},
		},
	}
	return declare[SettingsData](p, "write", one(settingsModel, "input"))
}
func wizardPage() ui.PageDeclaration {
	p := page("wizard", "Set up a record", ui.WizardKind)
	p.Wizard = &ui.Wizard{
		Input: wizardModel,
		Steps: []ui.WizardStep{
			{
				ID:      "basics",
				Title:   msg("Identity"),
				Content: sectionContent(fieldsSection("contact", "Contact details", inputField(kit.Text, wizardModel, "name", "Name", true, text("plain")), inputField(kit.Text, wizardModel, "email", "Email", true, text("email")))),
			},
			{
				ID:      "options",
				Title:   msg("Preferences"),
				Content: sectionContent(fieldsSection("availability", "Availability", inputField(kit.Boolean, wizardModel, "active", "Enable record", false, kit.BooleanOptions{Presentation: "switch"}))),
			},
			{
				ID:      "review",
				Title:   msg("Review"),
				Review:  true,
				Content: sectionContent(fieldsSection("summary", "Review your information")),
			},
		},
	}
	return declare[WizardData](p, "write", one(wizardModel, "input"))
}
func dashboardPage() ui.PageDeclaration {
	p := page("dashboard", "Directory overview", ui.DashboardKind)
	p.Dashboard = &ui.Dashboard{Widgets: []ui.Widget{
		stat(),
		ui.NewWidget(kit.Chart, spec("volume", "Activity volume", eventModel), kit.ChartOptions{Label: bind(eventModel, "title"), Value: bind(eventModel, "count"), Kind: "bar", MaxPoints: 8}),
		ui.NewWidget(kit.ListWidget, spec("updates", "Latest updates", eventModel), kit.ListWidgetOptions{Title: bind(eventModel, "title"), Description: ptr(bind(eventModel, "description")), MaxRows: 5}),
		timeline(),
		ui.NewWidget(kit.Status, spec("health", "Directory status", summaryModel), kit.StatusOptions{Value: bind(summaryModel, "status"), Statuses: statuses()}),
	}}
	return declare[DashboardData](p, "read", one(summaryModel, "summary"), many(eventModel, "events"))
}
