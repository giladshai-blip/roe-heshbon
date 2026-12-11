/** #45: read-only scenario input adapter. No live sheet writes. Caller must verify budget membership, bank dates, and freshness. */
function forecastMonthlyCashScenario(input, calculate) {
  const {month,openingCents,totalBudgetCents,reserveCents,plannedEvents,assumedResidualDay,assumedReserveDay,includeReserve}=input;
  if(!Number.isSafeInteger(totalBudgetCents)||!Number.isSafeInteger(reserveCents)||reserveCents<0||totalBudgetCents<reserveCents)throw Error("invalid budget split");
  if(!Array.isArray(plannedEvents))throw Error("planned events required");
  return calculate({month,openingCents,budgetCents:totalBudgetCents-reserveCents,reserveCents,events:plannedEvents,residualDay:assumedResidualDay,reserveDay:assumedReserveDay,includeReserve});
}

function buildCashDateScenarioFromSheetRows(data) {
  // Rows are explicitly keyed by the caller after source and budget membership verification.
  // No assumption that purchase date or RiseUp billingDate is a verified bank debit.
  const {month,openingCents,totalBudgetCents,reserveCents,bankEvents,cardAggregates,assumedResidualDay,assumedReserveDay,includeReserve}=data;
  if(!Array.isArray(bankEvents)||!Array.isArray(cardAggregates))throw Error("bank and card input required");
  const cardIds=new Set();
  const cards=cardAggregates.map(c=>{
    if(!c||typeof c.accountKey!=="string"||!c.accountKey.trim()||!["verified","estimated"].includes(c.bankDateEvidence)||c.isPurchaseDate===true||c.month!==month||!Number.isInteger(c.bankDay)||typeof c.inBudget!=="boolean")throw Error("unresolved card bank date or budget mapping");
    const id="card:"+c.accountKey+":"+month;
    if(cardIds.has(id))throw Error("duplicate card aggregate");cardIds.add(id);
    return {id,day:c.bankDay,cents:c.netDebitCents,kind:"expense",certainty:c.bankDateEvidence==="verified"&&c.amountVerified===true?"verified":"estimated",inBudget:c.inBudget,settled:false};
  });
  if(bankEvents.some(e=>!e||typeof e.id!=="string"||e.id.startsWith("card:")||e.sourceType==="creditCard"))throw Error("card entries must use aggregates only");
  return {month,openingCents,totalBudgetCents,reserveCents,plannedEvents:bankEvents.concat(cards),assumedResidualDay,assumedReserveDay,includeReserve};
}
