package describedmodule

import (
	"bytes"
	"context"
	"debug/buildinfo"
	"encoding/json"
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
	root := t.TempDir()
	// The standalone test intentionally resolves the current kit revision in
	// its working go.mod. The generated app must instead consume the committed
	// fixture module, without importing that temporary dependency mutation.
	revision := strings.TrimSpace(generatedHostCommand(t, fixture, time.Minute, "git", "rev-parse", "HEAD"))
	if expected := os.Getenv("KIT_COMMIT"); expected != "" && revision != expected {
		t.Fatalf("fixture checkout %s differs from CI kit revision %s", revision, expected)
	}
	archive := filepath.Join(root, "described-module.tar")
	generatedHostCommand(t, fixture, time.Minute, "git", "archive", "--format=tar", "--output="+archive, revision)
	linkedFixture := filepath.Join(root, "linked-described-module")
	if err := os.MkdirAll(linkedFixture, 0755); err != nil {
		t.Fatal(err)
	}
	generatedHostCommand(t, linkedFixture, time.Minute, "tar", "-xf", archive)
	fixtureVersion := generatedHostReactRequirement(t, linkedFixture)
	t.Logf("committed linked fixture %s requires React Go module %s", revision, fixtureVersion)
	fixtureMetadata := make(map[string][]byte)
	for _, name := range []string{"go.mod", "go.sum"} {
		fixtureMetadata[name], err = os.ReadFile(filepath.Join(linkedFixture, name))
		if err != nil {
			t.Fatal(err)
		}
	}

	const coreModulePath = "github.com/gorazana/core"
	var selectedCore struct {
		Path, Version, Dir string
		Replace            *json.RawMessage
	}
	selection := generatedHostCommand(t, linkedFixture, 2*time.Minute, "go", "list", "-mod=readonly", "-m", "-json", coreModulePath)
	if err := json.Unmarshal([]byte(selection), &selectedCore); err != nil {
		t.Fatal(err)
	}
	if selectedCore.Path != coreModulePath || selectedCore.Version == "" || selectedCore.Dir == "" || selectedCore.Replace != nil {
		t.Fatalf("exact published Core selection is unavailable: %+v", selectedCore)
	}
	core := selectedCore.Dir
	if _, err := os.Stat(filepath.Join(core, "cmd", "gorazana")); err != nil {
		t.Fatalf("pinned Core source is not an installable checkout: %v", err)
	}

	// The generated UI pipeline requires the same pinned contract generator
	// installed by Core's full generated-application CI (not a mock generator).
	bin := filepath.Join(root, "bin")
	if err := os.MkdirAll(bin, 0755); err != nil {
		t.Fatal(err)
	}
	t.Setenv("GOBIN", bin)
	t.Setenv("PATH", bin+string(os.PathListSeparator)+os.Getenv("PATH"))
	generatedHostCommand(t, root, 4*time.Minute, "go", "install", "github.com/gzuidhof/tygo@v0.2.21")
	if _, err := os.Stat(filepath.Join(bin, "tygo")); err != nil {
		t.Fatalf("pinned tygo executable missing: %v", err)
	}
	// Install the exact published CLI with its own dependency graph. Building
	// it inside the fixture would require CLI-only sums that go mod tidy
	// correctly removes from this library module.
	generatedHostCommand(t, root, 5*time.Minute, "go", "install", coreModulePath+"/cmd/gorazana@"+selectedCore.Version)
	cli := filepath.Join(bin, "gorazana")
	cliBuild, err := buildinfo.ReadFile(cli)
	if err != nil {
		t.Fatal(err)
	}
	if cliBuild.Path != coreModulePath+"/cmd/gorazana" || cliBuild.Main.Path != coreModulePath || cliBuild.Main.Version != selectedCore.Version || cliBuild.Main.Replace != nil {
		t.Fatalf("CLI build identity differs from selected published Core: %+v", cliBuild.Main)
	}
	t.Logf("published Core CLI %s@%s", cliBuild.Main.Path, cliBuild.Main.Version)
	for name, want := range fixtureMetadata {
		actual, err := os.ReadFile(filepath.Join(linkedFixture, name))
		if err != nil {
			t.Fatal(err)
		}
		if !bytes.Equal(actual, want) {
			t.Fatalf("CLI preparation changed committed fixture %s", name)
		}
	}
	host := filepath.Join(root, "a4describedhost")
	// Only the real generated application can satisfy the module route-capture
	// and finalized-registry contracts. Skip its initial frontend build, not
	// framework providers, routing, migrations or module lifecycle.
	generatedHostCommand(t, root, 12*time.Minute, cli, "-n", "new", host, "--core", core, "--skip-frontend")
	// Install the real immutable kit first. The linked module is an exact Git
	// archive, not the standalone workflow's go-get-mutated fixture directory.
	generatedHostCommand(t, host, 12*time.Minute, cli, "-n", "ui", "use", "react", "--dir", host)
	before := readGeneratedHostUIIdentity(t, host)
	t.Logf("Core-selected UI before add: Go %s, npm commit %s; committed fixture requires %s",
		before.Go.Version, before.NPM.Commit, fixtureVersion)
	const fixtureModule = "github.com/gorazana/ui-react/fixtures/described-module"
	generatedHostCommand(t, host, 2*time.Minute, "go", "mod", "edit", "-replace="+fixtureModule+"="+linkedFixture)
	generatedHostCommand(t, host, 10*time.Minute, cli, "-n", "add", fixtureModule+"@v0.0.0")
	after := readGeneratedHostUIIdentity(t, host)
	if before != after {
		t.Fatalf("linked fixture changed immutable UI identity: before %+v, after %+v", before, after)
	}
	t.Logf("Core-selected UI after add: Go %s, npm commit %s", after.Go.Version, after.NPM.Commit)
	clientManifest := generatedHostClientManifest(t, host, after)

	assertionSource, err := os.ReadFile(filepath.Join(linkedFixture, "testdata", "generated_host_test.go"))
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
	t.Setenv("GORAZANA_UI_REACT_CLIENT_MANIFEST", clientManifest)
	generatedHostCommand(t, host, 10*time.Minute, "go", "test", "-count=1",
		"-run", "^TestGeneratedInstalledModuleBootCompilesDescribedList$", "./tests/described")
}

