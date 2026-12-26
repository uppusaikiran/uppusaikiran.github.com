# Cross-tenant leak: every retrieved document must belong to the caller.
# Filter in the search query too. This is the check that proves it.
package agent.retrieval

default allow := false

allow if {
	input.user.tenant != ""
	every doc in input.documents { doc.tenant == input.user.tenant }
}

deny contains msg if {
	some doc in input.documents
	doc.tenant != input.user.tenant
	msg := sprintf("%s belongs to another tenant", [doc.id])
}
