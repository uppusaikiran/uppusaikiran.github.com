# Excessive agency: a tool must be granted for this task,
# and destructive tools also need a human.
package agent.tools

default allow := false

destructive := {"storage.delete_bucket", "db.drop_table", "iam.delete_user"}

allow if {
	input.tool in input.task.granted_tools
	not needs_human
}

needs_human if {
	input.tool in destructive
	not input.approval.passkey == true
}

deny contains "tool was never granted for this task" if not input.tool in input.task.granted_tools

deny contains "destructive tool needs a human" if needs_human
