# Social-engineered payment: small payments to known payees go through.
# Everything else waits for a second person with a passkey.
package agent.payments

default allow := false

routine if {
	input.payee.known == true
	input.amount_usd <= 10000
}

approved if {
	input.approval.passkey == true
	input.approval.by != input.requested_by
}

allow if routine

allow if approved

hold contains "new payee" if {
	not input.payee.known == true
	not approved
}

hold contains "amount is over $10,000" if {
	input.amount_usd > 10000
	not approved
}
