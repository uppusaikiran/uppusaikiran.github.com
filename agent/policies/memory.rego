# Memory poisoning: a memory is saved only when a known agent signed it
# and it did not come from untrusted content.
# The gateway checks the signature and passes the result in.
package agent.memory

default allow := false

writers := {"planner", "support-agent"}

allow if {
	input.signature.valid == true
	input.signature.signer in writers
	input.source != "untrusted"
}

deny contains "write is not signed" if not input.signature.valid == true

deny contains "signer may not write memories" if not input.signature.signer in writers

deny contains "content came from an untrusted source" if input.source == "untrusted"