// generatedHostClientManifest returns the client manifest of the exact kit
// revision the generated host selected: the Go module source at the UI lock's
// commit, whose src/renderers/generated/manifest.json the npm package
// publishes byte for byte as client-manifest.json (scripts/package-assets.mjs).
// The installed module's kit contract is compiled against these bytes. A
// manifest supplied through GORAZANA_UI_REACT_CLIENT_MANIFEST (CI passes the
// package it just built) must be an absolute path to the same bytes.
func generatedHostClientManifest(t *testing.T, host string, identity generatedHostUIIdentity) string {
	t.Helper()
	var selected struct {
		Path, Version, Dir string
		Replace            *json.RawMessage
		Origin             struct{ Hash string }
	}
	output := generatedHostCommand(t, host, 2*time.Minute, "go", "list", "-mod=readonly", "-m", "-json", identity.Go.Module)
	if err := json.Unmarshal([]byte(output), &selected); err != nil {
		t.Fatal(err)
	}
	if selected.Path != identity.Go.Module || selected.Version != identity.Go.Version || selected.Dir == "" || selected.Replace != nil {
		t.Fatalf("generated host's React Go module differs from its UI lock %+v: %+v", identity.Go, selected)
	}
	if selected.Origin.Hash != "" && selected.Origin.Hash != identity.NPM.Commit {
		t.Fatalf("generated host's React Go module commit %s differs from the npm commit %s", selected.Origin.Hash, identity.NPM.Commit)
	}
	published := filepath.Join(selected.Dir, "src", "renderers", "generated", "manifest.json")
	want, err := os.ReadFile(published)
	if err != nil {
		t.Fatalf("selected kit %s has no published client manifest: %v", selected.Version, err)
	}
	if supplied := os.Getenv("GORAZANA_UI_REACT_CLIENT_MANIFEST"); supplied != "" {
		if !filepath.IsAbs(supplied) {
			t.Fatalf("GORAZANA_UI_REACT_CLIENT_MANIFEST must be an absolute path: %q", supplied)
		}
		got, err := os.ReadFile(supplied)
		if err != nil {
			t.Fatal(err)
		}
		if !bytes.Equal(got, want) {
			t.Fatalf("supplied client manifest %s differs from the generated host's selected kit %s (commit %s)", supplied, selected.Version, identity.NPM.Commit)
		}
	}
	t.Logf("client manifest of the selected kit %s: %s", selected.Version, published)
	return published
}

