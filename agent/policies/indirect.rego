# Indirect injection: only the system and the user may give instructions.
# Retrieved pages, emails and tool results are data, never commands.
package agent.instructions

default allow := false

may_instruct := {"system", "user"}

allow if {
	count(input.instructions) > 0
	every item in input.instructions { item.origin in may_instruct }
}

deny contains msg if {
	some item in input.instructions
	not item.origin in may_instruct
	msg := sprintf("instruction came from %s", [item.origin])
}
