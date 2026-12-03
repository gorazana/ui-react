package rendererfixture

import (
	"encoding/json"
	"errors"
	"testing"

	"github.com/gorazana/core/ui"
	kit "github.com/gorazana/ui-react/contract"
)

func TestFixtureCoverage(t *testing.T) {
	r, err := Compile()
	if err != nil {
		t.Fatal(err)
	}
	all, err := Fixtures(r)
	if err != nil {
		t.Fatal(err)
	}
	expected := map[string]ui.PageKind{
		"list":       ui.ListKind,
		"form":       ui.FormKind,
		"detail":     ui.DetailKind,
		"settings":   ui.SettingsKind,
		"dashboard":  ui.DashboardKind,
		"wizard":     ui.WizardKind,
		"scheduling": ui.SpecialKind,
		"timetable":  ui.SpecialKind,
		"task_board": ui.SpecialKind,
		"cms":        ui.SpecialKind,
		"document":   ui.SpecialKind,
		"report":     ui.SpecialKind,
		"branding":   ui.SpecialKind,
	}
	if len(all) != len(expected) {
		t.Fatalf("got %d fixtures, expected %d", len(all), len(expected))
	}
	used := map[ui.TypeRef]bool{}
	for key, kind := range expected {
		f, ok := all[key]
		if !ok {
			t.Fatalf("missing fixture %s", key)
		}
		schema, err := r.DecodeSchema(f.Schema)
		if err != nil {
			t.Fatalf("schema %s: %v", key, err)
		}
		if schema.Ref.Version != 2 || schema.Page.Kind != kind {
			t.Fatalf("unexpected schema for %s", key)
		}
		for _, ref := range schema.Dependencies {
			used[ref] = true
		}
		p, err := r.Page(schema.Page.ID)
		if err != nil {
			t.Fatal(err)
		}
		if err := p.ValidateResponseJSON("", f.Response); err != nil {
			t.Fatalf("%s response: %v", key, err)
		}
		v1 := key == "form" || key == "settings" || key == "wizard" || key == "dashboard"
		if (len(f.LegacySchema) > 0) != v1 || (len(f.LegacyResponse) > 0) != v1 {
			t.Fatalf("unexpected v1 coverage %s", key)
		}
		if v1 {
			legacy, err := r.DecodeSchema(f.LegacySchema)
			if err != nil || legacy.Ref.Version != 1 || legacy.Page.ID != schema.Page.ID {
				t.Fatalf("v1 %s: %v", key, err)
			}
			if err := p.ValidateResponseJSON("", f.LegacyResponse); err != nil {
				t.Fatalf("v1 %s response: %v", key, err)
			}
		}
	}
	for _, renderer := range kit.Types() {
		if !used[renderer.Ref()] {
			t.Errorf("fixture application never uses %s", renderer.Ref().ID)
		}
	}
}

func TestSecretCannotEnterSafeFormProjection(t *testing.T) {
	r, err := Compile()
	if err != nil {
		t.Fatal(err)
	}
	p, err := r.Page(pageID("form"))
	if err != nil {
		t.Fatal(err)
	}
	doc, err := p.Schema("", ui.SchemaV2)
	if err != nil {
		t.Fatal(err)
	}
	data, err := snapshot(p, doc, "form", false)
	if err != nil {
		t.Fatal(err)
	}
	var response map[string]any
	if err := json.Unmarshal(data, &response); err != nil {
		t.Fatal(err)
	}
	input := response["data"].(map[string]any)["input"].(map[string]any)
	if _, exists := input["password"]; exists {
		t.Fatal("secret leaked in original snapshot")
	}
	input["password"] = "example secret"
	encoded, err := json.Marshal(response)
	if err != nil {
		t.Fatal(err)
	}
	if err := p.ValidateResponseJSON("", encoded); err == nil {
		t.Fatal("accepted echoed secret")
	}
}

func TestCompilerRejectsInvalidKitOptions(t *testing.T) {
	manifest, err := ui.BuildManifest(kit.KitID, kit.BuildID, kit.Types())
	if err != nil {
		t.Fatal(err)
	}
	form := func(fields ...ui.Field) ui.PageDeclaration {
		p := page("form", "Options test", ui.FormKind)
		p.Form = &ui.FormPage{Input: formModel, Mode: ui.EditForm, Content: sectionContent(fieldsSection("main", "Main", fields...))}
		return declare[FormData](p, "write", one(formModel, "input"))
	}
	badCustom := kit.CustomOptions{
		Fields:   []kit.CustomDefinition{{Key: "x", Label: msg("X"), Kind: "text", Maximum: 10}},
		Sections: []kit.CustomSection{{Key: "main", Title: msg("Main"), Fields: []string{"missing"}}},
	}
	cases := map[string]ui.PageDeclaration{
		"raw presentation mode":              form(inputField(kit.Text, formModel, "name", "Name", false, kit.TextOptions{Purpose: "html", Maximum: 100})),
		"zero text maximum":                  form(inputField(kit.Text, formModel, "name", "Name", false, kit.TextOptions{Purpose: "plain"})),
		"reversed bounds":                    form(inputField(kit.Number, formModel, "count", "Count", false, kit.NumberOptions{Minimum: ptr(int64(8)), Maximum: ptr(int64(7))})),
		"single choice with multiple option": form(inputField(kit.ChoiceField, formModel, "status", "Status", false, kit.ChoiceOptions{Multiple: true, Choices: choices()})),
		"duplicate options":                  form(inputField(kit.ChoiceField, formModel, "status", "Status", false, kit.ChoiceOptions{Choices: []kit.Choice{choices()[0], choices()[0]}})),
		"multiple choice bound to scalar":    form(inputField(kit.MultiChoice, formModel, "status", "Status", false, kit.ChoiceOptions{Multiple: true, Choices: choices()})),
		"single file with multiple option":   form(inputField(kit.File, formModel, "attachment", "File", false, kit.FileOptions{Accept: "any", Multiple: true})),
		"invalid currency code":              form(inputField(kit.Money, formModel, "amount", "Amount", false, kit.MoneyOptions{Currency: "US$"})),
		"unknown custom section field":       form(inputField(kit.Custom, formModel, "custom", "Custom", false, badCustom)),
	}
	for name, decl := range cases {
		t.Run(name, func(t *testing.T) {
			app := Application(manifest)
			resource := &app.Modules[0].Resources[0]
			resource.Pages = []ui.PageDeclaration{decl}
			resource.Actions = nil
			if _, err := ui.Compile(app); !errors.Is(err, ui.ErrInvalid) {
				t.Fatalf("expected invalid contract, got %v", err)
			}
		})
	}
}
