NetworkEvents.dataReceived('prismwing:radiant_rewrite_tooltip', event => {
  global.prismwingSetTooltipDeadline(event.getData().getLongOr('deadline', 0))
})

ClientEvents.loggedOut(() => global.prismwingSetTooltipDeadline(null))
