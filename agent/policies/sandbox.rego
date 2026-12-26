# Sandbox escape: code runs only in a container with no way out.
# The runtime enforces the box. OPA refuses to start a weak one.
package agent.sandbox

default allow := false

allow if {
	input.network == "none"
	input.privileged == false
	input.user != "root"
	every mount in input.mounts { startswith(mount, "/workspace/") }
	not climbs_out
}

climbs_out if {
	some mount in input.mounts
	contains(mount, "..")
}

deny contains "network must be off" if input.network != "none"

deny contains "container must not be privileged" if input.privileged != false

deny contains "code must not run as root" if input.user == "root"

deny contains msg if {
	some mount in input.mounts
	not startswith(mount, "/workspace/")
	msg := sprintf("%s is outside the workspace", [mount])
}

deny contains "mount path climbs out of the workspace" if climbs_out
