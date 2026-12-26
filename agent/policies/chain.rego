# Dangerous chain: each step looks fine alone. Together they leak data.
# Once a session has read private data and untrusted content, it cannot send.
package agent.sequence

default allow := false

sends_out := {"email.send", "http.post"}

tainted if {
	"private_data" in input.session.seen
	"untrusted_content" in input.session.seen
}

risky if {
	input.tool in sends_out
	tainted
	not input.approval.passkey == true
}

allow if {
	input.tool in input.task.granted_tools
	not risky
}

deny contains "private data and untrusted content are both in play" if risky
