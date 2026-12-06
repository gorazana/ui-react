package rendererfixture

import (
	"encoding/json"
	"errors"
	"fmt"
	"strings"

	"github.com/gorazana/core/ui"
	kit "github.com/gorazana/ui-react/contract"
)

type Fixture struct {
	Schema         json.RawMessage `json:"schema"`
	Response       json.RawMessage `json:"response"`
	LegacySchema   json.RawMessage `json:"legacySchema,omitempty"`
	LegacyResponse json.RawMessage `json:"legacyResponse,omitempty"`
	EmptyResponse  json.RawMessage `json:"emptyResponse,omitempty"`
}

func regional() kit.RegionalValue {
	return kit.RegionalValue{Language: "en", TimeZone: "America/New_York", DateFormat: "medium", NumberFormat: "en", WeekStart: "1"}
}
func records() []Row {
	return []Row{
		{
			Key:    "rec_01",
			Name:   "Ari Morgan",
			Email:  "ari@example.test",
			Status: "active",
			Count:  12,
			Date:   "2026-09-18",
			Active: true,
			Amount: ui.Money{Amount: "125.50", Currency: "USD"},
		},
		{
			Key:    "rec_02",
			Name:   "Jules Okoro",
			Email:  "jules@example.test",
			Status: "pending",
			Count:  4,
			Date:   "2026-10-02",
			Active: false,
			Amount: ui.Money{Amount: "72.25", Currency: "USD"},
		},
		{
			Key:    "rec_03",
			Name:   "Sam Reed",
			Email:  "sam@example.test",
			Status: "active",
			Count:  8,
			Date:   "2026-10-27",
			Active: true,
			Amount: ui.Money{Amount: "90.00", Currency: "USD"},
		},
	}
}
func events() []Event {
	return []Event{
		{Title: "Profile updated", Description: "Contact information verified", OccurredAt: "2026-11-28T16:00:00Z", Count: 8},
		{Title: "Assignment added", Description: "Support rotation approved", OccurredAt: "2026-11-26T09:15:00Z", Count: 5},
		{Title: "Record created", Description: "Imported into the directory", OccurredAt: "2026-11-21T10:30:00Z", Count: 3},
	}
}
func listData(empty bool) ListData {
	rows := records()
	if empty {
		rows = []Row{}
	}
	total := uint64(len(rows))
	sort := []ui.Sort{{Column: "name", Direction: ui.Ascending}}
	columns := []string{"name", "email", "status", "count", "date", "active", "amount"}
	return ListData{
		Rows:    rows,
		Query:   Query{Filters: []FilterValue{}},
		Summary: Summary{Total: uint32(total), Status: "active"},
		State: ListState{
			Pagination:     ui.Pagination{Mode: ui.CursorPaging, Limit: 25, Total: &total},
			Sort:           sort,
			VisibleColumns: columns,
			SavedViews: []SavedView{{
				ID:      "active_directory",
				Name:    "Active directory",
				Filters: []FilterValue{{ID: "filter_status", Operator: ui.Equal, Value: "active"}},
				Columns: []string{"name", "email", "status"},
				Sort:    sort,
			}},
		},
	}
}
func initialData(key string, empty bool) (any, error) {
	row := records()[0]
	switch key {
	case "list":
		return listData(empty), nil
	case "form":
		return FormData{
			Record: row,
			Input: FormValues{
				Name:        row.Name,
				Count:       row.Count,
				Rate:        "42.75",
				Active:      row.Active,
				Status:      row.Status,
				Tags:        []string{"support"},
				Date:        row.Date,
				Owner:       "owner_1",
				Attachment:  &kit.FileValue{Name: "record.pdf", MediaType: "application/pdf", Size: 4096, Key: "file_01"},
				Attachments: []kit.FileValue{},
				Amount:      row.Amount,
				Notes:       kit.DocumentValue{Text: "Available for weekday appointments."},
				Regional:    regional(),
				Custom:      kit.CustomValue{Answers: []kit.CustomAnswer{{Key: "contact", Value: "support@example.test"}, {Key: "level", Value: "standard"}}},
			},
		}, nil
	case "detail":
		return DetailData{Record: row, Events: events()}, nil
	case "settings":
		return SettingsData{Input: SettingsInput{Name: "People directory", Regional: regional(), Active: true}}, nil
	case "dashboard":
		return DashboardData{Summary: Summary{Total: 24, Status: "active"}, Events: events()}, nil
	case "wizard":
		return WizardData{Input: WizardInput{Name: "Lee Avery", Email: "lee@example.test", Active: true}}, nil
	}
	for _, w := range workspaces {
		if w.key == key {
			return WorkspacePageData{Workspace: kit.WorkspaceData{Title: w.title, Items: w.items}}, nil
		}
	}
	return nil, fmt.Errorf("no example for %s", key)
}

