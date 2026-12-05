package describedmodule

import (
	"context"
	"os"
	"os/exec"
	"path/filepath"
	"strings"
	"testing"
	"time"
)

// verifyGeneratedHost exercises Finalize and Boot in the CLI-generated app,
// never in a local replacement for its framework router or Gate.
// The package is activated by the real linked-package installation command.
func verifyGeneratedHost(t *testing.T) {
	t.Helper()
	fixture, err := os.Getwd()
	if err != nil {
		t.Fatal(err)
	}
	core := generatedHostCommand(t, fixture, 2*time.Minute, "go", "list", "-m", "-f", "{{.Dir}}", "github.com/gorazana/core")
	core = strings.TrimSpace(core)
	if core == "" {
		t.Fatal("exact pinned Core checkout is unavailable")
	}
	if _, err := os.Stat(filepath.Join(core, "cmd", "gorazana")); err != nil {
		t.Fatalf("pinned Core source is not an installable checkout: %v", err)
	}

	root := t.TempDir()
	// The generated UI pipeline requires the same pinned contract generator
	// installed by Core's full generated-application CI (not a mock generator).
	bin := filepath.Join(root, "bin")
	if err := os.MkdirAll(bin, 0755); err != nil {
		t.Fatal(err)
	}
	t.Setenv("GOBIN", bin)
	t.Setenv("PATH", bin+string(os.PathListSeparator)+os.Getenv("PATH"))
	generatedHostCommand(t, fixture, 4*time.Minute, "go", "install", "github.com/gzuidhof/tygo@v0.2.21")
	if _, err := os.Stat(filepath.Join(bin, "tygo")); err != nil {
		t.Fatalf("pinned tygo executable missing: %v", err)
	}
	cli := filepath.Join(root, "gorazana-cli")
	generatedHostCommand(t, fixture, 5*time.Minute, "go", "build", "-o", cli, "github.com/gorazana/core/cmd/gorazana")
	host := filepath.Join(root, "a4describedhost")
	// Only the real generated application can satisfy the module route-capture
	// and finalized-registry contracts. Skip its initial frontend build, not
	// framework providers, routing, migrations or module lifecycle.
	generatedHostCommand(t, root, 12*time.Minute, cli, "-n", "new", host, "--core", core, "--skip-frontend")
	// Install the linked package first, following Core's generated-app sequence,
	// before selecting React. The UI installer records its immutable lock only
	// after module selection; package acquisition must not invalidate that lock.
	const fixtureModule = "github.com/gorazana/ui-react/fixtures/described-module"
	generatedHostCommand(t, host, 2*time.Minute, "go", "mod", "edit", "-replace="+fixtureModule+"="+fixture)
	generatedHostCommand(t, host, 5*time.Minute, "npm", "ci", "--no-audit", "--no-fund")
	generatedHostCommand(t, host, 10*time.Minute, cli, "-n", "add", fixtureModule+"@v0.0.0")
	generatedHostCommand(t, host, 12*time.Minute, cli, "-n", "ui", "use", "react", "--dir", host)

	assertionSource, err := os.ReadFile(filepath.Join(fixture, "testdata", "generated_host_test.go"))
	if err != nil {
		t.Fatal(err)
	}
	directory := filepath.Join(host, "tests", "described")
	if err := os.MkdirAll(directory, 0755); err != nil {
		t.Fatal(err)
	}
	if err := os.WriteFile(filepath.Join(directory, "installed_test.go"), assertionSource, 0644); err != nil {
		t.Fatal(err)
	}
	generatedHostCommand(t, host, 10*time.Minute, "go", "test", "-count=1",
		"-run", "^TestGeneratedInstalledModuleBootCompilesDescribedList$", "./tests/described")
}

func generatedHostCommand(t *testing.T, directory string, timeout time.Duration, program string, arguments ...string) string {
	t.Helper()
	ctx, cancel := context.WithTimeout(t.Context(), timeout)
	defer cancel()
	cmd := exec.CommandContext(ctx, program, arguments...)
	cmd.Dir = directory
	cmd.Env = append(os.Environ(), "GOWORK=off", "GOTOOLCHAIN=local", "GIT_TERMINAL_PROMPT=0")
	output, err := cmd.CombinedOutput()
	if err != nil {
		const maxLog = 24000
		if len(output) > maxLog {
			output = output[len(output)-maxLog:]
		}
		t.Fatalf("generated app command %q failed: %v\n%s", strings.Join(append([]string{program}, arguments...), " "), err, output)
	}
	return string(output)
}
