package rendererfixture

import (
	"github.com/gorazana/core/ui"
	"github.com/gorazana/core/ui/codegen"
)

// Wire generates this consumer's exact selected type union and strict codecs.
func Wire(r *ui.Registry) (codegen.Output, error) {
	names := map[ui.PageID]string{}
	for key, name := range map[string]string{
		"list":       "List",
		"form":       "Form",
		"detail":     "Detail",
		"settings":   "Settings",
		"dashboard":  "Dashboard",
		"wizard":     "Wizard",
		"scheduling": "Scheduling",
		"timetable":  "Timetable",
		"task_board": "TaskBoard",
		"cms":        "CMS",
		"document":   "Document",
		"report":     "Report",
		"branding":   "Branding",
	} {
		names[pageID(key)] = "Fixture" + name + "Response"
	}
	return codegen.Generate(codegen.Spec{Package: "generated", Registry: r, RuntimeImport: "../../lib/ui/contract", ResponseNames: names})
}