func grantFields(key string) []ui.FieldAccess {
	var writable, required, readOnly []string
	switch key {
	case "form":
		writable = []string{
			"name",
			"password",
			"count",
			"rate",
			"active",
			"status",
			"tags",
			"date",
			"owner",
			"attachment",
			"attachments",
			"amount",
			"notes",
			"regional",
			"custom",
		}
		required = []string{"name", "count", "status", "date"}
	case "detail":
		readOnly = []string{"name", "email"}
	case "settings":
		writable = []string{"name", "active", "regional"}
		required = []string{"name"}
	case "wizard":
		writable = []string{"name", "email", "active"}
		required = []string{"name", "email"}
	}
	result := []ui.FieldAccess{}
	for _, id := range writable {
		access := ui.FieldAccess{Field: ui.NodeID(id), Visible: true, Writable: true}
		for _, r := range required {
			if r == id {
				access.Required = true
				break
			}
		}
		result = append(result, access)
	}
	for _, id := range readOnly {
		result = append(result, ui.FieldAccess{Field: ui.NodeID(id), Visible: true})
	}
	return result
}
func target(a ui.Action, key string) ui.ActionControl {
	s := a.Spec()
	params := []ui.RouteParameter{}
	for _, p := range s.Parameters {
		params = append(params, ui.RouteParameter{Name: p.Name, Value: key})
	}
	return a.Control(&ui.ResolvedRoute{Name: s.Route, Parameters: params}, true, nil)
}
func snapshot(p *ui.CompiledPage, document ui.SchemaDocument, key string, empty bool) (json.RawMessage, error) {
	data, err := initialData(key, empty)
	if err != nil {
		return nil, err
	}
	controls := ui.Controls{
		Context:  ui.ResponseContext{Scope: "fixture.operator.directory", Instance: string(p.ID()), Generation: 1, Request: 1},
		Revision: "fixture-1",
		Page:     []ui.ActionControl{},
		Bulk:     []ui.ActionControl{},
		Records:  []ui.RecordControls{},
		Fields:   grantFields(key),
		Named:    []ui.NamedActionControl{},
	}
	// This synthetic directory operator has precisely these four fixture permissions.
	grants := map[ui.PermissionID]bool{"fixture.records.read": true, "fixture.records.write": true, "fixture.records.export": true, "fixture.records.archive": true}
	if !grants[p.Policy().Permission] {
		return nil, fmt.Errorf("fixture actor cannot view %s", key)
	}
	rows := []Row{}
	if list, ok := data.(ListData); ok {
		rows = list.Rows
	}
	for _, row := range rows {
		record := ui.RecordControls{Key: row.Key, Actions: []ui.ActionControl{}}
		for _, a := range p.Actions() {
			s := a.Spec()
			if s.Scope == ui.RecordScope && grants[s.Policy.Permission] {
				record.Actions = append(record.Actions, target(a, row.Key))
			}
		}
		if len(record.Actions) > 0 {
			controls.Records = append(controls.Records, record)
		}
	}
	for _, a := range p.Actions() {
		s := a.Spec()
		if !grants[s.Policy.Permission] || s.Scope == ui.RecordScope || (a.Type() == kit.Setup.Definition().Ref() && !empty) {
			continue
		}
		if empty && (s.Scope == ui.BulkScope || a.Type() == kit.Export.Definition().Ref()) {
			continue
		}
		control := target(a, records()[0].Key)
		switch {
		case s.Slot != "":
			controls.Named = append(controls.Named, ui.NamedActionControl{Slot: s.Slot, Action: control})
		case s.Scope == ui.BulkScope:
			controls.Bulk = append(controls.Bulk, control)
		default:
			controls.Page = append(controls.Page, control)
		}
	}
	encoded, err := json.Marshal(ui.Response[any]{SchemaRef: document.Ref(), Data: data, Controls: controls, FieldErrors: []ui.FieldError{}})
	if err != nil {
		return nil, err
	}
	if err := p.ValidateResponseJSON("", encoded); err != nil {
		return nil, fmt.Errorf("snapshot %s: %w", key, err)
	}
	return encoded, nil
}
func Fixtures(registry *ui.Registry) (map[string]Fixture, error) {
	result := map[string]Fixture{}
	for _, p := range registry.Pages() {
		key := strings.TrimPrefix(string(p.ID()), string(resourceID)+".")
		doc, err := p.Schema("", ui.SchemaV2)
		if err != nil {
			return nil, err
		}
		f := Fixture{Schema: doc.Bytes()}
		if f.Response, err = snapshot(p, doc, key, false); err != nil {
			return nil, err
		}
		if key == "list" {
			if f.EmptyResponse, err = snapshot(p, doc, key, true); err != nil {
				return nil, err
			}
		}
		legacy, err := p.Schema("", ui.SchemaV1)
		if err == nil {
			f.LegacySchema = legacy.Bytes()
			if f.LegacyResponse, err = snapshot(p, legacy, key, false); err != nil {
				return nil, err
			}
		} else if !errors.Is(err, ui.ErrUnrepresentable) {
			return nil, err
		}
		result[key] = f
	}
	return result, nil
}
