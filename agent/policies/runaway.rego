# Runaway agents: every new agent is checked against one budget
# shared by the whole task, so a loop cannot reset it.
package agent.spawn

default allow := false

limits := {"agents": 10, "depth": 2, "usd": 20}

allow if {
	input.task.agents < limits.agents
	input.task.depth < limits.depth
	input.task.spent_usd < limits.usd
}

deny contains "too many agents" if input.task.agents >= limits.agents

deny contains "agents are nested too deep" if input.task.depth >= limits.depth

deny contains "budget is spent" if input.task.spent_usd >= limits.usd
