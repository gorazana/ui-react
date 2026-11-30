// Command generate-contract emits the selected React catalogue and acceptance application.
package main

import (
	"bytes"
	"encoding/json"
	"flag"
	"fmt"
	"os"
	"path/filepath"

	"github.com/gorazana/ui-react/internal/rendererfixture"
)

type file struct {
	path string
	data []byte
}

func run(root string, check bool) error {
	registry, err := rendererfixture.Compile()
	if err != nil {
		return err
	}
	wire, err := rendererfixture.Wire(registry)
	if err != nil {
		return err
	}
	files := []file{{"src/renderers/generated/wire.ts", wire.TypeScript}, {"src/renderers/generated/manifest.json", wire.Manifest}}
	fixtures, err := rendererfixture.Fixtures(registry)
	if err != nil {
		return err
	}
	fixtureBytes, err := json.MarshalIndent(fixtures, "", "  ")
	if err != nil {
		return err
	}
	files = append(files, file{"tests/renderers/generated/fixtures.json", append(fixtureBytes, '\n')})
	for _, f := range files {
		path := filepath.Join(root, f.path)
		if check {
			actual, err := os.ReadFile(path)
			if err != nil {
				return err
			}
			if !bytes.Equal(actual, f.data) {
				return fmt.Errorf("generated contract drift in %s", f.path)
			}
			continue
		}
		if err := os.MkdirAll(filepath.Dir(path), 0755); err != nil {
			return err
		}
		if err := os.WriteFile(path, f.data, 0644); err != nil {
			return err
		}
	}
	fmt.Printf("Verified %d pages and %d renderer types.\n", len(registry.Pages()), len(registry.Types()))
	return nil
}
func main() {
	root := flag.String("root", ".", "React kit repository root")
	check := flag.Bool("check", false, "check generated files without modifying them")
	flag.Parse()
	if err := run(*root, *check); err != nil {
		fmt.Fprintln(os.Stderr, err)
		os.Exit(1)
	}
}
