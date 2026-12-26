# Poisoned tools: pin the hash of each tool's description when it is reviewed.
# If the description changes later, the tool stops loading.
package agent.registry

default allow := false

reviewed := {
	"weather": "sha256:3f1a",
	"calendar": "sha256:9c42",
}

allow if input.tool.digest == reviewed[input.tool.name]

deny contains "tool was never reviewed" if not reviewed[input.tool.name]

deny contains "description changed since review" if input.tool.digest != reviewed[input.tool.name]