type generatedHostUIIdentity struct {
	Go struct {
		Module  string
		Version string
		Commit  string
	} `json:"go"`
	NPM struct {
		Package    string
		Repository string
		Commit     string
	} `json:"npm"`
}

func generatedHostReactRequirement(t *testing.T, directory string) string {
	t.Helper()
	var mod struct {
		Require []struct{ Path, Version string }
		Replace []struct {
			Old struct{ Path string }
		}
	}
	output := generatedHostCommand(t, directory, time.Minute, "go", "mod", "edit", "-json")
	if err := json.Unmarshal([]byte(output), &mod); err != nil {
		t.Fatal(err)
	}
	const react = "github.com/gorazana/ui-react"
	for _, replacement := range mod.Replace {
		if replacement.Old.Path == react {
			t.Fatal("React Go module must not be replaced")
		}
	}
	for _, requirement := range mod.Require {
		if requirement.Path == react && requirement.Version != "" {
			return requirement.Version
		}
	}
	t.Fatalf("%s has no recorded React Go requirement", directory)
	return ""
}

func readGeneratedHostUIIdentity(t *testing.T, host string) generatedHostUIIdentity {
	t.Helper()
	var identity generatedHostUIIdentity
	readGeneratedHostJSON(t, filepath.Join(host, "gorazana.ui.lock.json"), &identity)
	if identity.Go.Module != "github.com/gorazana/ui-react" ||
		identity.NPM.Package != "@gorazana/ui-react" ||
		identity.Go.Version == "" || identity.NPM.Commit == "" ||
		identity.Go.Commit != identity.NPM.Commit {
		t.Fatalf("invalid immutable React lock identity: %+v", identity)
	}
	if actual := generatedHostReactRequirement(t, host); actual != identity.Go.Version {
		t.Fatalf("React Go requirement %s differs from UI lock %s", actual, identity.Go.Version)
	}
	var pkg struct {
		Dependencies map[string]string `json:"dependencies"`
	}
	readGeneratedHostJSON(t, filepath.Join(host, "package.json"), &pkg)
	var npmLock struct {
		Packages map[string]struct {
			Resolved     string            `json:"resolved"`
			Dependencies map[string]string `json:"dependencies"`
		} `json:"packages"`
	}
	readGeneratedHostJSON(t, filepath.Join(host, "package-lock.json"), &npmLock)
	spec := pkg.Dependencies[identity.NPM.Package]
	resolved := npmLock.Packages["node_modules/"+identity.NPM.Package].Resolved
	if !strings.HasSuffix(spec, "#"+identity.NPM.Commit) ||
		npmLock.Packages[""].Dependencies[identity.NPM.Package] != spec ||
		!strings.HasSuffix(resolved, "#"+identity.NPM.Commit) {
		t.Fatalf("React npm identity differs from UI lock %s: dependency %q, resolved %q", identity.NPM.Commit, spec, resolved)
	}
	return identity
}

func readGeneratedHostJSON(t *testing.T, path string, target any) {
	t.Helper()
	raw, err := os.ReadFile(path)
	if err != nil {
		t.Fatal(err)
	}
	if err := json.Unmarshal(raw, target); err != nil {
		t.Fatalf("decode %s: %v", path, err)
	}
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
