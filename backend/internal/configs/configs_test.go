package configs

import "testing"

func TestDBConfigDsn_escapesCredentials(t *testing.T) {
	db := &DBConfig{Username: "u", Password: "p@ss:/w?rd#", Host: "h", Port: "5432", Name: "n", SSLMode: "require"}

	want := "postgres://u:p%40ss%3A%2Fw%3Frd%23@h:5432/n?sslmode=require"
	if got := db.Dsn(); got != want {
		t.Errorf("Dsn() = %q, want %q", got, want)
	}
}
