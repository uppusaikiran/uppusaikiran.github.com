# Rogue agent: trust the certificate, not the name.
# peer_id is the SPIFFE ID from the verified mTLS connection.
package agent.peer

default allow := false

registry := {
	"billing": "spiffe://example.com/agents/billing",
	"search": "spiffe://example.com/agents/search",
}

allow if input.peer_id == registry[input.claimed_name]

deny contains msg if {
	input.peer_id != registry[input.claimed_name]
	msg := sprintf("certificate does not belong to %s", [input.claimed_name])
}

deny contains "agent is not registered" if not registry[input.claimed_name]
