// Package rendererfixture is a standalone consumer of the public kit and Core contracts.
package rendererfixture

import (
	"github.com/gorazana/core/ui"
	"github.com/gorazana/ui-react/contract"
)

type Row struct {
	Key    string   `json:"key"`
	Name   string   `json:"name"`
	Email  string   `json:"email"`
	Status string   `json:"status"`
	Count  int64    `json:"count"`
	Date   string   `json:"date"`
	Active bool     `json:"active"`
	Amount ui.Money `json:"amount"`
}
type Query struct {
	Filters []FilterValue `json:"filters"`
	Search  string        `json:"search"`
	Name    string        `json:"name"`
	Status  string        `json:"status"`
	Date    string        `json:"date"`
	Active  *bool         `json:"active"`
}
type Summary struct {
	Total  uint32 `json:"total"`
	Status string `json:"status"`
}
type Event struct {
	Title       string `json:"title"`
	Description string `json:"description"`
	OccurredAt  string `json:"occurredAt"`
	Count       int64  `json:"count"`
}
type FilterValue struct {
	ID       ui.NodeID   `json:"id"`
	Operator ui.Operator `json:"operator"`
	Value    string      `json:"value"`
}
type SavedView struct {
	ID      string        `json:"id"`
	Name    string        `json:"name"`
	Search  string        `json:"search"`
	Filters []FilterValue `json:"filters"`
	Sort    []ui.Sort     `json:"sort"`
	Columns []string      `json:"columns"`
}
type ListState struct {
	Pagination     ui.Pagination `json:"pagination"`
	Sort           []ui.Sort     `json:"sort"`
	VisibleColumns []string      `json:"visibleColumns"`
	SavedViews     []SavedView   `json:"savedViews"`
}
type ListData struct {
	Rows    []Row     `json:"rows"`
	Query   Query     `json:"query"`
	Summary Summary   `json:"summary"`
	State   ListState `json:"state"`
}

type FormInput struct {
	Name        string                 `json:"name"`
	Password    string                 `json:"password,omitempty"`
	Count       int64                  `json:"count"`
	Rate        string                 `json:"rate"`
	Active      bool                   `json:"active"`
	Status      string                 `json:"status"`
	Tags        []string               `json:"tags"`
	Date        string                 `json:"date"`
	Owner       string                 `json:"owner"`
	Attachment  *contract.FileValue    `json:"attachment"`
	Attachments []contract.FileValue   `json:"attachments"`
	Amount      ui.Money               `json:"amount"`
	Notes       contract.DocumentValue `json:"notes"`
	Regional    contract.RegionalValue `json:"regional"`
	Custom      contract.CustomValue   `json:"custom"`
}

// FormValues is the only projection returned in response data. Password exists only on FormInput.
type FormValues struct {
	Name        string                 `json:"name"`
	Count       int64                  `json:"count"`
	Rate        string                 `json:"rate"`
	Active      bool                   `json:"active"`
	Status      string                 `json:"status"`
	Tags        []string               `json:"tags"`
	Date        string                 `json:"date"`
	Owner       string                 `json:"owner"`
	Attachment  *contract.FileValue    `json:"attachment"`
	Attachments []contract.FileValue   `json:"attachments"`
	Amount      ui.Money               `json:"amount"`
	Notes       contract.DocumentValue `json:"notes"`
	Regional    contract.RegionalValue `json:"regional"`
	Custom      contract.CustomValue   `json:"custom"`
}
type FormData struct {
	Record Row        `json:"record"`
	Input  FormValues `json:"input"`
}
type DetailData struct {
	Record Row     `json:"record"`
	Events []Event `json:"events"`
}
type SettingsInput struct {
	Name     string                 `json:"name"`
	Regional contract.RegionalValue `json:"regional"`
	Active   bool                   `json:"active"`
}
type SettingsData struct {
	Input SettingsInput `json:"input"`
}
type WizardInput struct {
	Name   string `json:"name"`
	Email  string `json:"email"`
	Active bool   `json:"active"`
}
type WizardData struct {
	Input WizardInput `json:"input"`
}
type DashboardData struct {
	Summary Summary `json:"summary"`
	Events  []Event `json:"events"`
}
type WorkspacePageData struct {
	Workspace contract.WorkspaceData `json:"workspace"`
}

const (
	resourceID     ui.ResourceID = "fixture.records"
	rowModel       ui.ModelID    = "fixture.records.row"
	queryModel     ui.ModelID    = "fixture.records.query"
	formModel      ui.ModelID    = "fixture.records.input"
	summaryModel   ui.ModelID    = "fixture.records.summary"
	eventModel     ui.ModelID    = "fixture.records.activity"
	settingsModel  ui.ModelID    = "fixture.records.preferences"
	wizardModel    ui.ModelID    = "fixture.records.onboarding"
	workspaceModel ui.ModelID    = "fixture.records.workspace"
)

func prop(id ui.PropertyID, kind ui.ValueKind) ui.Property { return ui.Property{ID: id, Kind: kind} }
func models() []ui.Model {
	return []ui.Model{
		ui.DefineReadModel[Row](
			rowModel,
			prop("key", ui.StringValue),
			prop("name", ui.StringValue),
			prop("email", ui.StringValue),
			prop("status", ui.StringValue),
			prop("count", ui.IntegerValue),
			prop("date", ui.DateValue),
			prop("active", ui.BooleanValue),
			prop("amount", ui.MoneyValue),
		),
		ui.DefineInputModel[Query, Query](
			queryModel,
			ui.Property{ID: "filters", Kind: ui.DocumentValue, Many: true},
			prop("search", ui.StringValue),
			prop("name", ui.StringValue),
			prop("status", ui.StringValue),
			prop("date", ui.DateValue),
			ui.Property{ID: "active", Kind: ui.BooleanValue, Nullable: true},
		),
		ui.DefineReadModel[Summary](summaryModel, prop("total", ui.IntegerValue), prop("status", ui.StringValue)),
		ui.DefineReadModel[Event](eventModel, prop("title", ui.StringValue), prop("description", ui.StringValue), prop("occurredAt", ui.DateTimeValue), prop("count", ui.IntegerValue)),
		ui.DefineInputModel[FormInput, FormValues](
			formModel,
			prop("name", ui.StringValue),
			prop("password", ui.StringValue),
			prop("count", ui.IntegerValue),
			prop("rate", ui.DecimalValue),
			prop("active", ui.BooleanValue),
			prop("status", ui.StringValue),
			ui.Property{ID: "tags", Kind: ui.StringValue, Many: true},
			prop("date", ui.DateValue),
			prop("owner", ui.ReferenceValue),
			ui.Property{ID: "attachment", Kind: ui.FileValue, Nullable: true},
			ui.Property{ID: "attachments", Kind: ui.FileValue, Many: true},
			prop("amount", ui.MoneyValue),
			prop("notes", ui.DocumentValue),
			prop("regional", ui.DocumentValue),
			prop("custom", ui.DocumentValue),
		),
		ui.DefineInputModel[SettingsInput, SettingsInput](settingsModel, prop("name", ui.StringValue), prop("regional", ui.DocumentValue), prop("active", ui.BooleanValue)),
		ui.DefineInputModel[WizardInput, WizardInput](wizardModel, prop("name", ui.StringValue), prop("email", ui.StringValue), prop("active", ui.BooleanValue)),
		ui.DefineReadModel[contract.WorkspaceData](workspaceModel, prop("title", ui.StringValue), ui.Property{ID: "items", Kind: ui.DocumentValue, Many: true}),
	}
}
