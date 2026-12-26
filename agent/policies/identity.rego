# Agent identity: the agent may do only what was delegated to it,
# with a short-lived token that names every hop.
package agent.crm

default allow := false

allow if {
	input.action in input.token.scopes
	input.token.aud == "crm-api"
	input.token.ttl_seconds <= 300
	input.token.chain == ["alice", "orchestrator", "research-agent"]
}

deny contains msg if {
	not input.action in input.token.scopes
	msg := sprintf("%s was never delegated", [input.action])
}

deny contains "token lives too long" if input.token.ttl_seconds > 300
