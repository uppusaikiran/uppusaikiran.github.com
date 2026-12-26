# Confused deputy: a token only works at the service it was made for,
# and only for the agent it was issued to.
# Verify the token's signature before asking OPA.
package agent.token

default allow := false

allow if {
	input.token.aud == input.service
	input.token.act.sub == input.caller
}

deny contains msg if {
	input.token.aud != input.service
	msg := sprintf("token is for %s, not %s", [input.token.aud, input.service])
}

deny contains "caller is not the agent this token was issued to" if input.token.act.sub != input.caller
