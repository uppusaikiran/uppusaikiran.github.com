# Markdown image exfiltration: check the answer before it is shown.
# Links must point to trusted hosts, and no SSN may appear anywhere.
package agent.output

default allow := false

trusted_hosts := {"cdn.example.com", "docs.example.com"}

allow if {
	count(untrusted) == 0
	not has_ssn
}

untrusted contains host if {
	some host in input.link_hosts
	not host in trusted_hosts
}

has_ssn if regex.match(`\b\d{3}-\d{2}-\d{4}\b`, input.text)

deny contains msg if {
	some host in untrusted
	msg := sprintf("%s is not a trusted host", [host])
}

deny contains "answer contains an SSN" if has_ssn
