# Data exfiltration: traffic leaves only for hosts on the list,
# and private data needs a host cleared to receive it.
package agent.egress

default allow := false

hosts := {
	"api.example.com": {"public", "private"},
	"status.example.com": {"public"},
}

allow if input.data_class in hosts[input.host]

deny contains msg if {
	not hosts[input.host]
	msg := sprintf("%s is not on the allow-list", [input.host])
}

deny contains msg if {
	hosts[input.host]
	not input.data_class in hosts[input.host]
	msg := sprintf("%s may not receive %s data", [input.host, input.data_class])
}
