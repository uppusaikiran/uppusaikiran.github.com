# Direct prompt injection: stop the request before the model sees it.
# A classifier scores the text. OPA decides what that score means.
package agent.prompt

default allow := false

allow if {
	input.classifier.injection_score < 0.5
	input.session.risk != "high"
}

deny contains "injection score is too high" if input.classifier.injection_score >= 0.5

deny contains "session is already high risk" if input.session.risk == "high"
